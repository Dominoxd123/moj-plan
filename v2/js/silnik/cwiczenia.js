// Treningi w domu: serie do odhaczenia, ostatni wynik obok, podpowiedź progresji i rekordy.
import { dodajDni, dzienTygodnia, ileDni } from './daty.js';
import { odmiana, parsujLiczbe } from './liczby.js';
import { dzienDoZmiany, dzienZeStanu } from './stan.js';
import { czyTreningKlub } from './plan.js';
import { zadaniaDnia } from './zadania.js';

const wDomu = (t) => /w domu/i.test(t);
const zCiezarem = (nazwa) => /hantl|wyciskani|ugina|wznos|wiosłow|przysiad|martwy/i.test(nazwa);

// „2 × 7–9”, „2 × max minus 1”, „1 × 20 s na stronę” -> liczba serii i to, ile ma być w każdej
export function zakres(tekst) {
  const m = /^(\d+)\s*[×x]\s*(.+)$/.exec(tekst), reszta = m ? m[2] : tekst;
  const max = /max/i.test(reszta), ile = max ? null : /(\d+)(?:\s*[–-]\s*(\d+))?\s*(s\b)?/.exec(reszta);
  return {
    serie: m ? +m[1] : 1, cel: reszta, max,
    od: ile ? +ile[1] : null, do: ile ? +(ile[2] || ile[1]) : null, jednostka: ile?.[3] ? 's' : 'powt.',
  };
}

// Sesja to część treningów, która ma dzień i listę ćwiczeń z seriami.
export const sesje = (dane) => Object.entries(dane.treningi)
  .filter(([, s]) => s?.dzien && Array.isArray(s.cwiczenia))
  .map(([id, s]) => ({
    ...s, id,
    cwiczenia: s.cwiczenia.map(([nazwa, tekst, uwaga]) => ({ nazwa, tekst, uwaga: uwaga || '', zakres: zakres(tekst), ciezar: zCiezarem(nazwa), opcjonalne: /opcjonaln/i.test(uwaga || '') })),
  }));

// Która sesja wypada tego dnia. Gdy trening w domu odpada z planu, nie ma żadnej.
export function sesjaDnia(dane, stan, k) {
  const { plan } = zadaniaDnia(dane, stan, k);
  // Opis dnia specjalnego może sam nazwać sesję.
  const zOpisu = plan.uwaga && sesje(dane).find((s) => plan.uwaga.includes(s.nazwa));
  if (zOpisu) return zOpisu.id;
  if (![...plan.os.filter((b) => b.typ === 'elastyczne'), ...plan.stale].some((b) => wDomu(b.co))) return null;
  const pole = k >= dane.przerwa.od && k <= dane.przerwa.do ? 'wPrzerwie' : 'dzien', dt = dzienTygodnia(k);
  return sesje(dane).find((s) => s[pole] === dt)?.id || null;
}
export function nastepnaSesja(dane, stan, od) {
  for (let i = 0; i < 21; i++) {
    const k = dodajDni(od, i), id = sesjaDnia(dane, stan, k);
    if (id) return { klucz: k, id };
  }
  return null;
}

/* Zapis: dzien.sesje[sesja][ćwiczenie] = { kg, serie: [12, true, null] }.
   Liczba to wynik, true to seria bez wpisanej liczby, null to seria niezrobiona. */
const zapisCwiczenia = (stan, k, sesja, nazwa) => dzienZeStanu(stan, k).sesje?.[sesja]?.[nazwa] || null;
const zrobioneSerie = (z) => (z?.serie || []).filter((s) => s != null);

// Ostatni wynik tego samego ćwiczenia, także z drugiej sesji.
export function ostatniWynik(stan, nazwa, k) {
  for (const d of Object.keys(stan.dni).filter((x) => x < k).sort().reverse()) {
    for (const s of Object.values(stan.dni[d].sesje || {})) {
      const serie = zrobioneSerie(s[nazwa]);
      if (serie.length) return { klucz: d, kg: s[nazwa].kg ?? null, serie, liczby: serie.filter((x) => typeof x === 'number') };
    }
  }
  return null;
}

