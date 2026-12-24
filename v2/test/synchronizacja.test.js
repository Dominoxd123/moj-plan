import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { ADRES, KLUCZ, udawanaChmura } from './udawana-chmura.js';
import { opisPolaczenia, rozpoznaj, sprawdzAdres, sprawdzKlucz } from '../js/silnik/polaczenie.js';
import { KLUCZ_KONTA, KLUCZ_ZEGAROW, nowaSynchronizacja } from '../js/synchronizacja.js';
import { opisBledu } from '../js/chmura.js';
import { KLUCZ_STANU, wczytaj } from '../js/magazyn.js';
import { eksportuj } from '../js/silnik/import.js';
import { rozloz } from '../js/silnik/scalanie.js';
import { przelacz, zapiszWpis } from '../js/silnik/stan.js';
import { dodajDni } from '../js/silnik/daty.js';

const PON = '2030-01-07', LOGIN = { adres: ADRES, klucz: KLUCZ, email: 'ja@test.test', haslo: 'dobre' };
let zegar = new Date(2030, 0, 7, 12).getTime();
const teraz = () => ++zegar;

function pamiec() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, m };
}
function urzadzenie(chmura, magazyn = pamiec()) {
  const u = { magazyn, zmian: 0, ...wczytaj(magazyn, new Date(2030, 0, 7)) };
  u.s = nowaSynchronizacja({ magazyn, kluczStanu: KLUCZ_STANU, podajStan: () => u.stan, poZmianie: (s) => { u.stan = s; u.zmian++; }, teraz, siec: chmura.fetch, blokada: null });
  u.zrob = (f) => { f(u.stan); return u.s.zapisz(u.stan); };
  return u;
}
const para = async (chmura) => { const t = urzadzenie(chmura), l = urzadzenie(chmura); for (const u of [t, l]) assert.equal(await u.s.polacz(LOGIN), null); return [t, l]; };

test('wpis z telefonu trafia na laptop i z powrotem', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c);
  assert.equal(t.zrob((s) => { przelacz(s, PON, 'rano'); zapiszWpis(s, PON, 'waga', '62,4'); }), true);
  await t.s.synchronizuj();
  await l.s.synchronizuj();
  assert.deepEqual([l.stan.dni[PON].zrobione.rano, l.stan.dni[PON].wpisy.waga, l.zmian], [true, 62.4, 1]);
  assert.deepEqual(JSON.parse(l.magazyn.getItem(KLUCZ_STANU)).dni, l.stan.dni);
  l.zrob((s) => { przelacz(s, PON, 'rano'); s.sloik.push({ id: 's1', data: PON, tekst: 'Udało się', fakt: null }); });
  await l.s.synchronizuj();
  await t.s.synchronizuj();
  assert.deepEqual([t.stan.dni[PON].zrobione.rano, t.stan.sloik.length], [false, 1]);
  // Ponowne pobranie tych samych wierszy niczego nie zmienia, choć baza oddaje pola w innej kolejności.
  const bylo = [t.zmian, l.zmian];
  for (const u of [t, l, t, l]) await u.s.synchronizuj();
  assert.deepEqual([t.zmian, l.zmian], bylo);
  assert.equal(t.s.status().czeka, 0);
});

test('bez sieci wszystko działa, a zmiany dosyłają się później', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c);
  c.siec = false;
  t.zrob((s) => zapiszWpis(s, PON, 'sen', '8'));
  assert.equal(await t.s.synchronizuj(), 'siec');
  assert.equal(t.s.status().czeka, 1);
  // Aplikacja zamknięta i otwarta od nowa.
  const t2 = urzadzenie(c, t.magazyn);
  assert.equal(t2.stan.dni[PON].wpisy.sen, 8);
  t2.zrob((s) => zapiszWpis(s, PON, 'energia', '4'));
  c.siec = true;
  assert.equal(await t2.s.synchronizuj(), null);
  await l.s.synchronizuj();
  assert.deepEqual([l.stan.dni[PON].wpisy.sen, l.stan.dni[PON].wpisy.energia, t2.s.status().blad], [8, 4, null]);
});

test('wypchnięcie przy zamykaniu wysyła bez pobierania', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c);
  t.zrob((s) => zapiszWpis(s, PON, 'sen', '8'));
  c.dziennik.length = 0;
  await t.s.wypchnij();
  assert.deepEqual(c.dziennik, ['POST /rest/v1/wpisy']);
  await t.s.wypchnij();
  assert.equal(c.dziennik.length, 1);
  await l.s.synchronizuj();
  assert.equal(l.stan.dni[PON].wpisy.sen, 8);
});

