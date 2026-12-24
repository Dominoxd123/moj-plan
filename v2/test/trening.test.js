import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { bledyOsi, planDnia } from '../js/silnik/plan.js';
import { bezTreningu, godzinyTreningu, roznicaDrogi, roznice, wstawTrening, zTreningiem } from '../js/silnik/trening.js';
import { rutynaWieczor } from '../js/silnik/rutyny.js';
import { zadaniaDnia } from '../js/silnik/zadania.js';
import { pustyStan } from '../js/silnik/stan.js';

const dane = przyklad();
const PON = '2030-01-14', SOB = '2030-01-19';
const krotko = (os) => os.map((b) => `${Math.floor(b.od / 60)}:${String(b.od % 60).padStart(2, '0')} ${b.co}`);
const osZ = (bloki) => bloki.map(([od, doo, typ, co, obszar = null], i) => ({ id: `x${i}`, od: od * 60, do: doo * 60, odPlan: od * 60, dlPlan: (doo - od) * 60, typ, co, obszar }));

test('bez treningu: po szkole od razu powrót, reszta to czas wolny', () => {
  const os = bezTreningu(osZ([[8, 14, 'stale', 'Zajęcia', 'szkola'], [14, 15, 'dojazd', 'Na basen'], [15, 16, 'stale', 'Trening', 'trening'], [16, 17, 'dojazd', 'Zakupy i powrót'], [17, 18, 'posilek', 'Kolacja']]));
  assert.deepEqual(krotko(os), ['8:00 Zajęcia', '14:00 Zakupy i powrót', '15:00 Czas wolny', '17:00 Kolacja']);
  assert.deepEqual(bledyOsi(os), []);
});

test('bez treningu z domu: znikają oba dojazdy i pakowanie torby', () => {
  const os = bezTreningu(osZ([[12, 13, 'elastyczne', 'Nauka', 'szkola'], [13, 14, 'zapas', 'Torba na trening'], [14, 15, 'dojazd', 'Na basen'], [15, 16, 'stale', 'Trening', 'trening'], [16, 17, 'dojazd', 'Powrót'], [17, 18, 'posilek', 'Kolacja']]));
  assert.deepEqual(krotko(os), ['12:00 Nauka', '13:00 Czas wolny', '17:00 Kolacja']);
});

test('bez treningu powrót trwa tyle, co ze szkoły, a nie z treningu', () => {
  const b = (od, doo, typ, obszar) => ({ od, do: doo, typ, co: typ, obszar });
  const d = { tydzienSzkolny: { dni: {
    pon: [b('8:00', '14:00', 'stale', 'szkola'), b('14:00', '14:40', 'dojazd'), b('14:40', '16:00', 'stale', 'trening'), b('16:00', '16:15', 'dojazd')],
    wt: [b('8:00', '14:00', 'stale', 'szkola'), b('14:00', '14:25', 'dojazd'), b('14:25', '15:00', 'posilek')],
  } } };
  assert.deepEqual([roznicaDrogi(d, 'szkola'), roznicaDrogi(d, 'nauka')], [10, 0]);
  const os = bezTreningu(osZ([[8, 14, 'stale', 'Zajęcia', 'szkola'], [14, 15, 'dojazd', 'Na basen'], [15, 16, 'stale', 'Trening', 'trening'], [16, 17, 'dojazd', 'Powrót']]), 10);
  assert.deepEqual(krotko(os), ['8:00 Zajęcia', '14:00 Powrót', '15:10 Czas wolny']);
  assert.deepEqual(bledyOsi(os), []);
});

test('przełącznik zmienia plan, zadania i rutynę wieczorną', () => {
  const s = pustyStan('2030-01-07');
  s.ustawienia.pominPierwszeDni = true;
  const ma = () => zadaniaDnia(dane, s, PON).zadania.some((z) => z.id === 'trening');
  const twarz = () => rutynaWieczor(dane, PON, s.dni[PON]).kroki[1].tekst;
  assert.deepEqual([ma(), /żel X/.test(twarz())], [true, true]);
  s.dni[PON] = { zrobione: {}, treningKlub: false };
  assert.deepEqual([ma(), /żel X/.test(twarz())], [false, false]);
  delete s.dni[PON].treningKlub;
  assert.equal(ma(), true);
});

test('dodatkowy trening: godziny z danych, trening w domu odpada, reszta dnia bez dziur', () => {
  const plan = planDnia(dane, SOB), g = godzinyTreningu(dane, 'sob');
  assert.deepEqual([g, godzinyTreningu(dane, 'ndz').od], [{ od: 570, do: 630 }, 960]);
  const { os } = wstawTrening(dane, plan.os, g);
  assert.deepEqual(bledyOsi(os), []);
  assert.deepEqual(krotko(os), ['8:00 Pobudka', '8:30 Śniadanie', '9:00 Czas wolny', '9:30 Dodatkowy trening', '10:30 Czas wolny', '12:00 Zęby, czytanie']);
  assert.deepEqual(roznice(plan.os, os).map((z) => [z.co, z.rodzaj]), [['Trening w domu: B (gdy pada)', 'wypada'], ['Czas wolny', 'krocej']]);
  assert.match(rutynaWieczor(dane, SOB, { treningKlub: true }).kroki[1].tekst, /żel X/);
});

test('posiłek i rutyna z czasu treningu przechodzą po nim', () => {
  const os = osZ([[8, 9, 'elastyczne', 'Zakupy', 'dom'], [9, 10, 'rutyna', 'Prysznic', 'wyglad'], [10, 11, 'posilek', 'Obiad'], [11, 13, 'elastyczne', 'Robot', 'robot'], [13, 16, 'wolne', 'Czas wolny'], [16, 17, 'rutyna', 'Wieczór', 'glowa']]);
  const w = wstawTrening({ tydzienSzkolny: { dni: {} } }, os, { od: 540, do: 660 });
  assert.deepEqual(bledyOsi(w.os), []);
  assert.deepEqual(krotko(w.os).slice(0, 4), ['8:00 Zakupy', '9:00 Dodatkowy trening', '11:00 Prysznic', '12:00 Obiad']);
  assert.equal(w.os.at(-1).od, 16 * 60);
});

test('dodatkowy trening nie wchodzi na stałe punkty ani na sen', () => {
  const os = planDnia(dane, PON).os;
  assert.equal(wstawTrening(dane, os, { od: 13 * 60, do: 15 * 60 }).blok.co, 'Zajęcia');
  assert.match(wstawTrening(dane, os, { od: 20 * 60, do: 22 * 60 }).problem, /snem/);
  assert.match(wstawTrening(dane, os, { od: 600, do: 600 }).problem, /później/);
  // Zapisana godzina, która przestała pasować, nie psuje dnia
  const p = zTreningiem(dane, planDnia(dane, '2030-01-16'), { treningKlub: true, trening: { od: 600, do: 700 } });
  assert.deepEqual([bledyOsi(p.os), p.stale[0].co], [[], 'Dodatkowy trening']);
});

test('w przerwie zmienia się stały punkt', () => {
  const klub = '2030-02-04', dom = '2030-02-07';
  assert.deepEqual(zTreningiem(dane, planDnia(dane, klub), { treningKlub: false }).stale, []);
  assert.deepEqual(zTreningiem(dane, planDnia(dane, dom), { treningKlub: true, trening: { od: 600, do: 660 } }).stale, [{ co: 'Dodatkowy trening', od: 600, obszar: 'trening' }]);
});
