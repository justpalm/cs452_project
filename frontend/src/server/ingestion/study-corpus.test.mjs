// AI-assisted: see AI-ATTRIBUTION.md
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { studySources, studyCitationUrl, studyPublicationId, studyMetadata, studyCreatedAt, studyPublicationUrl } from './study-corpus.ts';
import { sourceOptions } from '../../lib/source-filters.ts';
import { adaptWorkMatches } from '../retrieval/work-matches.ts';
import { validateHostedMatches } from '../retrieval/question-search.ts';
import { resolvePassage } from '../retrieval/resolve-passage.ts';

const hash = text => createHash('sha256').update(text).digest('hex');
test('Study Resources source filter matches the live publication URL', () => {
  const filter = sourceOptions.find(option => option.id === 'study-resources');
  assert.equal(studyPublicationUrl, 'https://www.churchofjesuschrist.org/study/scriptures/study-helps?lang=eng');
  assert.equal(filter?.url, studyPublicationUrl);
});

function fixture(chunkerVersion = 6) {
  const text = 'Charity\n\nThe pure love of Christ.';
  const draft = { start_unit: 1, end_unit: 1, start_anchor: 'p1', end_anchor: 'p1', text };
  const page = { path: 'gs/charity', title: 'Charity', book: 'gs', chapter: 1, chunkerVersion, htmlSha256: 'x',
    units: [{ number: 1, text: 'The pure love of Christ.', boundary: 'gs/charity/0', anchor: 'p1' }], chunks: [draft] };
  const sources = studySources({ pages: [page] });
  const { scripture_type, scripture_book, scripture_chapter_or_section, ...metadata } = studyMetadata;
  void scripture_type; void scripture_book; void scripture_chapter_or_section;
  const row = { publication: { ...metadata, id: studyPublicationId, created_at: studyCreatedAt },
    chunk: { id: '12345678-1234-1234-1234-123456789012', publication_id: studyPublicationId,
      book: 'gs', chapter: 1, start_unit: 1, end_unit: 1, start_anchor: 'p1', end_anchor: 'p1',
      content_hash: hash(text), parser_version: 9, chunking_version: chunkerVersion, embedding_model: chunkerVersion,
      created_at: studyCreatedAt, retired_at: null }, similarity: 1 };
  return { sources, row, text };
}

test('whole-publication RPC row resolves to exact page text and source anchor', () => {
  const { sources, row, text } = fixture();
  const adapted = adaptWorkMatches([row], sources);
  const matches = validateHostedMatches(adapted.rows, { sources: ['church_publication'] });
  const resolved = resolvePassage(matches[0], adapted.sources.get(row.chunk.id));
  assert.equal(resolved.text, text);
  assert.equal(resolved.citation.url, 'https://beta.churchofjesuschrist.org/study/scriptures/gs/charity?lang=eng#p1');
  assert.equal(resolved.title, 'Study Resources — Charity');
  assert.equal(resolved.source, 'church_publication');
});

test('entry-oriented version 7 chunks resolve without breaking retained version 6 rows', () => {
  const { sources, row, text } = fixture(7);
  const adapted = adaptWorkMatches([row], sources);
  const matches = validateHostedMatches(adapted.rows, { sources: ['church_publication'] });
  assert.equal(resolvePassage(matches[0], adapted.sources.get(row.chunk.id)).text, text);
  assert.throws(() => adaptWorkMatches([{
    ...row, chunk: { ...row.chunk, embedding_model: 6 },
  }], sources), /Invalid Study Resources work/);
});

test('source filters and retained hashes reject cross-source or altered results', () => {
  const { sources, row } = fixture();
  const adapted = adaptWorkMatches([row], sources);
  assert.throws(() => validateHostedMatches(adapted.rows, { sources: ['scripture'] }), /scope/);
  const matches = validateHostedMatches(adapted.rows, { sources: ['church_publication'] });
  assert.throws(() => resolvePassage({ ...matches[0], chunk: { ...matches[0].chunk, content_hash: 'f'.repeat(64) } },
    adapted.sources.get(row.chunk.id)), /hash/);
  const source = adapted.sources.get(row.chunk.id);
  assert.throws(() => resolvePassage(matches[0], { ...source, parsed: { ...source.parsed,
    units: source.parsed.units.map(u => ({ ...u, text: 'Altered citation evidence.' })) } }), /hashed source/);
  assert.throws(() => adaptWorkMatches([{ ...row, publication: { ...row.publication, id: row.chunk.id } }], sources), /identity/);
});

test('visual collections, unsafe paths and fabricated anchors are rejected', () => {
  for (const path of ['bible-maps/1', 'history-photos/1', '../secret', 'nt/john/3']) assert.throws(() => studyCitationUrl(path, null));
  assert.throws(() => studyCitationUrl('gs/charity', 'bad anchor'));
  assert.equal(studyCitationUrl('jst/jst-gen/9', null), 'https://beta.churchofjesuschrist.org/study/scriptures/jst/jst-gen/9?lang=eng');
});
