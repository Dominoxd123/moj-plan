// Wszystko, co ekran Dziś ma do pokazania, bez HTML.
import { DNI_KROTKIE, dodajDni, ileCzasu, ileDni, kluczDnia, minutaDnia, naGodzine, opisDaty, tydzien, zKlucza } from '../silnik/daty.js';
import { odmiana } from '../silnik/liczby.js';
import { czyTreningKlub, terazINastepne } from '../silnik/plan.js';
import { OBSZARY, idZBloku, wynikDnia } from '../silnik/zadania.js';
import { droga, licznikDni, licznikZDanych, metry, nazwaLicznika, seria, wczorajDoUzupelnienia } from '../silnik/postep.js';
import { propozycje } from '../silnik/sloik.js';
import { poraZamkniecia } from '../silnik/zamykanie.js';
import { RODZAJE, lekcjeDnia, mowDzien, nadchodzace, nastepnyDzienLekcji, przydzial } from '../silnik/nauka.js';
import { rutynaRano, rutynaWieczor } from '../silnik/rutyny.js';
import { dzienZeStanu } from '../silnik/stan.js';
import { pytanieOSkore } from '../silnik/skora.js';
import { historia } from '../silnik/historia.js';
import { raportCzeka } from '../silnik/raport.js';

export const NAZWY_TYPOW = { stale: 'stałe', dojazd: 'dojazd', posilek: 'posiłek', rutyna: 'rutyna', elastyczne: 'elastyczne', zapas: 'zapas', wolne: 'wolne', opoznienie: 'opóźnienie' };

const powitanie = (h) => (h < 5 ? 'Dobrej nocy' : h < 18 ? 'Dzień dobry' : 'Dobry wieczór');

// „Zajęcia (sala 2). Kanapka” -> tytuł „Zajęcia” i dopisek z resztą.
export function podziel(co) {
  const i = co.indexOf('. ');
  const glowne = i > 0 ? co.slice(0, i) : co, nawias = /^(.*?)\s*\((.+)\)$/.exec(glowne);
  const wielka = (t) => t.replace(/^./, (l) => l.toUpperCase());
  return [nawias ? nawias[1] : glowne, [nawias && wielka(nawias[2]), i > 0 && co.slice(i + 2)].filter(Boolean).join('. ')];
}

// Blok z toaletą to rano rutyna poranna, a po południu wieczorna.
const zadanieBloku = (b, zadania) => {
  const id = b.obszar === 'wyglad' ? (b.od < 14 * 60 ? 'rano' : 'wieczor') : idZBloku(b);
  return zadania.find((z) => z.id === id) || null;
};

// Lista sprawdzianów z tym, kiedy jest na nie nauka. Zawsze liczona od dziś, nie od oglądanego dnia.
function sprawdziany(dane, stan, dzis) {
  const lista = nadchodzace(stan, dzis), dni = lista.length ? [...przydzial(dane, stan, dzis)] : [];
  return lista.map((s) => {
    const za = ileDni(dzis, s.data);
    return {
      ...s, nazwaRodzaju: RODZAJE[s.rodzaj].nazwa, dzien: opisDaty(s.data),
      za: za === 0 ? 'dziś' : za === 1 ? 'jutro' : `za ${tekstDni(za)}`,
      // Dalej niż miesiąc naprzód plan nauki jeszcze się nie układa.
      nauka: za === 0 || za > 30 ? null : dni.filter(([, x]) => x.id === s.id).map(([k]) => k).sort(),
    };
  });
}

// Lekcje oglądanego dnia, a gdy dziś już się skończyły albo ich nie ma, to najbliższe.
function lekcje(dane, klucz, dzis, minuta) {
  let k = klucz, lista = lekcjeDnia(dane, k);
  if (klucz === dzis && !(lista.length && minuta < lista.at(-1).doMin)) {
    k = nastepnyDzienLekcji(dane, dzis);
    if (!k || ileDni(dzis, k) > 4) return null;
    lista = lekcjeDnia(dane, k);
  }
  if (!lista.length) return null;
  const m = k === dzis ? minuta : -1;
  const kiedy = k === dzis ? 'Dziś' : k === dodajDni(dzis, 1) ? 'Jutro' : mowDzien(k).replace(/^./, (l) => l.toUpperCase());
  return {
    kiedy, od: lista[0].od, do: lista.at(-1).do,
    teraz: lista.find((l) => m >= l.odMin && m < l.doMin) || null, nastepna: lista.find((l) => l.odMin > m) || null,
    lista: lista.map((l) => ({ ...l, kiedy: m >= l.doMin ? 'bylo' : m >= l.odMin ? 'teraz' : 'bedzie' })),
  };
}

