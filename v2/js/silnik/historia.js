// Historia dni: z czego rysują się wykresy, kalendarz, wnioski i raport tygodnia.
import { dodajDni, ileDni, poniedzialek, tydzien, zKlucza } from './daty.js';
import { dzienZeStanu } from './stan.js';
import { idZBloku, wynikDnia } from './zadania.js';

// Cele liczone w godzinach i bloki, które się do nich wliczają.
const GODZINY = { trading: ['trading', 'b-trad', 'tradingH'], robot: ['robot', 'b-robot', 'robotH'] };
const LICZBOWE = ['waga', 'sen', 'energia', 'nastroj'];

export const srednia = (lista) => (lista.length ? lista.reduce((s, n) => s + n, 0) / lista.length : null);

// Dzień z wpisem to taki, w którym jest cokolwiek zaznaczone, wpisane albo zamknięte.
export const maWpis = (d) => !!d && (!!d.zamkniety || [d.zrobione, d.zjedzone].some((x) => Object.values(x || {}).some(Boolean)) || Object.values(d.wpisy || {}).some((v) => v != null && v !== '') || !!d.sesje);
export const dniZWpisem = (stan, dzis) => Object.keys(stan.dni).filter((k) => k <= dzis && maWpis(stan.dni[k])).sort();

// Godziny bierzemy z odhaczonych bloków, a wpisane ręcznie mają pierwszeństwo.
function godziny(dzien, w, id) {
  const [zadanie, blok, pole] = GODZINY[id];
  if (dzien.wpisy?.[pole] != null) return dzien.wpisy[pole];
  const zrobione = dzien.zrobione || {};
  const min = (zrobione[zadanie] ? w.plan.os.filter((b) => idZBloku(b) === zadanie).reduce((s, b) => s + b.do - b.od, 0) : 0)
    + (zrobione[blok] ? w.zadania.find((z) => z.id === blok)?.min || 0 : 0);
  return min / 60;
}

export function jedenDzien(dane, stan, k, dzis) {
  const dzien = dzienZeStanu(stan, k);
  if (k > dzis || !maWpis(dzien)) return { klucz: k, jest: false, przyszly: k > dzis };
  const w = wynikDnia(dane, stan, k), wpisy = dzien.wpisy || {};
  return {
    klucz: k, jest: true, przyszly: false,
    // Dzisiejszy dzień jeszcze trwa, więc nie psuje średnich.
    trwa: k === dzis && !dzien.zamkniety,
    procent: w.procent, metry: w.metry, zaliczony: w.zaliczony, rodzaj: w.plan.rodzaj, zadania: w.zadania, zrobione: dzien.zrobione || {},
    opozniony: !!dzien.opoznienia?.length, dziennik: wpisy.dziennik || '',
    ...Object.fromEntries(LICZBOWE.map((p) => [p, wpisy[p] ?? null])),
    ...Object.fromEntries(Object.keys(GODZINY).map((id) => [id, godziny(dzien, w, id)])),
  };
}

// Liczy każdy dzień raz, bo ten sam dzień trafia na kilka wykresów naraz.
export function historia(dane, stan, dzis) {
  const pamiec = new Map();
  const dzien = (k) => {
    if (!pamiec.has(k)) pamiec.set(k, jedenDzien(dane, stan, k, dzis));
    return pamiec.get(k);
  };
  const zakres = (od, doo) => Array.from({ length: Math.max(0, ileDni(od, doo) + 1) }, (_, i) => dzien(dodajDni(od, i)));
  const klucze = dniZWpisem(stan, dzis);
  return { dzis, klucze, pierwszy: klucze[0] || null, dzien, zakres };
}

export const pelne = (dni) => dni.filter((d) => d.jest && !d.trwa);
export const sredniaZ = (dni, pole) => srednia(dni.map((d) => d[pole]).filter((v) => v != null));

// Okno wykresu kończy się dziś. Gdy danych jest mniej, zaczyna się od pierwszego wpisu i zostawia miejsce na następne dni.
export function okno(h, ile) {
  const od = dodajDni(h.dzis, 1 - ile);
  if (!h.pierwszy || h.pierwszy <= od) return { od, do: h.dzis };
  const najmniej = dodajDni(h.pierwszy, 6);
  return { od: h.pierwszy, do: najmniej > h.dzis ? najmniej : h.dzis };
}

// Średnia tygodniowa wagi: jeden punkt na tydzień, w środku dni z pomiarem.
export function tygodnieWagi(dni) {
  const grupy = new Map();
  for (const d of dni) if (d.waga != null) grupy.set(poniedzialek(d.klucz), [...(grupy.get(poniedzialek(d.klucz)) || []), d]);
  return [...grupy].map(([pon, lista]) => ({ pon, ile: lista.length, srednia: srednia(lista.map((d) => d.waga)), srodek: srednia(lista.map((d) => ileDni(dni[0].klucz, d.klucz))) }));
}

const celeGodzin = (dane) => (dane.cele || []).filter((c) => c.tygodniowoH && GODZINY[c.id]);
export function godzinyTygodni(dane, h, ileTygodni) {
  const ten = poniedzialek(h.dzis), pierwszy = h.pierwszy ? poniedzialek(h.pierwszy) : ten;
  const start = dodajDni(ten, -7 * (ileTygodni - 1)), od = pierwszy > start ? pierwszy : start;
  const tygodnie = Array.from({ length: Math.round(ileDni(od, ten) / 7) + 1 }, (_, i) => dodajDni(od, 7 * i));
  return celeGodzin(dane).map((c) => ({
    id: c.id, nazwa: c.nazwa, cel: c.tygodniowoH,
    tygodnie: tygodnie.map((pon) => ({ pon, ten: pon === ten, ile: h.zakres(pon, dodajDni(pon, 6)).reduce((s, d) => s + (d[c.id] || 0), 0) })),
  }));
}

// Rok liczy się od miesiąca pierwszego wpisu, więc od początku widać, ile jest przed nim.
export function rokDni(h, strona = 0) {
  const p = zKlucza(h.pierwszy || h.dzis), d = zKlucza(h.dzis);
  const ostatnia = Math.floor(((d.getFullYear() - p.getFullYear()) * 12 + d.getMonth() - p.getMonth()) / 12), nr = Math.max(0, Math.min(ostatnia, ostatnia - strona));
  const miesiace = Array.from({ length: 12 }, (_, i) => {
    const m = new Date(p.getFullYear(), p.getMonth() + 12 * nr + i, 1), ile = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const k = (n) => `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
    return { rok: m.getFullYear(), miesiac: m.getMonth(), dni: Array.from({ length: ile }, (_, n) => h.dzien(k(n + 1))) };
  });
  return { miesiace, strona: ostatnia - nr, starsze: nr > 0, nowsze: nr < ostatnia };
}
export const tydzienDni = (h, pon) => tydzien(pon).map(h.dzien);
