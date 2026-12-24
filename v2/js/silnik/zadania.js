import { dodajDni, ileDni } from './daty.js';
import { planDnia } from './plan.js';
import { zOpoznieniami } from './opoznienia.js';
import { zTreningiem } from './trening.js';
import { zNauka } from './nauka.js';
import { dzienZeStanu } from './stan.js';

export const OBSZARY = [
  { id: 'cialo', nazwa: 'Ciało' },
  { id: 'glowa', nazwa: 'Głowa' },
  { id: 'wyglad', nazwa: 'Wygląd' },
  { id: 'rozwoj', nazwa: 'Rozwój' },
];
// Po pierwszych dniach obszary wracają po jednym na tydzień, w tej kolejności.
const KOLEJNOSC_ODBLOKOWANIA = ['cialo', 'wyglad', 'rozwoj', 'glowa'];
const PIERWSZE = [['wieczor', 'wyglad'], ['sen', 'cialo'], ['blokNauki', 'rozwoj']];
const ZALICZONE_Z_TRZECH = 2;
const METRY_MINIMUM = 50;

const BLOK_OBSZAR = {
  'b-trad': 'rozwoj', 'b-robot': 'rozwoj', 'b-matma': 'rozwoj', 'b-ang': 'rozwoj',
  'b-mob': 'cialo', 'b-czyt': 'glowa', 'b-mowa': 'glowa', 'b-spok': 'glowa', 'b-wyg': 'wyglad',
};
// Ile bloków w przerwie wypełnia obszar.
const BLOKI_NA_CZESC = { rozwoj: 2, glowa: 1 };

const zaliczonyWstep = (dzien) => PIERWSZE.filter(([id]) => dzien?.zrobione?.[id]).length >= ZALICZONE_Z_TRZECH;

// Pierwsze 7 dni to tylko 3 rzeczy. Po 5 z 7 zaliczonych dni odblokowuje się reszta.
export function faza(stan, k) {
  const wszystkie = { pierwszeDni: false, obszary: OBSZARY.map((o) => o.id), zaliczone: null };
  if (stan.ustawienia?.pominPierwszeDni || !stan.start || k < stan.start) return wszystkie;
  const dobre = Object.keys(stan.dni).filter((x) => x >= stan.start && x <= k && zaliczonyWstep(stan.dni[x])).sort();
  // Najwcześniejszy dzień, przed którym w ostatnich siedmiu było pięć zaliczonych.
  for (let i = 4; i < dobre.length; i++) {
    if (dodajDni(dobre[i - 4], 6) < dobre[i]) continue;
    const d = [dodajDni(dobre[i], 1), dodajDni(stan.start, 7)].sort()[1];
    if (d > k) break;
    const ile = 1 + Math.floor(ileDni(d, k) / 7);
    return { pierwszeDni: false, obszary: KOLEJNOSC_ODBLOKOWANIA.slice(0, ile), zaliczone: null };
  }
  const tydzienTemu = dodajDni(k, -6);
  return { pierwszeDni: true, obszary: [], zaliczone: dobre.filter((x) => x >= tydzienTemu).length };
}

export function idZBloku(b) {
  switch (b.obszar) {
    case 'trening': return b.typ === 'stale' ? 'trening' : /w domu/i.test(b.co) ? 'treningDom' : 'mobilnosc';
    case 'trading': return 'trading';
    case 'robot': return 'robot';
    case 'nauka': return 'korepetycje';
    case 'szkola': return b.typ === 'elastyczne' ? 'nauka' : null;
    case 'glowa': return b.typ === 'elastyczne' ? 'przeglad' : 'czytanie';
    default: return null;
  }
}
const OBSZAR_ZADANIA = {
  trening: 'cialo', treningDom: 'cialo', mobilnosc: 'cialo',
  trading: 'rozwoj', robot: 'rozwoj', korepetycje: 'rozwoj', nauka: 'rozwoj',
  przeglad: 'glowa', czytanie: 'glowa',
};
const NAZWY = { mobilnosc: 'Mobilność', czytanie: 'Czytanie przed snem' };
const bezNawiasu = (t) => t.replace(/\s*\(.*?\)/g, '');
const bezDopisku = (t) => t.split('. ')[0];

function zadaniaMinimum(dane) {
  const zrobId = (t) => (/^sen/i.test(t) ? 'sen' : /^jedzenie/i.test(t) ? 'jedzenie' : /^oczy/i.test(t) ? 'oczy' : /^zęby/i.test(t) ? 'zeby' : `min-${t}`);
  return dane.minimumDnia.map((nazwa) => {
    const id = zrobId(nazwa);
    return { id, nazwa, obszar: id === 'zeby' ? 'wyglad' : 'cialo', minimum: true, od: null };
  });
}

