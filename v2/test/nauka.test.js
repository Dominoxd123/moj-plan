import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { nadchodzace, przydzial, usunSprawdzian, zapiszSprawdzian } from '../js/silnik/nauka.js';
import { eksportuj, wczytajPlik } from '../js/silnik/import.js';
import { pustyStan, uzupelnijStan } from '../js/silnik/stan.js';
import { bledyOsi } from '../js/silnik/plan.js';
import { zadaniaDnia } from '../js/silnik/zadania.js';

// 14 stycznia 2030 to poniedziałek. W przykładzie nauka jest od poniedziałku do piątku.
const dane = przyklad();
const stanZ = (...lista) => { const s = pustyStan('2030-01-01'); s.ustawienia.pominPierwszeDni = true; for (const [rodzaj, przedmiot, data, temat] of lista) zapiszSprawdzian(s, { rodzaj, przedmiot, data, temat }); return s; };
const nauka = (s, k) => zadaniaDnia(dane, s, k).plan.os.find((b) => b.obszar === 'szkola' && b.typ === 'elastyczne').co;
const dni = (s, od) => [...przydzial(dane, s, od)].map(([k, x]) => `${k.slice(8)} ${x.przedmiot}`).sort();

test('bez sprawdzianów każdy dzień ma swój przedmiot', () => {
  const s = stanZ();
  assert.equal(nauka(s, '2030-01-14'), 'Nauka szkolna: chemia');
  assert.equal(nauka(s, '2030-01-15'), 'Nauka szkolna: historia. Weź atlas');
  assert.equal(nauka(s, '2030-01-17'), 'Nauka szkolna');
  assert.equal(zadaniaDnia(dane, s, '2030-01-15').zadania.find((z) => z.id === 'nauka').nazwa, 'Nauka szkolna: historia');
  const bezPola = { ...dane, nauka: undefined };
  assert.ok(zadaniaDnia(bezPola, s, '2030-01-14').zadania.some((z) => z.nazwa === 'Nauka szkolna'));
});

test('sprawdzian bierze trzy ostatnie bloki, kartkówka jeden', () => {
  assert.deepEqual(dni(stanZ(['sprawdzian', 'Muzyka', '2030-01-18']), '2030-01-14'), ['15 Muzyka', '16 Muzyka', '17 Muzyka']);
  assert.deepEqual(dni(stanZ(['kartkowka', 'Muzyka', '2030-01-18']), '2030-01-14'), ['17 Muzyka']);
  // Weekend bez nauki: przed poniedziałkiem liczy się piątek
  assert.deepEqual(dni(stanZ(['kartkowka', 'Muzyka', '2030-01-21']), '2030-01-14'), ['18 Muzyka']);
  assert.equal(nauka(stanZ(['sprawdzian', 'Muzyka', '2030-01-18', 'nuty']), '2030-01-15'), 'Nauka szkolna: muzyka. Sprawdzian w piątek: nuty');
});

test('dwa sprawdziany blisko siebie dzielą się dniami', () => {
  const s = stanZ(['sprawdzian', 'Chemia', '2030-01-17'], ['sprawdzian', 'Historia', '2030-01-18'], ['kartkowka', 'Muzyka', '2030-01-17']);
  assert.deepEqual(dni(s, '2030-01-14'), ['14 Chemia', '15 Muzyka', '16 Chemia', '17 Historia']);
  // Dzień pokazuje to samo, niezależnie od tego, skąd się na niego patrzy
  for (const k of ['2030-01-14', '2030-01-15', '2030-01-16', '2030-01-17']) assert.equal(przydzial(dane, s, k).get(k).przedmiot, przydzial(dane, s, '2030-01-14').get(k).przedmiot);
});

test('sprawdzian w sam dzień i miniony nie zajmują nauki, a w przerwie nie ma bloków', () => {
  assert.equal(nauka(stanZ(['sprawdzian', 'Muzyka', '2030-01-14']), '2030-01-14'), 'Nauka szkolna: chemia');
  assert.deepEqual(dni(stanZ(['sprawdzian', 'Muzyka', '2030-02-12']), '2030-02-04'), []);
  const s = stanZ(['kartkowka', 'Muzyka', '2030-01-20'], ['sprawdzian', 'Chemia', '2030-01-16']);
  assert.deepEqual(nadchodzace(s, '2030-01-16').map((x) => x.przedmiot), ['Chemia', 'Muzyka']);
  assert.deepEqual(nadchodzace(s, '2030-01-17').map((x) => x.przedmiot), ['Muzyka']);
});

test('zapis, poprawka, usunięcie i kopia', () => {
  const s = stanZ(['sprawdzian', 'Wiedza o: sztuce.', '2030-01-18']);
  assert.deepEqual(s.sprawdziany, [{ id: 's1', data: '2030-01-18', przedmiot: 'Wiedza o sztuce', rodzaj: 'sprawdzian', temat: '' }]);
  zapiszSprawdzian(s, { ...s.sprawdziany[0], data: '2030-01-17' });
  assert.deepEqual([s.sprawdziany.length, s.sprawdziany[0].data], [1, '2030-01-17']);
  assert.equal(zapiszSprawdzian(s, { rodzaj: 'sprawdzian', przedmiot: ' ', data: '2030-01-18' }), null);
  assert.equal(zapiszSprawdzian(s, { rodzaj: 'sprawdzian', przedmiot: 'Chemia', data: '' }), null);
  assert.deepEqual(wczytajPlik(eksportuj(s, dane), '2030-01-14').stan.sprawdziany, s.sprawdziany);
  usunSprawdzian(s, 's1');
  assert.deepEqual(s.sprawdziany, []);
  const stary = pustyStan('2030-01-01'); delete stary.sprawdziany;
  assert.equal(nauka(stary, '2030-01-14'), 'Nauka szkolna: chemia');
  assert.deepEqual(uzupelnijStan(stary).sprawdziany, []);
  assert.deepEqual(bledyOsi(zadaniaDnia(dane, stary, '2030-01-14').plan.os), []);
});
