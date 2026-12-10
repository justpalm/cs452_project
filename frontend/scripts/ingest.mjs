// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, mkdir, open, unlink } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  GospelLibraryCollector,
  ByuSpeechCollector,
  ScriptureCollector,
} from "../src/server/ingestion/collectors.ts";
import {
  stableId,
  reuseChunk,
  preparePage,
  readCatalog,
  writeJson,
  collectionFromUrl,
} from "../src/server/ingestion/corpus.ts";
import {
  countEmbeddingTokens,
  embedRemote,
} from "../src/server/ingestion/embeddings.ts";
import { createOpenAIEmbeddingProvider } from "../src/server/ingestion/openai-embeddings.ts";
import {
  loadDevelopmentConfiguration,
  queryDevelopmentDatabase,
} from "./development-database.mjs";
import { reuseExistingCorpus } from "./reuse-existing-corpus.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const data = join(root, "data");
const flags = new Set(["--fetch", "--embed", "--store", "--reuse-existing"]);
const values = new Set([
  "--url",
  "--max-pages",
  "--max-tokens",
  "--edition",
  "--author",
  "--date",
  "--collection",
]);
function argumentsForRun(args) {
  const options = {};
  for (let i = 0; i < args.length; i++) {
    const name = args[i];
    if (Object.hasOwn(options, name))
      throw new Error(`Duplicate argument: ${name}`);
    if (flags.has(name)) options[name] = true;
    else if (values.has(name) && args[i + 1] && !args[i + 1].startsWith("--"))
      options[name] = args[++i];
    else throw new Error(`Unknown or incomplete argument: ${name}`);
  }
  return options;
}
const literal = (value) =>
  "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
