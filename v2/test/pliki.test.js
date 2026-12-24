import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { naSzlaku, rysunekGory } from '../js/widoki/gora.js';

const v2 = new URL('../', import.meta.url);
const pliki = readdirSync(v2, { recursive: true }).filter((p) => /^(index\.html|manifest\.json|(css|js|czcionki|ikony)\/.+\.(css|js|woff2|png))$/.test(p)).sort();

// Po zmianie plików: ODSWIEZ=1 node --test test/pliki.test.js
test('sw.js zna wszystkie pliki i ma aktualną wersję', () => {
  const skrot = createHash('sha256');
  for (const p of pliki) skrot.update(p).update(readFileSync(new URL(p, v2)));
  const wersja = skrot.digest('hex').slice(0, 10), adres = new URL('sw.js', v2);
  if (process.env.ODSWIEZ) {
    writeFileSync(adres, readFileSync(adres, 'utf8').replace(/const WERSJA = '.*';/, `const WERSJA = '${wersja}';`)
      .replace(/const PLIKI = \[[^\]]*\];/, `const PLIKI = [\n  './',\n${pliki.map((p) => `  './${p}',\n`).join('')}];`));
  }
  const sw = readFileSync(adres, 'utf8');
  assert.equal(/const WERSJA = '(.*)';/.exec(sw)[1], wersja, 'Uruchom: ODSWIEZ=1 node --test test/pliki.test.js');
  assert.deepEqual([...sw.matchAll(/'\.\/(.+)',/g)].map((x) => x[1]), pliki);
});

// Pierwsza aplikacja działa piętro wyżej i zapamiętuje też nasze pliki, więc wspólnej pamięci nie wolno czytać.
test('sw.js czyta tylko z własnej pamięci', () => {
  assert.ok(!/caches\.match\(/.test(readFileSync(new URL('sw.js', v2), 'utf8')));
});

test('szlak zaczyna się w lesie i kończy na szczycie', () => {
  assert.deepEqual([naSzlaku(0).x, naSzlaku(0).y], [38, 322]);
  assert.deepEqual([naSzlaku(1).x, naSzlaku(1).y], [212, 76]);
  assert.ok(naSzlaku(0.75).y < naSzlaku(0.25).y);
  assert.ok(!/NaN|undefined/.test(rysunekGory(1).html));
});
