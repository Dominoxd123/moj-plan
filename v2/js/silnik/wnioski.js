// Wnioski: porównanie dni z jakąś cechą i bez niej. Mówią, co było w te dni, a nie co było przyczyną.
import { dodajDni, zKlucza } from './daty.js';
import { pelne, srednia } from './historia.js';

export const NAJMNIEJ_DNI = 14, NAJMNIEJ_W_GRUPIE = 5;

const MIARY = {
  procent: { nazwa: 'wykonanie planu', prog: 8, miejsca: 0, jednostka: '%', skala: 100, zdanie: (a, b) => `robisz średnio ${a}% planu, ${b}%` },
  energia: { nazwa: 'energia', prog: 0.5, miejsca: 1, jednostka: ' na 5', skala: 5, zdanie: (a, b) => `energia wynosi średnio ${a} na 5, ${b}` },
  nastroj: { nazwa: 'nastrój', prog: 0.5, miejsca: 1, jednostka: ' na 5', skala: 5, zdanie: (a, b) => `nastrój wynosi średnio ${a} na 5, ${b}` },
  sen: { nazwa: 'sen', prog: 0.4, miejsca: 1, jednostka: ' h', skala: 10, zdanie: (a, b) => `śpisz średnio ${a}\u00a0h, ${b}\u00a0h` },
};

// Każda cecha dzieli dni na dwie grupy. null: tego dnia nie wiadomo.
function cechy(dane, h) {
  const celSnu = dane.cele?.find((c) => c.id === 'sen')?.godziny, prog = celSnu ? celSnu - 0.5 : null, liczba = String(prog).replace('.', ',');
  const wczoraj = (d) => { const w = h.dzien(dodajDni(d.klucz, -1)); return w.jest && !w.trwa ? w : null; };
  const zrobil = (d, ...id) => (id.some((x) => d.zrobione[x]) ? true : d.zadania.some((z) => id.includes(z.id)) ? false : null);
  return [
    prog && { id: 'sen', grupa: (d) => (d.sen == null ? null : d.sen >= prog), tak: `Po nocach od ${liczba}\u00a0h`, nie: 'po krótszych', miary: ['procent', 'energia', 'nastroj'] },
    { id: 'lozko', grupa: (d) => { const w = wczoraj(d); return w && zrobil(w, 'sen'); }, tak: 'Po wieczorach z łóżkiem o czasie', nie: 'po pozostałych', miary: ['procent', 'energia', 'nastroj', 'sen'] },
    { id: 'wieczor', grupa: (d) => { const w = wczoraj(d); return w && zrobil(w, 'wieczor'); }, tak: 'Po rutynie wieczornej', nie: 'po wieczorach bez niej', miary: ['procent', 'energia', 'sen'] },
    // Trening i rutyna same podnoszą procent dnia, więc porównujemy z nimi tylko energię i nastrój.
    { id: 'trening', grupa: (d) => !!(d.zrobione.trening || d.zrobione.treningDom), tak: 'W dni z treningiem', nie: 'w pozostałe', miary: ['energia', 'nastroj'] },
    { id: 'poTreningu', grupa: (d) => { const w = wczoraj(d); return w && !!(w.zrobione.trening || w.zrobione.treningDom); }, tak: 'Po dniach z treningiem', nie: 'po dniach bez niego', miary: ['sen'] },
    { id: 'rano', grupa: (d) => zrobil(d, 'rano'), tak: 'W dni z rutyną poranną', nie: 'w pozostałe', miary: ['energia', 'nastroj'] },
    { id: 'szkola', grupa: (d) => d.rodzaj === 'szkola' && ![0, 6].includes(zKlucza(d.klucz).getDay()), tak: 'W dni szkolne', nie: 'w pozostałe', miary: ['procent', 'energia', 'nastroj', 'sen'] },
    { id: 'opoznienie', grupa: (d) => d.opozniony, tak: 'W dni z opóźnieniem', nie: 'w pozostałe', miary: ['procent', 'nastroj'] },
    { id: 'energia', grupa: (d) => (d.energia == null ? null : d.energia >= 4), tak: 'W dni z energią 4 albo 5', nie: 'przy niższej', miary: ['procent', 'nastroj'] },
  ].filter(Boolean);
}

const wariancja = (l) => { const s = srednia(l); return l.reduce((x, n) => x + (n - s) ** 2, 0) / (l.length - 1); };
const zaokraglij = (n, m) => Math.round(n * 10 ** m) / 10 ** m;

export function wnioski(dane, h) {
  const dni = pelne(h.klucze.map(h.dzien)), lista = [];
  const stan = { dni: dni.length, potrzeba: NAJMNIEJ_DNI, gotowe: dni.length >= NAJMNIEJ_DNI, lista };
  if (!stan.gotowe) return stan;
  for (const c of cechy(dane, h)) {
    const podzial = dni.map((d) => [d, c.grupa(d)]).filter(([, g]) => g !== null);
    for (const id of c.miary) {
      const m = MIARY[id], wartosci = (g) => podzial.filter(([d, x]) => x === g && d[id] != null).map(([d]) => d[id]);
      const tak = wartosci(true), nie = wartosci(false);
      if (tak.length < NAJMNIEJ_W_GRUPIE || nie.length < NAJMNIEJ_W_GRUPIE) continue;
      const a = zaokraglij(srednia(tak), m.miejsca), b = zaokraglij(srednia(nie), m.miejsca), roznica = Math.abs(srednia(tak) - srednia(nie));
      // Mała różnica albo taka, która mieści się w zwykłych wahaniach, to jeszcze nie wniosek.
      const blad = Math.sqrt(wariancja(tak) / tak.length + wariancja(nie) / nie.length);
      if (roznica < m.prog || roznica < 2.5 * blad) continue;
      const pisz = (n) => String(n).replace('.', ',');
      lista.push({
        id: `${c.id}-${id}`, miara: m.nazwa, sila: roznica / m.prog, zdanie: `${c.tak} ${m.zdanie(pisz(a), `${c.nie} ${pisz(b)}`)}.`,
        grupy: [{ nazwa: c.tak, wartosc: a, ile: tak.length }, { nazwa: c.nie.replace(/^./, (l) => l.toUpperCase()), wartosc: b, ile: nie.length }]
          .map((g) => ({ ...g, tekst: `${pisz(g.wartosc)}${m.jednostka}`, procent: 100 * Math.min(1, g.wartosc / m.skala) })),
      });
    }
  }
  lista.sort((x, y) => y.sila - x.sila);
  stan.lista = lista.slice(0, 6);
  return stan;
}
