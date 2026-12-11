// AI-assisted: see AI-ATTRIBUTION.md
// Read-only hosted verification using a retained passage vector, never OpenAI.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  readCatalog,
  resolveCatalogPassage,
  validateMatches,
} from "../src/server/ingestion/corpus.ts";
import {
  loadDevelopmentConfiguration,
  queryDevelopmentDatabase,
} from "./development-database.mjs";

async function main() {
  loadDevelopmentConfiguration();
  const catalog = await readCatalog(
    new URL("../../data/catalog.json", import.meta.url),
  );
  const groups = await Promise.all(
    catalog.publications.map(async (publication) => {
      const collection =
        catalog.collections?.[publication.id] ??
        (publication.publication_type === "scripture"
          ? "scriptures"
          : "byu-speeches");
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(collection))
        throw new Error("Invalid local collection folder");
      return JSON.parse(
        await readFile(
          new URL(
            `../../data/embeddings/${collection}/${publication.id}/index.json`,
            import.meta.url,
          ),
          "utf8",
        ),
      );
    }),
  );
  const expected = groups.flatMap((group) => group.chunks);
  const rows =
    await queryDevelopmentDatabase(`begin read only; set local role service_role;
select to_jsonb(p) as publication, to_jsonb(c)-'embedding' as chunk, 1::float8 as similarity
from public.content_chunks c join public.publications p on p.id=c.publication_id order by c.id; commit;`);
  assert.equal(rows.length, expected.length);
  const normalize = (chunk) => ({
    ...chunk,
    created_at: new Date(chunk.created_at).toISOString(),
    retired_at: null,
  });
  for (const row of rows) {
    const saved = expected.find((chunk) => chunk.id === row.chunk.id);
    assert.ok(saved, "Unexpected stored chunk ID");
    const { embedding, ...metadata } = saved;
    assert.equal(embedding.length, 1536);
    assert.deepEqual(normalize(row.chunk), normalize(metadata));
    if (row.chunk.retired_at === null) resolveCatalogPassage(row, catalog);
  }
  const active = rows.find((row) => row.chunk.retired_at === null);
  const query = expected.find((chunk) => chunk.id === active?.chunk.id);
  assert.ok(query, "No active stored vector to verify");
  const matches =
    await queryDevelopmentDatabase(`begin read only; set local role service_role;
select * from public.search_chunks('${JSON.stringify(query.embedding.map(Math.fround))}'::extensions.vector,1,
array['scripture','byu_speech','church_publication'],20,-1); commit;`);
  const verified = validateMatches(matches, [
    "scripture",
    "byu_speech",
    "church_publication",
  ]);
  assert.ok(
    verified.some((match) => match.chunk.id === query.id),
    "Retained target not found in top 20",
  );
  for (const match of verified) resolveCatalogPassage(match, catalog);
  console.log(
    `PASS: ${catalog.publications.length} publications, ${rows.length} hosted chunk IDs/locators/hashes/configurations match retained artifacts; all active passages resolve; ${verified.length} hosted search results resolve and include the retained target. No paid calls or writes.`,
  );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
