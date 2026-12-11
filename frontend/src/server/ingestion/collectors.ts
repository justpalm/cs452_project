// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { load } from "cheerio";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { hash, writeJson } from "./corpus.ts";
import type { Page } from "./corpus.ts";
import { scriptureBooks } from "../citations/scripture-strategy.ts";

export type CollectedPage = Omit<Page, "publicationId" | "book" | "chapter"> & {
  book?: string;
  chapter?: number;
};
export type CollectionReport = {
  discovered: string[];
  collected: CollectedPage[];
  failures: { url: string; error: string }[];
};
const normalize = (text: string) =>
  text.normalize("NFC").replace(/\s+/g, " ").trim();

/** Common collection lifecycle. Subclasses describe structure, not networking. */
export abstract class WebsiteCollector {
  readonly startUrl: URL;
  readonly options: {
    url: string;
    cacheDirectory: string;
    maxPages: number;
    fetchNew?: boolean;
    transport?: typeof fetch;
  };
  constructor(options: WebsiteCollector["options"]) {
    this.options = options;
    this.startUrl = new URL(options.url);
    if (
      !Number.isSafeInteger(options.maxPages) ||
      options.maxPages < 1 ||
      options.maxPages > 2000
    )
      throw new RangeError("maxPages must be 1-2000");
    this.canonicalUrl(this.startUrl.href);
  }
  protected abstract allowedHost(): string;
  abstract discoverPages(html: string, url: string): string[];
  abstract extractContent(html: string, url: string): CollectedPage | null;
  canonicalUrl(value: string): string {
    const url = new URL(value, this.startUrl);
    if (
      url.origin !== `https://${this.allowedHost()}` ||
      url.username ||
      url.password
    )
      throw new RangeError("URL is outside the collector host");
    const language = url.searchParams.get("lang") ?? "eng";
    if (language !== "eng")
      throw new RangeError("This collector currently supports English only");
    url.hash = "";
    url.search = "";
    url.searchParams.set("lang", "eng");
    return url.href;
  }
  async loadPage(url: string): Promise<string> {
    url = this.canonicalUrl(url);
    const filename = join(this.options.cacheDirectory, `${hash(url)}.json`);
    try {
      const cached = JSON.parse(await readFile(filename, "utf8"));
      if (cached.url !== url || hash(cached.html) !== cached.sha256)
        throw new Error("Corrupt source cache");
      return cached.html;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    if (!this.options.fetchNew)
      throw new Error("Page is not cached; use --fetch to collect it");
    // Sequential, bounded downloads; no credentials, redirects, or blind retries.
    await new Promise((resolve) => setTimeout(resolve, 300));
    const response = await (this.options.transport ?? fetch)(url, {
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      headers: {
        "User-Agent": "GospelLibraryAI/0.1 (student source collector)",
      },
    });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.includes("text/html")
    )
      throw new Error(`Collection failed (HTTP ${response.status})`);
    if (Number(response.headers.get("content-length")) > 8_000_000)
      throw new Error("Source page exceeds size limit");
    const reader = response.body!.getReader();
    const pieces: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 8_000_000) {
        await reader.cancel();
        throw new Error("Source page exceeds size limit");
      }
      pieces.push(value);
    }
    const html = new TextDecoder("utf-8", { fatal: true }).decode(
      Buffer.concat(pieces),
    );
    await writeJson(filename, {
      url,
      html,
      sha256: hash(html),
      fetchedAt: new Date().toISOString(),
    });
    return html;
  }
  async collect(): Promise<CollectionReport> {
    const queue = [this.canonicalUrl(this.startUrl.href)];
    const seen = new Set(queue);
    const report: CollectionReport = {
      discovered: queue,
      collected: [],
      failures: [],
    };
    for (let index = 0; index < queue.length; index++) {
      const url = queue[index];
      if (index >= this.options.maxPages) {
        report.failures.push({
          url,
          error: "Page limit reached; collection is incomplete",
        });
        break;
      }
      try {
        const html = await this.loadPage(url);
        const page = this.extractContent(html, url);
        if (page) report.collected.push(page);
        else {
          const links = this.discoverPages(html, url);
          if (!links.length) throw new Error("Unsupported or empty index page");
          for (const link of links)
            if (!seen.has(link)) {
              seen.add(link);
              queue.push(link);
            }
        }
      } catch (error) {
        report.failures.push({
          url,
          error: error instanceof Error ? error.message : "Collection failed",
        });
      }
    }
    return report;
  }
}