export function modelDzis({ dane, stan, teraz, klucz }) {
  const dzis = kluczDnia(teraz);
  const minuta = klucz === dzis ? minutaDnia(teraz) : klucz < dzis ? 1440 : -1;
  const w = wynikDnia(dane, stan, klucz);
  const dzien = dzienZeStanu(stan, klucz);
  const przypisane = new Set();
  const os = w.plan.os.map((b) => {
    const z = zadanieBloku(b, w.zadania);
    const pierwszy = z && !przypisane.has(z.id);
    if (pierwszy) przypisane.add(z.id);
    const [tytul, opis] = podziel(b.co);
    return {
      ...b, zadanie: pierwszy ? z : null, dl: b.do - b.od,
      tytul, opis,
      kiedy: minuta >= b.do ? 'bylo' : minuta >= b.od ? 'teraz' : 'bedzie',
      godzina: naGodzine(b.od), koniec: naGodzine(b.do),
    };
  });
  const t = terazINastepne(os, minuta);
  const pora = poraZamkniecia(dane);
  const licznik = licznikZDanych(dane);
  const stale = w.zadania.filter((z) => !z.blok), bloki = w.zadania.filter((z) => z.blok);

  return {
    klucz, dzis, czyDzis: klucz === dzis, minuta, godzina: naGodzine(minutaDnia(teraz)),
    powitanie: powitanie(teraz.getHours()), imie: dane.profil?.imie || '',
    data: opisDaty(klucz), uwaga: w.plan.uwaga, rodzaj: w.plan.rodzaj,
    procent: w.procent, ileZrobione: w.ileZrobione, razem: w.razem, czesci: w.czesci, zaliczony: w.zaliczony, metryDnia: w.metry,
    przyszly: klucz > dzis, zamkniety: !!dzien.zamkniety, pora: naGodzine(pora),
    poraZamykac: klucz === dzis && !dzien.zamkniety && minutaDnia(teraz) >= pora - 110,
    wczoraj: klucz === dzis ? wczorajDoUzupelnienia(stan, teraz) : null,
    trening: { wKlubie: czyTreningKlub(dane, klucz), zmieniony: typeof dzien.treningKlub === 'boolean', pokaz: klucz >= dzis },
    pierwszeDni: w.faza.pierwszeDni, zaliczoneWstep: w.faza.zaliczone,
    tylkoMinimum: w.tylkoMinimum, wymuszoneMinimum: w.plan.tylkoMinimum,
    obszary: OBSZARY.map((o) => {
      const lista = stale.filter((z) => z.obszar === o.id);
      const zBlokow = bloki.filter((z) => z.obszar === o.id && z.zrobione);
      return { ...o, zadania: lista, zrobione: lista.filter((z) => z.zrobione).length + zBlokow.length, czesc: w.czesci[o.id], zBlokow };
    }),
    os, teraz: t.teraz, nastepne: t.nastepne, zostalo: t.zostalo, doNastepnego: t.doNastepnego, dojazd: t.dojazd, doWyjscia: t.doWyjscia,
    pozniej: os.filter((b) => b.od > minuta && b !== t.nastepne),
    bezGodziny: stale.filter((z) => !przypisane.has(z.id)), stalePunkty: w.plan.stale,
    bloki, celBlokow: w.plan.cel || 0, najwyzejBlokow: w.plan.najwyzej || 0,
    opoznienia: dzien.opoznienia || [],
    rano: rutynaRano(dane, klucz), wieczor: rutynaWieczor(dane, klucz, dzien, stan),
    pytanieSkory: klucz === dzis && !w.faza.pierwszeDni && pytanieOSkore(dane, stan, dzis),
    wpisy: dzien.wpisy || {},
    seria: seria(dane, stan, teraz),
    droga: droga(metry(dane, stan)),
    sloik: stan.sloik, propozycje: propozycje(dane, stan, teraz),
    sprawdziany: klucz >= dzis ? sprawdziany(dane, stan, dzis) : null,
    lekcje: klucz >= dzis ? lekcje(dane, klucz, dzis, minuta) : null,
    raport: klucz === dzis ? raportCzeka(stan, historia(dane, stan, dzis), teraz) : null,
    licznik: licznik && { nazwa: nazwaLicznika(dane), ...licznikDni(licznik.koniec, stan.potkniecia || [], teraz) },
    tydzien: tydzien(klucz).map((k) => {
      const d = stan.dni[k] ? wynikDnia(dane, stan, k) : null;
      return { klucz: k, skrot: DNI_KROTKIE[zKlucza(k).getDay()], numer: zKlucza(k).getDate(), procent: d?.procent || 0, dzis: k === dzis, wybrany: k === klucz, przyszly: k > dzis };
    }),
  };
}

export const opisZmiany = (z) => {
  const g = (x) => `${naGodzine(x.od)}–${naGodzine(x.do)}`;
  return {
    co: podziel(z.co)[0], bylo: g(z.stare),
    jest: z.nowe ? g(z.nowe) : z.rodzaj === 'wypada' ? 'wypada' : 'znika',
    dopisek: z.poznyPosilek ? 'posiłek ponad pół godziny później' : z.rodzaj === 'krocej' ? `krócej o ${ileCzasu(z.stare.do - z.stare.od - (z.nowe.do - z.nowe.od))}` : '',
  };
};

export const tekstDni = (n) => `${n} ${odmiana(n, 'dzień', 'dni', 'dni')}`;

export { ileCzasu };
