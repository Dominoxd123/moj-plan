// Łączenie wpisów z dwóch urządzeń. Stan dzieli się na pojedyncze pola, a każde pole ma własny czas zmiany.
// Wygrywa nowszy wpis w tym polu, więc zmiana jednej rzeczy nigdy nie cofa reszty dnia.
import { pustyStan } from './stan.js';
import { tenSam } from './migracja.js';

// Tego nie wysyłamy: wygląd jest osobny dla urządzenia, a zapis pierwszej wersji zostaje tam, gdzie był.
const POMIJANE = new Set(['wersja', 'stare', 'ustawienia/motyw']);
// Listy rozpoznajemy po identyfikatorze, a zbiory po samej wartości.
export const LISTY = { sloik: 'id', sprawdziany: 'id', rekordy: 'id', skora: 'data', 'pieniadze/wpisy': 'id', 'sprawy/wlasne': 'id' };
export const ZBIORY = new Set(['sloikPominiete', 'potkniecia', 'pieniadze/zDanych']);
// Te pola mają sens tylko w całości.
const CALE = /^dni\/[^/]+\/(?:wynik|trening|opoznienia|sesje\/[^/]+\/[^/]+)$/;
const PUSTE_TO_BRAK = new Set(['pieniadze/start', 'pieniadze/budzety']);
const ZAKAZANE = new Set(['__proto__', 'constructor', 'prototype']);

const koduj = (s) => String(s).replace(/[%/]/g, encodeURIComponent);
const zLista = (s) => { const i = s.lastIndexOf('/'), g = s.slice(0, i); return LISTY[g] || ZBIORY.has(g) ? [g, decodeURIComponent(s.slice(i + 1))] : null; };
// Baza zmienia kolejność pól w obiekcie, więc porównujemy bez niej.
const postac = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
const takieSame = (a, b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && postac(a) === postac(b));