/** Reusable for Gospel Library HTML manuals and addresses with body-block pages.
 * Index pages must link descendants of the supplied subtree, never related works.
 */
export class GospelLibraryCollector extends WebsiteCollector {
  protected allowedHost() {
    return "www.churchofjesuschrist.org";
  }
  discoverPages(html: string, url: string): string[] {
    const $ = load(html);
    const prefix = this.startUrl.pathname.replace(/\/$/, "") + "/";
    const links = new Set<string>();
    $("article a[href]").each((_i, element) => {
      const candidate = new URL($(element).attr("href")!, url);
      if (
        candidate.origin !== this.startUrl.origin ||
        !candidate.pathname.startsWith(prefix) ||
        (candidate.searchParams.has("lang") &&
          candidate.searchParams.get("lang") !== "eng")
      )
        return;
      links.add(this.canonicalUrl(candidate.href));
    });
    return [...links];
  }
  extractContent(html: string, url: string): CollectedPage | null {
    const $ = load(html);
    const body = $("article .body-block");
    if (!body.length) return null;
    if (body.length !== 1 || body.find("table, video, audio").length)
      throw new Error("Unsupported content blocks; inspect before indexing");
    body
      .find(
        "script,style,aside,figure,.study-notes,sup,.note-ref,.study-note-ref",
      )
      .remove();
    body.find("br").replaceWith(" ");
    const title = normalize($("article h1").first().text());
    if (!title) throw new Error("Missing source title");
    const units: Page["units"] = [];
    let boundary = "body";
    body.find("h2,h3,h4,p,li").each((_i, element) => {
      const node = $(element);
      if (/^h[2-4]$/.test(element.tagName)) {
        boundary = node.attr("id") ?? `heading-${_i}`;
        return;
      }
      // Lists remain attached to their introducing paragraph, not duplicated.
      if (node.parents("li").length) return;
      const text = normalize(node.text());
      if (!text) return;
      if (element.tagName === "li") {
        const previous = units.at(-1);
        if (!previous || previous.boundary !== boundary)
          throw new Error("List without introducing paragraph");
        previous.text += `\n${text}`;
      } else
        units.push({
          number: units.length + 1,
          text,
          boundary,
          anchor: node.attr("id") ?? null,
        });
    });
    if (!units.length) throw new Error("No source paragraphs");
    return { title, url, units, parserVersion: 10 };
  }
}

