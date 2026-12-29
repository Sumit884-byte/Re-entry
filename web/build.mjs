import { rows } from '../simulation/results.mjs';
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const engine = ['index', 'sample'].map((name) =>
  stripTypeScriptTypes(read('../src/engine/' + name + '.ts')).replace(/^export /gm, ''),
);
const unit = JSON.parse(read('../content/unit.json'));
for (const lesson of unit.lessons) {
  const { check, practice, minutes } = lesson;
  if (
    !check.options[check.answer] ||
    !check.reasons[check.correctReason] ||
    !practice.options[practice.answer] ||
    !(minutes > 0)
  )
    throw Error('Incomplete lesson ' + lesson.id);
}
const scripts = [
  ...engine,
  'const stats=' + JSON.stringify(rows) + ';',
  'const unit = ' + JSON.stringify(unit).replaceAll('<', '\\u003c') + ';',
  read('balance.mjs').replace(/^export /gm, ''),
  read('session.mjs').replace(/^export /gm, ''),
  read('app.js'),
].join('\n');
const page = read('page.html')
  .replace('/*styles*/', () => read('style.css'))
  .replace('/*scripts*/', () => scripts);
if (!page.includes('const unit = ')) throw Error('Missing script slot');
const dist = new URL('../dist/', import.meta.url);
mkdirSync(dist, { recursive: true });
writeFileSync(new URL('index.html', dist), page);
console.log('Built dist/index.html with ' + unit.lessons.length + ' lessons.');