async function main() {
  const options = argumentsForRun(process.argv.slice(2));
  await mkdir(data, { recursive: true });
  const lockName = join(data, "ingest.lock");
  const lock = await open(lockName, "wx");
  try {
    if (options["--reuse-existing"]) {
      if (Object.keys(options).length !== 1)
        throw new Error("--reuse-existing is an offline standalone operation");
      await reuseExistingCorpus();
      return;
    }
    if (!options["--url"])
      throw new Error(
        "Use --url <source URL> or --reuse-existing. Default is offline preview; --fetch downloads, --embed spends the stated token budget, --store imports completed vectors.",
      );
    const url = new URL(options["--url"]);
    const scripture = url.pathname.startsWith("/study/scriptures/");
    const byu = url.hostname === "speeches.byu.edu";
    const sourceType = scripture
      ? "scripture"
      : byu
        ? "byu_speech"
        : "church_publication";
    const group =
      options["--collection"] ??
      (scripture
        ? "scriptures"
        : byu
          ? "byu-speeches"
          : url.pathname.includes("come-follow-me")
            ? "come-follow-me"
            : url.pathname.startsWith("/study/general-conference/")
              ? "general-conference"
              : "church-manuals");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(group))
      throw new Error("Collection folder must be a lowercase slug");
    const Collector = scripture
      ? ScriptureCollector
      : byu
        ? ByuSpeechCollector
        : GospelLibraryCollector;
    const collector = new Collector({
      url: url.href,
      cacheDirectory: join(data, "sources", group),
      maxPages: Number(options["--max-pages"] ?? 20),
      fetchNew: options["--fetch"] === true,
    });
    const report = await collector.collect();
    await writeJson(
      join(
        data,
        "sources",
        group,
        `${stableId(collector.startUrl.href)}-report.json`,
      ),
      report,
    );
    console.log(
      `Discovered ${report.discovered.length}; collected ${report.collected.length}; failures ${report.failures.length}.`,
    );
    if (report.failures.length)
      throw new Error(
        `Collection incomplete: ${report.failures[0].error}. No embeddings or imports attempted; inspect the local report.`,
      );
    let catalog;
    try {
      catalog = await readCatalog(join(data, "catalog.json"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      catalog = { version: 1, publications: [], pages: [] };
    }
    const plans = [];
    for (const page of report.collected) {
      const base = scripture
        ? `https://www.churchofjesuschrist.org/study/scriptures/${collectionFromUrl(page.url)}?lang=eng`
        : page.url;
      const edition = scripture ? options["--edition"] : null;
      if (scripture && !edition)
        throw new Error(
          "Scripture requires --edition; different editions must not be mixed",
        );
      const existing =
        catalog.publications.find(
          (p) =>
            p.source_url === base &&
            p.language === "eng" &&
            p.edition === edition,
        ) ??
        plans.find(
          (p) =>
            p.publication.source_url === base &&
            p.publication.edition === edition,
        )?.publication;
      const id = existing?.id ?? stableId(`${base}:eng:${edition ?? ""}`);
      let publication = existing ?? {
        id,
        title: scripture
          ? {
              ot: "Old Testament",
              nt: "New Testament",
              bofm: "Book of Mormon",
              "dc-testament": "Doctrine and Covenants",
              pgp: "Pearl of Great Price",
            }[collectionFromUrl(page.url)]
          : page.title,
        publication_type: sourceType,
        author: options["--author"] ?? null,
        source_url: base,
        fetch_url: null,
        language: "eng",
        edition,
        speech_date: byu ? (options["--date"] ?? null) : null,
        created_at: new Date().toISOString(),
      };
      if (byu && !/^\d{4}-\d{2}-\d{2}$/.test(publication.speech_date ?? ""))
        throw new Error("BYU speech requires its verified --date YYYY-MM-DD");
      let sourcePage = {
        ...page,
        publicationId: id,
        book: page.book ?? null,
        chapter: page.chapter ?? null,
      };
      const retainedPage = catalog.pages.find(
        (p) =>
          p.publicationId === id &&
          p.book === sourcePage.book &&
          p.chapter === sourcePage.chapter,
      );
      const signature = (units) =>
        JSON.stringify(
          units.map((unit, i) => ({
            number: unit.number,
            text: unit.text,
            anchor: unit.anchor,
            newBoundary: i === 0 || units[i - 1].boundary !== unit.boundary,
          })),
        );
      if (
        retainedPage &&
        signature(retainedPage.units) === signature(sourcePage.units)
      )
        sourcePage = retainedPage;
      const publicationGroup = catalog.collections?.[id] ?? group;
      catalog.collections ??= {};
      catalog.collections[id] = publicationGroup;
      const filename = join(
        data,
        "embeddings",
        publicationGroup,
        id,
        "index.json",
      );
      let saved = { version: 1, publication, chunks: [] };
      try {
        saved = JSON.parse(await readFile(filename, "utf8"));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      // A publication may span many scripture chapter pages. Preserve its cache
      // across pages as well as across runs.
      publication = existing ?? saved.publication;
      const prepared = preparePage(publication, sourcePage);
      if (prepared.chunks.length > 100)
        throw new Error(
          "Source page exceeds the 100-chunk atomic import limit; inspect chunking before embedding",
        );
      const shared = plans.find((p) => p.filename === filename)?.saved ?? saved;
      const chunks = prepared.chunks.map((chunk) =>
        reuseChunk(chunk, shared.chunks),
      );
      plans.push({
        publication,
        page: sourcePage,
        chunks,
        input: prepared.input,
        filename,
        saved: shared,
      });
    }
    const pendingTokens = plans.reduce(
      (total, p) =>
        total +
        p.chunks.reduce(
          (n, c, i) => n + (c.embedding ? 0 : countEmbeddingTokens(p.input[i])),
          0,
        ),
      0,
    );
    console.log(
      `Prepared ${plans.reduce((n, p) => n + p.chunks.length, 0)} chunks; ${pendingTokens} tokens need new embeddings. Existing cached vectors are reused.`,
    );
    if (!options["--embed"] && !options["--store"]) return;
    const budget = Number(options["--max-tokens"] ?? 0);
    if (
      options["--embed"] &&
      (!Number.isSafeInteger(budget) || budget < pendingTokens || budget < 1)
    )
      throw new Error(
        "Supply --max-tokens covering the preview before paid embedding",
      );
    loadDevelopmentConfiguration({ openai: Boolean(options["--embed"]) });
    const provider = options["--embed"]
      ? createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY)
      : null;
    for (const plan of plans) {
      const missing = plan.chunks
        .map((c, i) => (c.embedding ? -1 : i))
        .filter((i) => i >= 0);
      for (let start = 0; provider && start < missing.length; start += 32) {
        const indices = missing.slice(start, start + 32);
        const reservation = `${plan.filename}.pending`;
        await mkdir(dirname(plan.filename), {
          recursive: true,
        });
        const file = await open(reservation, "wx");
        await file.close();
        // If a call fails or its result cannot be saved, leave the reservation:
        // its cost/outcome is uncertain and must not be retried blindly.
        const result = await embedRemote(
          indices.map((i) => plan.input[i]),
          plan.chunks[indices[0]].embedding_model,
          provider,
        );
        indices.forEach((index, i) => {
          plan.chunks[index].embedding = result.vectors[i];
        });
        for (const chunk of plan.chunks.filter((c) => c.embedding)) {
          if (!plan.saved.chunks.some((c) => c.id === chunk.id))
            plan.saved.chunks.push(chunk);
        }
        await writeJson(plan.filename, plan.saved);
        await unlink(reservation);
      }
      if (plan.chunks.some((c) => !c.embedding))
        throw new Error(
          "Missing vectors; preview or explicitly embed before storing",
        );
      if (!catalog.publications.some((p) => p.id === plan.publication.id))
        catalog.publications.push(plan.publication);
      const key = (p) => JSON.stringify([p.publicationId, p.book, p.chapter]);
      // Retain old snapshots too: database imports and local files cannot commit
      // atomically, and existing chunk hashes must still resolve after a failure.
      if (
        !catalog.pages.some(
          (p) =>
            key(p) === key(plan.page) &&
            p.parserVersion === plan.page.parserVersion &&
            JSON.stringify(p.units) === JSON.stringify(plan.page.units),
        )
      )
        catalog.pages.push(plan.page);
    }
    await writeJson(join(data, "catalog.json"), catalog);
    if (options["--store"]) {
      for (const plan of plans) {
        await queryDevelopmentDatabase(`begin; set local standard_conforming_strings=on; set local statement_timeout='60s'; set local role service_role;
select public.import_corpus(${literal([plan.publication])},${literal(plan.chunks.map((c) => ({ ...c, embedding: JSON.stringify(c.embedding) })))}) as imported; commit;`);
      }
      console.log(
        "Stored completed batches; exact repeats do not overwrite existing vectors.",
      );
    }
  } finally {
    await lock.close();
    await unlink(lockName);
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
