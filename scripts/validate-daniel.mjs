import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'public');
const html = readFileSync(path.join(root, 'daniel/index.html'), 'utf8');
const release = html.match(/src="(\/daniel\/release\/[a-f0-9]{16})\/app\.js"/)?.[1];
assert.ok(release, 'Missing Daniel release entry');
assert.ok(html.includes(`href="${release}/styles.css"`), 'Styles and application release differ');
assert.ok(html.includes(`fetch('${release}/content.json')`), 'Study data and application release differ');
assert.ok(html.includes('href="https://www.saintfieldbaptist.org.uk/daniel/"'), 'Missing canonical URL');
const directory = path.join(root, release);
const releaseFiles = readdirSync(directory).sort((a, b) => a.localeCompare(b));
const hash = createHash('sha256');
for (const name of releaseFiles) {
  hash
    .update(name)
    .update('\0')
    .update(readFileSync(path.join(directory, name)));
}
assert.equal(hash.digest('hex').slice(0, 16), path.basename(release), 'Daniel release contents do not match its hash');

const modules = releaseFiles.filter((name) => name.endsWith('.js'));
const documentSources = [html, readFileSync(path.join(directory, 'styles.css'), 'utf8')];
const reachableModules = new Set();
function visitModule(name) {
  if (reachableModules.has(name)) return;
  assert.ok(modules.includes(name), `Missing Daniel module: ${name}`);
  reachableModules.add(name);
  const code = readFileSync(path.join(directory, name), 'utf8');
  documentSources.push(code);
  for (const [, dependency] of code.matchAll(/\b(?:from\s*|import\s*\(\s*)['"]\.\/([\w.-]+\.js)['"]/g)) {
    visitModule(dependency);
  }
}
visitModule('app.js');
assert.deepEqual([...reachableModules].sort(), [...modules].sort(), 'Daniel release contains unreachable modules');
for (const source of documentSources) {
  assert.doesNotMatch(source, /(?<!\/daniel)\/assets\//, 'Unrebased Daniel asset path');
  for (const [, asset] of source.matchAll(
    /(\/daniel\/assets\/[\w.-]+\.(?:jpg|jpeg|png|webp|svg|gif|pdf|json|gz|mp4|woff2?))/g,
  )) {
    assert.ok(existsSync(path.join(root, asset)), `Missing Daniel asset: ${asset}`);
  }
}

const data = JSON.parse(readFileSync(path.join(directory, 'content.json'), 'utf8'));
assert.deepEqual(
  data.studies.map((study) => study.id),
  [1, 2, 3, 4, 5, 6, 7, 8],
  'The eight Daniel studies are required',
);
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
console.log(`Validated standalone Daniel release ${release} in ${root}`);