// Skrót tego, z czego liczy się wynik dnia. Mówi, czy zamrożony wynik pasuje do odhaczonych rzeczy.
export function odcisk(d) {
  const t = JSON.stringify([Object.keys(d.zrobione || {}).filter((x) => d.zrobione[x]).sort(), d.treningKlub ?? null, d.trening ? [d.trening.od, d.trening.do] : null, !!d.tylkoMinimum, (d.opoznienia || []).map((o) => [o.teraz, o.ile])]);
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function rozloz(stan) {
  const pola = new Map();
  const idz = (v, s) => {
    if (v === undefined || POMIJANE.has(s) || (v === null && PUSTE_TO_BRAK.has(s))) return;
    if (LISTY[s]) { for (const x of v || []) pola.set(`${s}/${koduj(x[LISTY[s]])}`, x); return; }
    if (ZBIORY.has(s)) { for (const x of v || []) pola.set(`${s}/${koduj(x)}`, true); return; }
    if (v && typeof v === 'object' && !Array.isArray(v) && !CALE.test(s)) { for (const k of Object.keys(v)) idz(v[k], s ? `${s}/${koduj(k)}` : koduj(k)); return; }
    pola.set(s, v);
  };
  idz(stan, '');
  for (const k of Object.keys(stan.dni)) if (stan.dni[k].wynik) pola.set(`dni/${k}/wynik`, { ...stan.dni[k].wynik, odcisk: odcisk(stan.dni[k]) });
  return pola;
}

// Wpisuje jedno pole do stanu. undefined znaczy, że pola ma nie być.
function ustaw(stan, sciezka, wartosc) {
  const gdzie = (droga) => droga.reduce((x, k) => x?.[k], stan);
  const naLiscie = zLista(sciezka);
  if (naLiscie) {
    const [lista, id] = naLiscie, droga = lista.split('/'), nazwa = droga.pop(), dom = gdzie(droga), klucz = LISTY[lista];
    const jest = dom[nazwa] || [], bez = jest.filter((x) => String(klucz ? x[klucz] : x) !== id);
    if (wartosc === undefined) { dom[nazwa] = bez; return; }
    const i = jest.findIndex((x) => String(klucz ? x[klucz] : x) === id), nowy = klucz ? wartosc : id;
    dom[nazwa] = i < 0 ? [...jest, nowy] : jest.map((x, n) => (n === i ? nowy : x));
    return;
  }
  const droga = sciezka.split('/').map(decodeURIComponent), ostatni = droga.pop();
  if (wartosc === undefined) {
    const dom = gdzie(droga);
    if (!dom || typeof dom !== 'object') return;
    delete dom[ostatni];
    // Puste szufladki dnia znikają, tak jak po cofnięciu na tym samym urządzeniu.
    for (let i = droga.length; i > 2 && droga[0] === 'dni' && droga[i - 1] !== 'zrobione' && !Object.keys(gdzie(droga.slice(0, i))).length; i--) delete gdzie(droga.slice(0, i - 1))[droga[i - 1]];
    return;
  }
  let dom = stan;
  droga.forEach((k, i) => {
    if (!dom[k] || typeof dom[k] !== 'object') dom[k] = i === 1 && droga[0] === 'dni' ? { zrobione: {} } : {};
    dom = dom[k];
  });
  dom[ostatni] = wartosc;
}

/* Zegary: kiedy które pole się zmieniło i co czeka na wysłanie */
export const noweZegary = (uzytkownik) => ({ uzytkownik, kursor: 0, najwyzszy: 0, czasy: {}, czeka: {} });
const oznacz = (z, s, czas) => { z.czasy[s] = czas; z.czeka[s] = 1; z.najwyzszy = Math.max(z.najwyzszy, czas); };

// Wpisy sprzed połączenia nie mają znanego czasu. Wysyłamy je wszystkie, oprócz ustawień, których nikt nie ruszał.
export function pierwszyRaz(uzytkownik, stan) {
  const z = noweZegary(uzytkownik), domyslne = rozloz(pustyStan(stan.start));
  for (const [s, v] of rozloz(stan)) if (s === 'start' || !takieSame(v, domyslne.get(s))) z.czeka[s] = 1;
  return z;
}

// Porównuje zapis sprzed zmiany i po niej. Czas idzie zawsze do przodu, nawet gdy zegar urządzenia się spóźnia.
export function zanotuj(z, przed, po, teraz) {
  const czas = Math.max(teraz, z.najwyzszy + 1);
  let ile = 0;
  for (const [s, v] of po) if (!przed.has(s) || !takieSame(przed.get(s), v)) { oznacz(z, s, czas); ile++; }
  for (const s of przed.keys()) if (!po.has(s)) { oznacz(z, s, czas); ile++; }
  return ile;
}

export function doWyslania(stan, z) {
  const pola = rozloz(stan);
  return Object.keys(z.czeka).map((s) => ({ sciezka: s, wartosc: pola.has(s) ? pola.get(s) : null, usuniete: !pola.has(s), czas: z.czasy[s] || 0 }));
}
export function wyslano(z, wiersze) {
  for (const w of wiersze) if ((z.czasy[w.sciezka] || 0) === w.czas) delete z.czeka[w.sciezka];
}

const porownaj = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const KOLEJNOSC = { skora: (a, b) => porownaj(a.data, b.data), 'pieniadze/wpisy': (a, b) => porownaj(a.data, b.data) || porownaj(a.id, b.id) };

// Dokłada wiersze z bazy. Zwraca, czy na ekranie jest coś nowego.
export function przyjmij(stan, z, wiersze) {
  const pola = rozloz(stan), dni = new Map(), listy = new Set(), znane = pustyStan(stan.start);
  let zmienione = false;
  for (const w of wiersze) {
    const s = w.sciezka, moje = pola.get(s), nowe = w.usuniete ? undefined : w.wartosc, moj = z.czasy[s] || 0;
    // Pól z nowszej wersji aplikacji jeszcze nie znamy. Pobiorą się po aktualizacji.
    if (s.split('/').some((k) => ZAKAZANE.has(decodeURIComponent(k))) || POMIJANE.has(s) || !Object.hasOwn(znane, s.split('/')[0])) continue;
    z.najwyzszy = Math.max(z.najwyzszy, w.czas);
    const dzien = /^dni\/([^/]+)\//.exec(s)?.[1];
    if (dzien && s.endsWith('/wynik')) { dni.set(dzien, w); continue; }
    if (w.czas < moj) continue;
    // Początek jest najwcześniejszy, a zdobytych metrów się nie traci.
    const zostaje = (s === 'start' && moje < nowe) || (dzien && s.endsWith('/metry') && moje > (nowe ?? 0))
      // Gdy nie wiadomo, co było później, odhaczone wygrywa z nieodhaczonym, a wpisane z pustym.
      || (w.czas === 0 && moj === 0 && moje && !nowe);
    if (zostaje) { oznacz(z, s, w.czas + 1); continue; }
    // Dwa różne sprawdziany pod tym samym numerem z czasów przed połączeniem: zostają oba.
    if (w.czas === 0 && moj === 0 && s.startsWith('sprawdziany/') && moje && nowe && (moje.data !== nowe.data || moje.przedmiot !== nowe.przedmiot)) {
      const kopia = { ...moje, id: `${moje.id}-${moje.data}` };
      ustaw(stan, `sprawdziany/${koduj(kopia.id)}`, kopia);
      z.czeka[`sprawdziany/${koduj(kopia.id)}`] = 1;
    }
    if (w.czas) z.czasy[s] = w.czas;
    delete z.czeka[s];
    if (moje === undefined ? nowe === undefined : nowe !== undefined && takieSame(moje, nowe)) continue;
    ustaw(stan, s, nowe);
    zmienione = true;
    if (dzien && !dni.has(dzien)) dni.set(dzien, null);
    if (zLista(s)) listy.add(zLista(s)[0]);
  }
  // Wynik dnia zostaje tylko wtedy, gdy pasuje do połączonych wpisów. Inaczej policzy się od nowa.
  for (const [k, w] of dni) {
    const d = stan.dni[k], s = `dni/${k}/wynik`, moj = pola.get(s), zdalny = w && !w.usuniete ? w.wartosc : null;
    if (!d) continue;
    const o = odcisk(d), wybrany = [zdalny, moj].find((x) => x?.odcisk === o);
    if (!wybrany) { if (d.wynik) { delete d.wynik; zmienione = true; } continue; }
    const { odcisk: _, ...wynik } = wybrany;
    if (!takieSame(d.wynik, wynik)) { d.wynik = wynik; zmienione = true; }
    if (wybrany === zdalny && w.czas >= (z.czasy[s] || 0)) { if (w.czas) z.czasy[s] = w.czas; delete z.czeka[s]; }
    else if (w && wybrany === moj) oznacz(z, s, Math.max(w.czas, z.czasy[s] || 0) + 1);
  }
  for (const l of listy) {
    if (ZBIORY.has(l)) continue;
    const droga = l.split('/'), nazwa = droga.pop(), dom = droga.reduce((x, k) => x[k], stan);
    dom[nazwa] = [...dom[nazwa]].sort(KOLEJNOSC[l] || ((a, b) => porownaj(a.id, b.id)));
  }
  return zmienione;
}

// Ten sam wydatek mógł przyjść raz z pliku z planem, a raz ze starej wersji na drugim urządzeniu.
export function usunPowtorki(stan) {
  const p = stan.pieniadze, stareWpisy = p.wpisy.filter((w) => w.typ === 'wydatek' && !/^(dane-|k)/.test(w.id)), bez = new Set();
  for (const w of p.wpisy.filter((x) => x.id.startsWith('dane-'))) {
    const i = stareWpisy.findIndex((x) => tenSam(x, w));
    if (i >= 0) { stareWpisy.splice(i, 1); bez.add(w.id); }
  }
  if (bez.size) p.wpisy = p.wpisy.filter((w) => !bez.has(w.id));
  return bez.size;
}