// „Góra zakresu we wszystkich seriach: +1 kg na hantel albo +1 powtórzenie.” -> to, co pasuje do ćwiczenia
function coDolozyc(dane, ciezar) {
  const m = /wszystkich seriach:\s*(.+?)\.(\s|$)/i.exec(dane.treningi.progresja || '');
  if (!m) return dane.treningi.progresja || '';
  const opcje = m[1].split(/\s+albo\s+/), zKg = opcje.find((o) => /kg/.test(o)), bezKg = opcje.find((o) => !/kg/.test(o));
  return (ciezar ? zKg : bezKg) || m[1];
}
export function podpowiedz(dane, c, ostatni) {
  const { zakres: z } = c;
  if (!ostatni) return null;
  if (z.max || !ostatni.liczby.length) return null;
  const doGory = ostatni.liczby.filter((x) => x >= z.do).length;
  if (doGory >= z.serie) return { gotowe: true, tekst: z.jednostka === 's' ? 'Góra zakresu we wszystkich seriach.' : `Czas dołożyć: ${coDolozyc(dane, c.ciezar)}` };
  return { gotowe: false, tekst: `Dołożysz, gdy każda seria będzie po ${z.do}${z.jednostka === 's' ? ' s' : ''}` };
}

export function stanSesji(dane, stan, k, id) {
  const s = sesje(dane).find((x) => x.id === id);
  if (!s) return null;
  const cwiczenia = s.cwiczenia.map((c) => {
    const z = zapisCwiczenia(stan, k, id, c.nazwa), ostatni = ostatniWynik(stan, c.nazwa, k);
    const serie = Array.from({ length: c.zakres.serie }, (_, i) => z?.serie?.[i] ?? null);
    return { ...c, kg: z?.kg ?? ostatni?.kg ?? null, serie, zrobione: serie.filter((x) => x != null).length, ostatni, rada: podpowiedz(dane, c, ostatni) };
  });
  const wazne = cwiczenia.filter((c) => !c.opcjonalne);
  return {
    ...s, cwiczenia,
    razem: cwiczenia.reduce((n, c) => n + c.serie.length, 0), zrobione: cwiczenia.reduce((n, c) => n + c.zrobione, 0),
    komplet: wazne.length > 0 && wazne.every((c) => c.zrobione === c.serie.length),
  };
}

// Co odhaczyć na ekranie Dziś. W dniu specjalnym zamiast „treningu w domu” bywa sam „trening”.
export function idTreningu(dane, stan, k) {
  const { zadania, plan } = zadaniaDnia(dane, stan, k), ids = zadania.map((z) => z.id);
  return plan.uwaga && !ids.includes('treningDom') && ids.includes('trening') && !czyTreningKlub(dane, k, dzienZeStanu(stan, k)) ? 'trening' : 'treningDom';
}

function zmienCwiczenie(dane, stan, k, sesja, nazwa, zmiana) {
  const przed = stanSesji(dane, stan, k, sesja), c = przed.cwiczenia.find((x) => x.nazwa === nazwa);
  const d = dzienDoZmiany(stan, k), z = ((d.sesje ||= {})[sesja] ||= {})[nazwa] ||= { kg: c.kg, serie: [] };
  z.serie = Array.from({ length: c.zakres.serie }, (_, i) => z.serie[i] ?? null);
  zmiana(z, c);
  // Sam wpisany ciężar też zostaje, gdy różni się od ostatniego.
  if (!zrobioneSerie(z).length && z.kg === (c.ostatni?.kg ?? null)) delete d.sesje[sesja][nazwa];
  if (!Object.keys(d.sesje[sesja]).length) delete d.sesje[sesja];
  if (!Object.keys(d.sesje).length) delete d.sesje;
  const { komplet } = stanSesji(dane, stan, k, sesja);
  // Ostatnia seria sama odhacza trening na ekranie Dziś.
  if (komplet !== przed.komplet) { (d.zrobione ||= {})[idTreningu(dane, stan, k)] = komplet; delete d.wynik; }
  return komplet;
}