test('wpis dodany w trakcie wysyłania i pobierania nie ginie', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c), prawdziwe = c.fetch;
  let ile = 0;
  t.s = nowaSynchronizacja({ magazyn: t.magazyn, kluczStanu: KLUCZ_STANU, podajStan: () => t.stan, poZmianie: (s) => { t.stan = s; }, teraz, blokada: null, siec: async (...a) => {
    const odp = await prawdziwe(...a);
    if (ile++ < 3) t.zrob((s) => zapiszWpis(s, PON, 'waga', String(60 + ile)));
    return odp;
  } });
  l.zrob((s) => zapiszWpis(s, PON, 'sen', '7'));
  await l.s.synchronizuj();
  t.zrob((s) => zapiszWpis(s, PON, 'waga', '50'));
  await t.s.synchronizuj(); await t.s.synchronizuj(); await l.s.synchronizuj();
  assert.deepEqual([l.stan.dni[PON].wpisy.waga, t.stan.dni[PON].wpisy.waga, t.stan.dni[PON].wpisy.sen], [63, 63, 7]);
});

test('sesja: odświeżenie po godzinie, wygaśnięcie i ponowne logowanie bez utraty wpisów', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c);
  c.wygasTokeny();
  t.zrob((s) => zapiszWpis(s, PON, 'sen', '6'));
  assert.equal(await t.s.synchronizuj(), null);
  zegar += 3600000;
  assert.equal(await t.s.synchronizuj(), null);
  c.wygasSesje();
  t.zrob((s) => zapiszWpis(s, PON, 'sen', '9'));
  assert.equal(await t.s.synchronizuj(), 'sesja');
  assert.deepEqual([t.s.status().wygasla, t.s.status().email], [true, 'ja@test.test']);
  assert.equal(await t.s.synchronizuj(), 'sesja');
  assert.equal(t.zrob((s) => zapiszWpis(s, PON, 'energia', '3')), false);
  assert.equal(await t.s.polacz({ ...LOGIN, haslo: 'złe' }), 'haslo');
  assert.equal(t.s.status().wygasla, true);
  assert.equal(await t.s.polacz(LOGIN), null);
  assert.equal(await l.s.polacz(LOGIN), null);
  assert.deepEqual([l.stan.dni[PON].wpisy.sen, l.stan.dni[PON].wpisy.energia], [9, 3]);
});

test('błędy przy łączeniu mówią, co zrobić, i nic nie psują', async () => {
  const c = udawanaChmura({ teraz }), u = urzadzenie(c);
  u.zrob((s) => przelacz(s, PON, 'rano'));
  assert.equal(await u.s.polacz({ ...LOGIN, haslo: 'x' }), 'haslo');
  assert.equal(await u.s.polacz({ ...LOGIN, klucz: 'sb_publishable_inny' }), 'klucz');
  c.tabela = false;
  assert.equal(await u.s.polacz(LOGIN), 'tabela');
  c.status = 540;
  assert.equal(await u.s.polacz(LOGIN), 'wstrzymany');
  c.status = 503;
  assert.equal(await u.s.polacz(LOGIN), 'serwer');
  c.siec = false;
  assert.equal(await u.s.polacz(LOGIN), 'siec');
  assert.deepEqual([u.s.status(), u.magazyn.getItem(KLUCZ_KONTA), u.magazyn.getItem(KLUCZ_ZEGAROW)], [{ polaczona: false }, null, null]);
  for (const k of ['haslo', 'klucz', 'tabela', 'wstrzymany', 'serwer', 'siec', 'inny']) assert.match(opisBledu(k), /\.$/);
});

test('rozłączenie zostawia wpisy, a powrót dosyła to, co doszło', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c);
  await t.s.rozlacz();
  assert.deepEqual(t.s.status(), { polaczona: false });
  t.zrob((s) => { przelacz(s, PON, 'rano'); });
  l.zrob((s) => { przelacz(s, PON, 'sen'); });
  await l.s.synchronizuj();
  await t.s.polacz(LOGIN); await l.s.synchronizuj();
  assert.deepEqual(rozloz(t.stan), rozloz(l.stan));
  assert.deepEqual(t.stan.dni[PON].zrobione, { rano: true, sen: true });
});

test('uszkodzony zapis na jednym urządzeniu nie kasuje wpisów w bazie', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c);
  t.zrob((s) => { przelacz(s, PON, 'rano'); });
  await t.s.synchronizuj();
  for (const zapis of ['{zepsute', null]) {
    if (zapis) t.magazyn.setItem(KLUCZ_STANU, zapis); else t.magazyn.removeItem(KLUCZ_STANU);
    const t2 = urzadzenie(c, t.magazyn);
    assert.deepEqual(t2.stan.dni, {});
    t2.zrob((s) => przelacz(s, dodajDni(PON, 1), 'sen'));
    await t2.s.synchronizuj(); await l.s.synchronizuj();
    for (const u of [t2, l]) assert.deepEqual([u.stan.dni[PON].zrobione.rano, u.stan.dni[dodajDni(PON, 1)].zrobione.sen], [true, true]);
  }
});

