import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { dodajDni } from '../js/silnik/daty.js';
import { przelacz, pustyStan, zapiszWpis } from '../js/silnik/stan.js';
import { domknijMinione, zamknijDzien } from '../js/silnik/postep.js';
import { LISTY, ZBIORY, doWyslania, odcisk, pierwszyRaz, przyjmij, rozloz, usunPowtorki, wyslano, zanotuj } from '../js/silnik/scalanie.js';
import { zapiszSprawdzian } from '../js/silnik/nauka.js';

const dane = przyklad(), PON = '2030-01-07';

// Baza w pamięci robi to samo co baza.sql: starszy wpis nie nadpisuje nowszego, a każda zmiana dostaje kolejny numer.
export function baza() {
  const w = new Map();
  let nr = 0;
  return {
    w,
    wyslij: (wiersze) => { for (const x of wiersze) if (!w.has(x.sciezka) || x.czas > w.get(x.sciezka).czas) w.set(x.sciezka, structuredClone({ ...x, nr: ++nr })); },
    pobierz: (od) => structuredClone([...w.values()].filter((x) => x.nr > od).sort((a, b) => a.nr - b.nr)),
  };
}
let czas = 1000;
function urzadzenie(b, stan = pustyStan(PON)) {
  const u = { stan, z: null };
  u.polacz = () => { u.z = pierwszyRaz('ja', u.stan); u.sync(); };
  u.zrob = (f, teraz = ++czas) => { const przed = rozloz(u.stan); f(u.stan); if (u.z) zanotuj(u.z, przed, rozloz(u.stan), teraz); };
  u.sync = () => {
    const nowe = b.pobierz(u.z.kursor), pierwszy = !u.z.kursor;
    const zmiana = nowe.length ? przyjmij(u.stan, u.z, nowe) : false;
    if (nowe.length) u.z.kursor = nowe.at(-1).nr;
    if (pierwszy) u.zrob((s) => usunPowtorki(s));
    const wiersze = doWyslania(u.stan, u.z);
    b.wyslij(wiersze);
    wyslano(u.z, wiersze);
    return zmiana;
  };
  return u;
}
const para = (s1, s2) => { const b = baza(), t = urzadzenie(b, s1), l = urzadzenie(b, s2); t.polacz(); l.polacz(); t.sync(); return [t, l, b]; };
const bezStarych = (s) => Object.fromEntries([...rozloz(s)].sort());
const zgodne = (t, l) => { t.sync(); l.sync(); t.sync(); l.sync(); assert.deepEqual(bezStarych(t.stan), bezStarych(l.stan)); };

test('każda lista w stanie ma opisany sposób łączenia', () => {
  const listy = [];
  const idz = (v, s) => { if (Array.isArray(v)) listy.push(s); else if (v && typeof v === 'object') for (const k in v) idz(v[k], s ? `${s}/${k}` : k); };
  idz(pustyStan(PON), '');
  assert.deepEqual(listy.sort(), [...Object.keys(LISTY), ...ZBIORY].sort());
});

test('wpis z telefonu widać na laptopie', () => {
  const [t, l] = para();
  t.zrob((s) => { przelacz(s, PON, 'rano'); zapiszWpis(s, PON, 'waga', '62,4'); });
  t.sync();
  assert.equal(l.sync(), true);
  assert.equal(l.stan.dni[PON].zrobione.rano, true);
  assert.equal(l.stan.dni[PON].wpisy.waga, 62.4);
  assert.equal(l.sync(), false);
  assert.equal(t.sync(), false);
});

test('zmiany różnych pól tego samego dnia bez sieci zostają obie', () => {
  const [t, l] = para();
  t.zrob((s) => { przelacz(s, PON, 'rano'); zapiszWpis(s, PON, 'sen', '7'); });
  l.zrob((s) => { przelacz(s, PON, 'jedzenie'); zapiszWpis(s, PON, 'energia', '4'); });
  zgodne(t, l);
  assert.deepEqual(t.stan.dni[PON].zrobione, { rano: true, jedzenie: true });
  assert.deepEqual([t.stan.dni[PON].wpisy.sen, t.stan.dni[PON].wpisy.energia], [7, 4]);
});

test('w tym samym polu wygrywa nowszy wpis, bez względu na kolejność wysłania', () => {
  for (const pierwszy of ['t', 'l']) {
    const [t, l] = para();
    t.zrob((s) => zapiszWpis(s, PON, 'waga', '70'));
    l.zrob((s) => zapiszWpis(s, PON, 'waga', '71'));
    (pierwszy === 't' ? t : l).sync();
    zgodne(t, l);
    assert.equal(t.stan.dni[PON].wpisy.waga, 71, pierwszy);
  }
});