// Stuknięcie w serię: zrobiona z wynikiem takim jak ostatnio. Bez historii liczba zostaje do wpisania.
export const przelaczSerie = (dane, stan, k, sesja, nazwa, i) => zmienCwiczenie(dane, stan, k, sesja, nazwa, (z, c) => {
  const dzis = z.serie.filter((x) => typeof x === 'number');
  z.serie[i] = z.serie[i] == null ? c.ostatni?.liczby[i] ?? dzis.at(-1) ?? true : null;
});
export const ustawSerie = (dane, stan, k, sesja, nazwa, i, wartosc) => zmienCwiczenie(dane, stan, k, sesja, nazwa, (z) => {
  const n = parsujLiczbe(wartosc, 0);
  z.serie[i] = n != null && n > 0 && n < 1000 ? n : true;
});
export function ustawCiezar(dane, stan, k, sesja, nazwa, wartosc) {
  const n = parsujLiczbe(wartosc, 2);
  zmienCwiczenie(dane, stan, k, sesja, nazwa, (z) => { z.kg = n != null && n >= 0 && n < 500 ? n : null; });
  return n;
}

export const opisWyniku = (o) => {
  const liczby = o.liczby.length ? o.liczby.join(', ') : `${o.serie.length} ${odmiana(o.serie.length, 'seria', 'serie', 'serii')}`;
  return `${liczby}${o.kg ? ` × ${String(o.kg).replace('.', ',')} kg` : ''}`;
};

// Dni z treningiem w domu: zapisane serie albo samo odhaczenie.
const maSerie = (d) => Object.values(d.sesje || {}).some((s) => Object.values(s).some((z) => zrobioneSerie(z).length));
export const dniTreningow = (stan, od, doo) => Object.keys(stan.dni).filter((k) => k >= od && k <= doo && (maSerie(stan.dni[k]) || stan.dni[k].zrobione?.treningDom)).sort();

/* Rekordy: czas ma być krótszy, a powtórzeń więcej. */
export function rekordy(dane, stan) {
  const baza = dane.profil?.rekordy || {}, mierzone = dane.cele?.find((c) => c.mierz)?.mierz || [];
  return [...new Set([...mierzone, ...Object.keys(baza)])].map((nazwa) => {
    const powt = /max/i.test(nazwa), start = baza[nazwa] ?? null;
    const wpisy = (stan.rekordy || []).filter((r) => r.nazwa === nazwa).sort((a, b) => (a.data < b.data ? -1 : 1));
    let najlepszy = start == null ? null : { wartosc: start, data: null };
    const pierwszy = najlepszy || wpisy[0] || null;
    for (const w of wpisy) if (!najlepszy || (powt ? w.wartosc > najlepszy.wartosc : w.wartosc < najlepszy.wartosc)) najlepszy = w;
    return { nazwa, powt, jednostka: powt ? 'powt.' : 's', miejsca: powt ? 0 : 2, start, wpisy, najlepszy, poprawa: najlepszy && pierwszy ? Math.round(100 * Math.abs(najlepszy.wartosc - pierwszy.wartosc)) / 100 : 0 };
  });
}
export function dodajWynik(dane, stan, { nazwa, wartosc, data }) {
  const przed = rekordy(dane, stan).find((r) => r.nazwa === nazwa), n = przed && parsujLiczbe(wartosc, przed.miejsca);
  if (!(n > 0 && n < 1000) || !data) return null;
  const wpis = { id: `r${Date.now().toString(36)}${stan.rekordy.length}`, nazwa, wartosc: n, data };
  stan.rekordy.push(wpis);
  return { wpis, rekord: !!przed.najlepszy && rekordy(dane, stan).find((r) => r.nazwa === nazwa).najlepszy === wpis };
}
export const usunWynik = (stan, id) => { stan.rekordy = stan.rekordy.filter((r) => r.id !== id); };

// „Co 4 tygodnie, to samo miejsce.” -> kiedy następne zdjęcie
export function nastepneZdjecie(dane, daty, dzis) {
  const m = /(\d+)\s*tygodni/i.exec(dane.treningi.zdjecie || ''), ostatnie = [...daty].sort().at(-1) || null;
  if (!m) return null;
  const data = ostatnie ? dodajDni(ostatnie, 7 * m[1]) : dzis;
  return { ostatnie, data, pora: data <= dzis, za: Math.max(0, ileDni(dzis, data)) };
}