/** Canonical chapter pages for every Standard Work; no PDF layout assumptions. */
export class ScriptureCollector extends GospelLibraryCollector {
  async collect(): Promise<CollectionReport> {
    const report = await super.collect();
    const root =
      /^\/study\/scriptures\/(ot|nt|bofm|dc-testament|pgp)(?:\/([a-z0-9-]+))?\/?$/.exec(
        this.startUrl.pathname,
      );
    if (root) {
      const books: Record<string, number> =
        scriptureBooks[root[1] as keyof typeof scriptureBooks];
      let missing = 0;
      for (const [book, chapters] of Object.entries(books)) {
        if (root[2] && root[2] !== book) continue;
        for (let chapter = 1; chapter <= chapters; chapter++) {
          if (
            !report.collected.some(
              (page) => page.book === book && page.chapter === chapter,
            )
          )
            missing++;
        }
      }
      if (missing)
        report.failures.push({
          url: this.startUrl.href,
          error: `${missing} canonical chapters/sections are missing; collection is incomplete`,
        });
    }
    return report;
  }
  discoverPages(html: string, url: string): string[] {
    // Only canonical book indexes and numbered chapters belong to scripture
    // ingestion. Introductions, study helps and title pages are not verses.
    return super.discoverPages(html, url).filter((link) => {
      const match =
        /^\/study\/scriptures\/(ot|nt|bofm|dc-testament|pgp)\/([a-z0-9-]+)(?:\/([1-9][0-9]*))?\/?$/.exec(
          new URL(link).pathname,
        );
      if (!match) return false;
      const books: Record<string, number> =
        scriptureBooks[match[1] as keyof typeof scriptureBooks];
      return (
        Object.hasOwn(books, match[2]) &&
        (!match[3] || Number(match[3]) <= books[match[2]])
      );
    });
  }
  extractContent(html: string, url: string): CollectedPage | null {
    const target = new URL(url);
    const match =
      /^\/study\/scriptures\/(ot|nt|bofm|dc-testament|pgp)\/([a-z0-9-]+)\/([1-9][0-9]*)\/?$/.exec(
        target.pathname,
      );
    if (!match) return null;
    const $ = load(html);
    const body = $("article .body-block");
    if (body.length !== 1)
      throw new Error("Expected one scripture chapter body");
    const units: Page["units"] = [];
    body.find("p[id]").each((_i, element) => {
      const node = $(element);
      const verse = /^p([1-9][0-9]*)$/.exec(node.attr("id")!);
      if (!verse) return;
      node.find("sup,.note-ref,.study-note-ref,.verse-number").remove();
      const text = normalize(node.text()).replace(/^[0-9]+\s+/, "");
      if (Number(verse[1]) !== units.length + 1 || !text)
        throw new Error("Missing, duplicate or empty scripture verses");
      units.push({
        number: Number(verse[1]),
        text,
        boundary: target.pathname,
        anchor: null,
      });
    });
    if (!units.length) throw new Error("No scripture verses");
    return {
      title:
        normalize($("title").text()) ||
        normalize($("article h1").first().text()) ||
        `${match[2]} ${match[3]}`,
      url,
      book: match[2],
      chapter: Number(match[3]),
      units,
      parserVersion: 12,
    };
  }
}

/** BYU speech pages share a format; this is not tied to one speaker or date. */
export class ByuSpeechCollector extends WebsiteCollector {
  protected allowedHost() {
    return "speeches.byu.edu";
  }
  canonicalUrl(value: string): string {
    const url = new URL(super.canonicalUrl(value));
    url.search = "";
    return url.href;
  }
  discoverPages(): string[] {
    return [];
  }
  extractContent(html: string, url: string): CollectedPage {
    const $ = load(html);
    const body = $(".individual-speech__content");
    if (body.length !== 1) throw new Error("Expected one BYU speech body");
    body.find("br").replaceWith(" ");
    const units: Page["units"] = [];
    let boundary = "body";
    body.children().each((_index, element) => {
      const node = $(element);
      node.find("sup").remove();
      if (element.tagName === "h2" && node.attr("id")) {
        boundary = node.attr("id")!;
        return;
      }
      const text = normalize(node.text());
      if (
        !text ||
        text === "© by Intellectual Reserve, Inc. All rights reserved."
      )
        return;
      if (element.tagName === "ul" || element.tagName === "ol") {
        const previous = units.at(-1);
        if (!previous || previous.boundary !== boundary)
          throw new Error("BYU list lacks introduction");
        previous.text +=
          "\n\n" +
          node
            .children("li")
            .map((_i, li) => normalize($(li).text()))
            .get()
            .join("\n");
      } else if (
        element.tagName === "p" &&
        node.hasClass("wp-block-paragraph")
      ) {
        units.push({
          number: units.length + 1,
          text,
          boundary,
          anchor: boundary === "body" ? null : boundary,
        });
      } else
        throw new Error("Unsupported BYU body block; inspect before indexing");
    });
    const title = normalize($("h1").first().text());
    if (!title || !units.length) throw new Error("Missing BYU speech content");
    return { title, url, units, parserVersion: 11 };
  }
}