test('spóźniony zegar urządzenia nie gubi nowej zmiany', () => {
  const [t, l] = para();
  t.zrob((s) => zapiszWpis(s, PON, 'waga', '70'), 9_000_000);
  t.sync(); l.sync();
  l.zrob((s) => zapiszWpis(s, PON, 'waga', '71'), 5);
  zgodne(t, l);
  assert.equal(t.stan.dni[PON].wpisy.waga, 71);
});

test('listy: dodanie z obu stron, poprawka i usunięcie', () => {
  const [t, l] = para();
  t.zrob((s) => { s.sloik.push({ id: 's1a', data: PON, tekst: 'Telefon' }); s.potkniecia.push('2030-01-08T10:00'); });
  l.zrob((s) => { s.sloik.push({ id: 's1b', data: PON, tekst: 'Laptop' }); s.pieniadze.wpisy.push({ id: 'k1', data: PON, typ: 'wydatek', kategoria: 'Inne', co: '', kwota: 5 }); });
  zgodne(t, l);
  assert.deepEqual(t.stan.sloik.map((x) => x.tekst), ['Telefon', 'Laptop']);
  t.zrob((s) => { s.sloik = s.sloik.filter((x) => x.id !== 's1b'); s.potkniecia = []; s.pieniadze.wpisy[0] = { ...s.pieniadze.wpisy[0], kwota: 7 }; });
  zgodne(t, l);
  assert.deepEqual([l.stan.sloik.length, l.stan.potkniecia.length, l.stan.pieniadze.wpisy[0].kwota], [1, 0, 7]);
});

test('nazwy z ukośnikiem i procentem, puste zamiany i budżety', () => {
  const [t, l] = para();
  t.zrob((s) => {
    s.sprawy.zrobione['Oddać 50% / resztę'] = PON;
    s.dni[PON] = { zrobione: {}, zamiany: { obiad: null }, sesje: { a: { 'Skok 1/2': { kg: 5, serie: [3, null] } } } };
    s.pieniadze.budzety = { 'Inne / drobne': 50 };
  });
  zgodne(t, l);
  assert.equal(l.stan.sprawy.zrobione['Oddać 50% / resztę'], PON);
  assert.equal(l.stan.dni[PON].zamiany.obiad, null);
  assert.deepEqual(l.stan.dni[PON].sesje.a['Skok 1/2'].serie, [3, null]);
  t.zrob((s) => { delete s.dni[PON].zamiany; delete s.dni[PON].sesje; s.pieniadze.budzety = null; });
  zgodne(t, l);
  assert.deepEqual(l.stan.dni[PON], { zrobione: {} });
  assert.ok(!Object.keys(l.stan.pieniadze.budzety || {}).length);
});

test('pierwsze połączenie łączy to, co było na obu urządzeniach', () => {
  const a = pustyStan('2030-01-05'), b = pustyStan(PON);
  a.dni[PON] = { zrobione: { rano: true, sen: false }, wpisy: { waga: 70 } };
  b.dni[PON] = { zrobione: { rano: false, sen: true }, wpisy: { waga: null, sen: 8 } };
  b.dni[dodajDni(PON, 1)] = { zrobione: { oczy: true } };
  b.ustawienia.pominPierwszeDni = true;
  a.ustawienia.motyw = 'ciemny';
  zapiszSprawdzian(a, { id: 's1', data: '2030-01-20', rodzaj: 'sprawdzian', przedmiot: 'Chemia' });
  zapiszSprawdzian(b, { id: 's1', data: '2030-01-22', rodzaj: 'kartkowka', przedmiot: 'Biologia' });
  const [t, l] = para(a, b);
  zgodne(t, l);
  for (const { stan } of [t, l]) {
    assert.deepEqual(stan.dni[PON].zrobione, { rano: true, sen: true });
    assert.deepEqual([stan.dni[PON].wpisy.waga, stan.dni[PON].wpisy.sen, stan.start, stan.ustawienia.pominPierwszeDni], [70, 8, '2030-01-05', true]);
    assert.ok(stan.dni[dodajDni(PON, 1)].zrobione.oczy);
    assert.deepEqual(stan.sprawdziany.map((x) => x.przedmiot).sort(), ['Biologia', 'Chemia']);
  }
  assert.deepEqual([t.stan.ustawienia.motyw, l.stan.ustawienia.motyw], ['ciemny', 'systemowy']);
});