// Lista rzeczy do zaznaczenia danego dnia, po wszystkich opóźnieniach.
export function zadaniaDnia(dane, stan, k) {
  const dzien = dzienZeStanu(stan, k);
  const plan = zTreningiem(dane, planDnia(dane, k), dzien);
  plan.os = zOpoznieniami(zNauka(dane, stan, plan.os, k), dzien.opoznienia);
  const f = faza(stan, k);
  const zrob = (z) => ({ minimum: false, blok: false, od: null, ...z, zrobione: !!dzien.zrobione?.[z.id] });
  const wynik = (lista) => ({ zadania: lista.map(zrob), plan, faza: f, tylkoMinimum: !!dzien.tylkoMinimum || plan.tylkoMinimum });

  if (f.pierwszeDni) {
    return wynik(PIERWSZE.map(([id, obszar], i) => ({ id, obszar, nazwa: dane.pierwszeDni.rzeczy[i] })));
  }
  const minimum = zadaniaMinimum(dane);
  if (dzien.tylkoMinimum || plan.tylkoMinimum) return wynik(minimum);

  const lista = [];
  const dodaj = (z) => { if (!lista.some((x) => x.id === z.id)) lista.push(z); };
  dodaj({ id: 'rano', nazwa: 'Rutyna poranna', obszar: 'wyglad' });
  for (const b of plan.os) {
    const id = idZBloku(b);
    if (id) dodaj({ id, nazwa: NAZWY[id] || bezNawiasu(id === 'nauka' ? bezDopisku(b.co) : b.co), obszar: OBSZAR_ZADANIA[id], od: b.od });
  }
  for (const s of plan.stale) {
    const id = s.obszar === 'glowa' ? 'przeglad' : /w domu/i.test(s.co) ? 'treningDom' : 'trening';
    dodaj({ id, nazwa: s.co, obszar: OBSZAR_ZADANIA[id], od: s.od });
  }
  if (plan.rodzaj === 'szkola') {
    const slowo = dane.tydzienSzkolny.dodatkiBezGodziny?.find((t) => /słowo/i.test(t));
    if (slowo) dodaj({ id: 'mowa', nazwa: slowo, obszar: 'glowa' });
  }
  dodaj({ id: 'wieczor', nazwa: 'Rutyna wieczorna', obszar: 'wyglad' });
  minimum.forEach(dodaj);
  for (const b of plan.bloki) dodaj({ id: b.id, nazwa: b.nazwa, obszar: BLOK_OBSZAR[b.id] || 'rozwoj', blok: true, min: b.min });

  const widoczne = lista.filter((z) => f.obszary.includes(z.obszar) || z.id === 'sen' || z.id === 'wieczor');
  if (!f.obszary.includes('rozwoj')) {
    widoczne.push({ id: 'blokNauki', nazwa: dane.pierwszeDni.rzeczy[2], obszar: 'rozwoj' });
  }
  return wynik(widoczne);
}

// Procent dnia, cztery obszary, metry na szlaku i to, czy dzień trzyma serię.
export function wynikDnia(dane, stan, k) {
  const d = zadaniaDnia(dane, stan, k);
  const stale = d.zadania.filter((z) => !z.blok), bloki = d.zadania.filter((z) => z.blok);
  const cel = Math.min(d.plan.cel || 0, bloki.length);
  const ile = (l) => l.filter((z) => z.zrobione).length;
  const razem = stale.length + cel;
  const zrobione = ile(stale) + Math.min(cel, ile(bloki));
  const zamrozony = dzienZeStanu(stan, k).wynik;
  const procent = zamrozony?.procent ?? (razem ? Math.round(100 * zrobione / razem) : 0);

  const czesci = {};
  for (const { id } of OBSZARY) {
    const s = stale.filter((z) => z.obszar === id), b = bloki.filter((z) => z.obszar === id);
    const celB = Math.min(BLOKI_NA_CZESC[id] || 0, b.length);
    czesci[id] = s.length + celB ? (ile(s) + Math.min(celB, ile(b))) / (s.length + celB) : null;
  }
  const min = stale.filter((z) => z.minimum);
  const minimum = zamrozony?.minimum
    ?? (d.faza.pierwszeDni ? ile(stale) >= ZALICZONE_Z_TRZECH : min.length > 0 && ile(min) === min.length);
  // Metry to procent dnia, a minimum daje co najmniej 50. Zapisanych metrów się nie traci.
  const metry = Math.max(procent, minimum ? METRY_MINIMUM : 0, dzienZeStanu(stan, k).metry || 0);
  return {
    ...d, procent, czesci, minimum, metry, razem, ileZrobione: zrobione,
    zaliczony: minimum || procent > 80,
  };
}