test('drugie konto w tej samej bazie nie widzi cudzych wpisów', async () => {
  const c = udawanaChmura({ teraz, konta: { 'ja@test.test': { id: 'u1', haslo: 'dobre' }, 'ktos@test.test': { id: 'u2', haslo: 'inne' } } });
  const a = urzadzenie(c), b = urzadzenie(c);
  a.zrob((s) => przelacz(s, PON, 'rano'));
  await a.s.polacz(LOGIN);
  assert.equal(await b.s.polacz({ ...LOGIN, email: 'ktos@test.test', haslo: 'inne' }), null);
  assert.deepEqual(b.stan.dni, {});
});

test('dużo wpisów przechodzi w częściach, a dwie karty nie nadpisują się', async () => {
  const c = udawanaChmura({ teraz }), t = urzadzenie(c), l = urzadzenie(c);
  t.zrob((s) => { for (let i = 0; i < 400; i++) { const k = dodajDni('2028-12-01', i); for (const id of ['rano', 'sen', 'oczy', 'jedzenie']) przelacz(s, k, id); zapiszWpis(s, k, 'waga', '61'); } });
  await t.s.polacz(LOGIN); await l.s.polacz(LOGIN);
  assert.deepEqual([...rozloz(l.stan)].sort(), [...rozloz(t.stan)].sort());
  assert.ok(c.dziennik.filter((x) => x.startsWith('GET')).length >= 5);
  const druga = urzadzenie(c, t.magazyn);
  druga.zrob((s) => zapiszWpis(s, PON, 'sen', '7'));
  t.stan = wczytaj(t.magazyn).stan;
  t.zrob((s) => zapiszWpis(s, PON, 'energia', '5'));
  await druga.s.synchronizuj(); await l.s.synchronizuj();
  assert.deepEqual([l.stan.dni[PON].wpisy.sen, l.stan.dni[PON].wpisy.energia], [7, 5]);
  const start = performance.now();
  for (let i = 0; i < 10; i++) t.zrob((s) => zapiszWpis(s, PON, 'waga', String(50 + i)));
  assert.ok((performance.now() - start) / 10 < 60, 'zapis ma być szybki');
});

test('kopia nie zawiera połączenia, a wygląd zostaje osobny', async () => {
  const c = udawanaChmura({ teraz }), [t, l] = await para(c);
  t.zrob((s) => { s.ustawienia.motyw = 'ciemny'; s.ustawienia.pominPierwszeDni = true; });
  await t.s.synchronizuj(); await l.s.synchronizuj();
  assert.deepEqual([l.stan.ustawienia.motyw, l.stan.ustawienia.pominPierwszeDni], ['systemowy', true]);
  const kopia = eksportuj(t.stan, przyklad());
  assert.ok(!/publishable|ja@test|localhost|refresh|"t\d+"/.test(kopia));
});

test('adres i klucz: rozpoznawanie, poprawianie i odrzucanie tajnych', () => {
  const jwt = (r) => `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ role: r })).replace(/=/g, '')}.podpis`;
  for (const a of ['https://abcdefgh.supabase.co', ' abcdefgh.supabase.co/ ', 'https://abcdefgh.supabase.co/rest/v1/', 'https://supabase.com/dashboard/project/abcdefghijklmnop/settings']) assert.match(sprawdzAdres(a).adres, /^https:\/\/[a-z]+\.supabase\.co$/, a);
  for (const a of ['', 'cokolwiek', 'http://abcdefgh.supabase.co', 'https://abcdefgh.supabase.co.zly.pl', 'https://example.com', 'javascript:alert(1)']) assert.ok(sprawdzAdres(a).blad, a);
  assert.deepEqual([sprawdzKlucz(' sb_publishable_a-B_1 ').klucz, sprawdzKlucz(jwt('anon')).klucz], ['sb_publishable_a-B_1', jwt('anon')]);
  for (const k of ['sb_secret_abc', jwt('service_role')]) assert.match(sprawdzKlucz(k).blad, /tajny/);
  for (const k of ['', 'haslo123', 'a.b.c']) assert.match(sprawdzKlucz(k).blad, /nie wygląda/);
  const p = { adres: 'https://abcdefgh.supabase.co', klucz: 'sb_publishable_abc' };
  assert.deepEqual(rozpoznaj(`Cześć\n${opisPolaczenia(p)}`), p);
  // Pole jednowierszowe skleja linie.
  assert.deepEqual(rozpoznaj(opisPolaczenia(p).replace('\n', '')), p);
  assert.deepEqual(rozpoznaj('nic'), { adres: null, klucz: null });
});
