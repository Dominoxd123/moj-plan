// Słoik: krótkie zdania o rzeczach, które były trudne, a i tak się udały.
import { kluczDnia, opisDaty } from './daty.js';
import { SZCZYTY, licznikDni, licznikZDanych, nazwaLicznika, rekordSerii, seria } from './postep.js';
import { wynikDnia } from './zadania.js';
import { rekordy } from './cwiczenia.js';
import { sciezki } from './cele.js';
import { pokazLiczbe } from './liczby.js';

const PROGI_LICZNIKA = [30, 14, 7, 3];
const PROGI_SERII = [100, 75, 50, 30, 20, 10, 5];

export function wrzuc(stan, tekst, data, fakt = null) {
  const t = String(tekst || '').trim();
  if (!t || (fakt && stan.sloik.some((w) => w.fakt === fakt))) return null;
  const wpis = { id: `s${Date.now().toString(36)}${stan.sloik.length}`, data, tekst: t, fakt };
  stan.sloik.push(wpis);
  return wpis;
}
export function pomin(stan, fakt) {
  if (!stan.sloikPominiete.includes(fakt)) stan.sloikPominiete.push(fakt);
}
export function wyjmij(stan, id) {
  const wpis = stan.sloik.find((w) => w.id === id);
  stan.sloik = stan.sloik.filter((w) => w.id !== id);
  // Wyjętego faktu nie proponujemy drugi raz.
  if (wpis?.fakt) pomin(stan, wpis.fakt);
}

// Propozycje z faktów. Człowiek je zatwierdza albo pomija.
export function propozycje(dane, stan, teraz) {
  const dzis = kluczDnia(teraz), lista = [];
  for (const s of SZCZYTY) {
    const z = stan.szczyty[s.id];
    if (z) lista.push({ fakt: `szczyt-${s.id}`, tekst: `Szczyt zdobyty: ${s.nazwa}, ${s.metry} m`, data: z.data });
  }
  const l = licznikZDanych(dane);
  if (l) {
    const n = licznikDni(l.koniec, stan.potkniecia, teraz).rekord, prog = PROGI_LICZNIKA.find((p) => n >= p);
    if (prog) lista.push({ fakt: `licznik-${prog}`, tekst: `${prog} ${nazwaLicznika(dane).replace(/^Dni/, 'dni')}`, data: dzis });
  }
  const s = seria(dane, stan, teraz), progS = PROGI_SERII.find((p) => s >= p);
  if (progS && s === rekordSerii(dane, stan)) lista.push({ fakt: `seria-${progS}`, tekst: `Rekord: ${progS} dni z rzędu`, data: dzis });
  const pelny = Object.keys(stan.dni).sort().find((k) => stan.dni[k].zamkniety && wynikDnia(dane, stan, k).procent === 100);
  if (pelny) lista.push({ fakt: 'pelny-dzien', tekst: `Pierwszy pełny dzień: ${opisDaty(pelny)}`, data: pelny });
  for (const r of rekordy(dane, stan)) {
    if (r.najlepszy?.data && r.poprawa) lista.push({ fakt: `rekord-${r.nazwa}-${r.najlepszy.wartosc}`, tekst: `Rekord, ${r.nazwa.replace(/\s*max$/i, '')}: ${pokazLiczbe(r.najlepszy.wartosc, r.miejsca)} ${r.jednostka}`, data: r.najlepszy.data });
  }
  for (const s of sciezki(dane, stan)) {
    for (const e of s.etapy) if (e.zrobione) lista.push({ fakt: `etap-${s.id}-${e.nazwa}`, tekst: s.id === 'ksiazki' ? `Książka przeczytana: ${e.nazwa}` : `Etap ukończony: ${e.nazwa}`, data: e.zrobione });
  }
  return lista.filter((p) => !stan.sloikPominiete.includes(p.fakt) && !stan.sloik.some((w) => w.fakt === p.fakt));
}

export function wylosuj(stan, poprzedni = null, los = Math.random) {
  const lista = stan.sloik.length > 1 ? stan.sloik.filter((w) => w.id !== poprzedni) : stan.sloik;
  return lista[Math.floor(los() * lista.length)] || null;
}

// Co robić w trudnej chwili bierzemy z danych: „Przycisk: 5 minut odliczania, woda, ruch”.
export function ratunek(dane) {
  const zasady = licznikZDanych(dane)?.zasady || [];
  const kroki = zasady.find((z) => /minut odliczania/i.test(z));
  return {
    kroki: kroki ? kroki.slice(kroki.indexOf(':') + 1).replace(/\.$/, '').split(',').map((x) => x.trim()).filter((x) => x && !/odliczania/i.test(x)) : [],
    pomoc: zasady.find((z) => /^pomoc:/i.test(z)) || null,
  };
}
