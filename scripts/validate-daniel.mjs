import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'public');
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = readFileSync(path.join(root, 'daniel/index.html'), 'utf8');
const scriptPath = html.match(/src="(\/daniel\/release\/[\w-]+\.js)"/)?.[1];
const stylePath = html.match(/href="(\/daniel\/release\/[\w-]+\.css)"/)?.[1];
assert.ok(scriptPath, 'Missing hashed Daniel application entry');
assert.ok(stylePath, 'Missing hashed Daniel stylesheet');
assert.match(path.basename(scriptPath), /-[A-Za-z0-9_-]{8}\.js$/, 'Daniel JS is not content hashed');
assert.match(path.basename(stylePath), /-[A-Za-z0-9_-]{8}\.css$/, 'Daniel CSS is not content hashed');
assert.ok(html.includes('href="https://www.saintfieldbaptist.org.uk/daniel/"'), 'Missing canonical URL');

const releaseDirectory = path.join(root, 'daniel/release');
const releaseFiles = readdirSync(releaseDirectory).sort();
assert.ok(releaseFiles.includes(path.basename(scriptPath)), 'Built Daniel JS entry is missing');
assert.ok(releaseFiles.includes(path.basename(stylePath)), 'Built Daniel CSS entry is missing');
assert.ok(
  releaseFiles.every((name) => /-[A-Za-z0-9_-]{8}\.(?:js|css)$/.test(name)),
  'Unexpected unversioned release file',
);

const sources = [
  html,
  readFileSync(path.join(root, scriptPath.slice(1)), 'utf8'),
  readFileSync(path.join(root, stylePath.slice(1)), 'utf8'),
];
for (const source of sources) {
  assert.doesNotMatch(source, /(?<!\/daniel)\/assets\//, 'Unrebased Daniel asset path');
  for (const [, asset] of source.matchAll(
    /(\/daniel\/assets\/[\w.-]+\.(?:jpg|jpeg|png|webp|svg|gif|pdf|json|gz|mp4|woff2?))/g,
  )) {
    assert.ok(existsSync(path.join(root, asset)), `Missing Daniel asset: ${asset}`);
  }
}

const data = JSON.parse(readFileSync(path.join(repo, 'microsites/daniel/src/data/content.json'), 'utf8'));
const escapeHtml = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
assert.deepEqual(
  data.studies.map((study) => study.id),
  [1, 2, 3, 4, 5, 6, 7, 8],
  'The eight Daniel studies are required',
);
assert.equal(
  (html.match(/class="study-index-card"/g) ?? []).length,
  data.studies.length,
  'The static study index is incomplete',
);
for (const study of data.studies) {
  const summary = study.blocks.find((block) => block.kind === 'p')?.text;
  assert.ok(html.includes(escapeHtml(study.title)), `Static study title is missing: ${study.title}`);
  assert.ok(html.includes(escapeHtml(study.reference)), `Static study reference is missing: ${study.reference}`);
  assert.ok(summary && html.includes(escapeHtml(summary)), `Static study summary is missing: ${study.id}`);
  assert.ok(html.includes(`href="/daniel/#study-${study.id}"`), `Static study link is missing: ${study.id}`);
}
assert.equal(data.prophecy.timeline.length, 7, 'The Study 8 timeline requires all seven stages');
for (const id of data.studies.map((study) => study.id)) {
  const suffix = id === 6 ? '-audience' : id === 7 ? '-dream' : id === 8 ? '-kingdom' : '';
  assert.ok(existsSync(path.join(root, `daniel/assets/scene-${id}${suffix}.jpg`)), `Missing study ${id} scene`);
}
const bible = JSON.parse(readFileSync(path.join(root, 'daniel/assets/kjv.json'), 'utf8'));
assert.equal(bible.id, 'kjv');
assert.equal(bible.books.length, 66);

if (process.argv[2] === 'dist') {
  const sitemap = readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('<loc>https://www.saintfieldbaptist.org.uk/daniel/</loc>'), 'Daniel missing from sitemap');
}
console.log(`Validated React Daniel microsite in ${root}`);
