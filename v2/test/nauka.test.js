import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { innePrzedmioty, lekcjeDnia, nadchodzace, nastepneLekcje, nastepnyDzienLekcji, przydzial, tydzienNauki, usunSprawdzian, zapiszSprawdzian } from '../js/silnik/nauka.js';
import { modelDzis } from '../js/widoki/dzis-model.js';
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
  const { id } = s.sprawdziany[0];
  assert.match(id, /^s\w+$/);
  assert.deepEqual(s.sprawdziany, [{ id, data: '2030-01-18', przedmiot: 'Wiedza o sztuce', rodzaj: 'sprawdzian', temat: '' }]);
  zapiszSprawdzian(s, { ...s.sprawdziany[0], data: '2030-01-17' });
  assert.deepEqual([s.sprawdziany.length, s.sprawdziany[0].data], [1, '2030-01-17']);
  assert.equal(zapiszSprawdzian(s, { rodzaj: 'sprawdzian', przedmiot: ' ', data: '2030-01-18' }), null);
  assert.equal(zapiszSprawdzian(s, { rodzaj: 'sprawdzian', przedmiot: 'Chemia', data: '' }), null);
  assert.deepEqual(wczytajPlik(eksportuj(s, dane), '2030-01-14').stan.sprawdziany, s.sprawdziany);
  usunSprawdzian(s, id);
  assert.deepEqual(s.sprawdziany, []);
  const stary = pustyStan('2030-01-01'); delete stary.sprawdziany;
  assert.equal(nauka(stary, '2030-01-14'), 'Nauka szkolna: chemia');
  assert.deepEqual(uzupelnijStan(stary).sprawdziany, []);
  assert.deepEqual(bledyOsi(zadaniaDnia(dane, stary, '2030-01-14').plan.os), []);
});

/* Plan lekcji */
const zLekcjami = () => {
  const d = przyklad(), l = (od, doo, przedmiot) => ({ od, do: doo, przedmiot });
  d.nauka.szkola = {
    przedmioty: ['Chemia', 'Historia', 'Muzyka'], bezSprawdzianow: ['Basen'], dopiski: { Muzyka: 'Weź nuty' },
    lekcje: {
      pon: [l('10:00', '10:50', 'Plastyka'), l('11:00', '14:00', 'Historia')], wt: [l('10:00', '14:00', 'Chemia')], sr: [l('10:00', '14:00', 'Muzyka')],
      czw: [l('10:00', '14:00', 'Historia')], pt: [l('10:00', '12:00', 'Basen'), l('12:00', '14:00', 'Chemia')],
    },
  };
  return d;
};

test('każdy przedmiot wypada dzień przed swoją lekcją', () => {
  const d = zLekcjami(), s = stanZ();
  assert.deepEqual(tydzienNauki(d), { pon: 'Chemia', wt: 'Muzyka', sr: 'Historia', czw: 'Chemia', pt: 'Historia' });
  const co = (k) => zadaniaDnia(d, s, k).plan.os.find((b) => b.obszar === 'szkola' && b.typ === 'elastyczne').co;
  assert.equal(co('2030-01-14'), 'Nauka szkolna: chemia. Lekcja jutro o 10:00');
  assert.equal(co('2030-01-15'), 'Nauka szkolna: muzyka. Lekcja jutro o 10:00. Weź nuty');
  assert.equal(co('2030-01-18'), 'Nauka szkolna: historia. Lekcja w poniedziałek o 11:00');
  zapiszSprawdzian(s, { rodzaj: 'kartkowka', przedmiot: 'Plastyka', data: '2030-01-16' });
  assert.equal(co('2030-01-15'), 'Nauka szkolna: plastyka. Kartkówka w środę');
});

test('lekcje dnia, najbliższe terminy i pozostałe przedmioty', () => {
  const d = zLekcjami();
  assert.deepEqual(lekcjeDnia(d, '2030-01-14').map((x) => [x.przedmiot, x.odMin]), [['Plastyka', 600], ['Historia', 660]]);
  assert.deepEqual([lekcjeDnia(d, '2030-01-19'), lekcjeDnia(d, '2030-02-04'), lekcjeDnia(dane, '2030-01-14')], [[], [], []]);
  assert.deepEqual(nastepneLekcje(d, '2030-01-14', 'Historia', 3).map((x) => x.klucz), ['2030-01-17', '2030-01-21', '2030-01-24']);
  // Przerwa trwa od 1 do 14 lutego, więc następna lekcja jest dopiero po niej
  assert.deepEqual(nastepneLekcje(d, '2030-01-31', 'Chemia'), [{ klucz: '2030-02-15', od: '12:00' }]);
  assert.deepEqual([nastepnyDzienLekcji(d, '2030-01-18'), nastepnyDzienLekcji(dane, '2030-01-18')], ['2030-01-21', null]);
  assert.deepEqual([innePrzedmioty(d), innePrzedmioty(dane)], [['Plastyka'], []]);
});

test('karta szkoły: teraz, następna, a po lekcjach następny dzień', () => {
  const d = zLekcjami(), s = stanZ();
  const karta = (dz, g, m = 0, klucz = null) => { const t = new Date(2030, 0, dz, g, m); return modelDzis({ dane: d, stan: s, teraz: t, klucz: klucz || `2030-01-${dz}` }).lekcje; };
  const rano = karta(14, 9), wTrakcie = karta(14, 10, 30), po = karta(14, 14), piatek = karta(18, 15);
  assert.deepEqual([rano.kiedy, rano.teraz, rano.nastepna.przedmiot], ['Dziś', null, 'Plastyka']);
  assert.deepEqual([wTrakcie.teraz.przedmiot, wTrakcie.nastepna.przedmiot, wTrakcie.lista.map((x) => x.kiedy)], ['Plastyka', 'Historia', ['teraz', 'bedzie']]);
  assert.deepEqual([po.kiedy, po.od, piatek.kiedy], ['Jutro', '10:00', 'W poniedziałek']);
  assert.equal(karta(14, 9, 0, '2030-01-19'), null);
});