test('ten sam wydatek z planu i ze starej wersji liczy się raz', () => {
  const a = pustyStan(PON), b = pustyStan(PON);
  a.pieniadze.wpisy = [{ id: '1700000000000', data: '2030-01-06', typ: 'wydatek', kategoria: 'Inne', co: '', kwota: 12 }];
  b.pieniadze.wpisy = [{ id: 'dane-2030-01-06-0', data: '2030-01-06', typ: 'wydatek', kategoria: 'Inne', co: '', kwota: 12 }];
  for (const [x, y] of [[a, b], [b, a]]) {
    const [t, l] = para(structuredClone(x), structuredClone(y));
    zgodne(t, l);
    assert.deepEqual(t.stan.pieniadze.wpisy.map((w) => w.id), ['1700000000000']);
  }
});

test('wynik dnia liczy się od nowa, gdy drugie urządzenie dołożyło swoje', () => {
  const s = () => { const x = pustyStan(PON); x.ustawienia.pominPierwszeDni = true; return x; };
  const [t, l] = para(s(), s()), rano = new Date(2030, 0, 8, 13);
  t.zrob((x) => { for (const id of ['rano', 'zeby', 'sen']) przelacz(x, PON, id); });
  // Laptop bez sieci zamyka ten sam dzień, znając tylko jedną rzecz.
  l.zrob((x) => { przelacz(x, PON, 'oczy'); domknijMinione(dane, x, rano); });
  const samLaptop = l.stan.dni[PON].wynik.procent;
  t.sync(); l.sync();
  assert.equal(l.stan.dni[PON].wynik, undefined);
  l.zrob((x) => domknijMinione(dane, x, rano));
  t.sync(); t.zrob((x) => domknijMinione(dane, x, rano));
  zgodne(t, l);
  assert.ok(t.stan.dni[PON].wynik.procent > samLaptop);
  assert.equal(Object.values(t.stan.dni[PON].zrobione).filter(Boolean).length, 4);
});

test('zamknięty dzień przechodzi z tym samym wynikiem, a metry nie maleją', () => {
  const [t, l] = para();
  t.zrob((x) => zamknijDzien(dane, x, PON, ['wieczor', 'sen']));
  zgodne(t, l);
  assert.deepEqual(l.stan.dni[PON].wynik, t.stan.dni[PON].wynik);
  const bylo = t.stan.dni[PON].metry;
  assert.ok(bylo > 0);
  l.zrob((x) => { x.dni[PON].metry = 1; });
  zgodne(t, l);
  assert.deepEqual([t.stan.dni[PON].metry, l.stan.dni[PON].metry], [bylo, bylo]);
  assert.equal(odcisk({ zrobione: { a: true, b: false } }), odcisk({ zrobione: { a: true } }));
});

test('zmiana w trakcie wysyłania nie ginie', () => {
  const [t] = para();
  t.zrob((s) => zapiszWpis(s, PON, 'waga', '70'));
  const wiersze = doWyslania(t.stan, t.z);
  t.zrob((s) => zapiszWpis(s, PON, 'waga', '72'));
  wyslano(t.z, wiersze);
  assert.deepEqual(doWyslania(t.stan, t.z).map((w) => w.wartosc), [72]);
});

test('losowe zmiany bez sieci: na końcu oba urządzenia mają to samo', () => {
  let ziarno = 11;
  const los = (n) => { ziarno = (ziarno * 16807) % 2147483647; return ziarno % n; };
  for (let proba = 0; proba < 60; proba++) {
    const s = () => { const x = pustyStan(PON); x.ustawienia.pominPierwszeDni = proba % 2 === 0; for (let i = los(6); i > 0; i--) przelacz(x, dodajDni(PON, los(3)), ['rano', 'sen', 'oczy'][los(3)]); return x; };
    const [t, l] = para(s(), s());
    for (let i = 0; i < 25; i++) {
      const u = los(2) ? t : l, k = dodajDni(PON, los(3));
      u.zrob([
        (x) => przelacz(x, k, ['rano', 'wieczor', 'sen', 'jedzenie'][los(4)]), (x) => zapiszWpis(x, k, 'waga', los(4) ? String(60 + los(9)) : ''),
        (x) => x.sloik.push({ id: `s${proba}-${i}`, data: k, tekst: 'x' }), (x) => { x.sloik.splice(los(3), 1); },
        (x) => { domknijMinione(dane, x, new Date(2030, 0, 9 + los(3), 14)); }, (x) => { const d = (x.dni[k] ||= { zrobione: {} }); if (d.treningKlub) delete d.treningKlub; else d.treningKlub = true; delete d.wynik; },
        (x) => { x.sciezki.a = { ...x.sciezki.a, [`e${los(3)}`]: k }; },
      ][los(7)]);
      if (!los(4)) u.sync();
    }
    const koniec = new Date(2030, 0, 20, 14);
    for (let i = 0; i < 3; i++) for (const u of [t, l]) { u.sync(); u.zrob((x) => domknijMinione(dane, x, koniec)); u.sync(); }
    zgodne(t, l);
  }
});
