// Wszystko, co ekran Dziś ma do pokazania, bez HTML. Z tego korzystają oba kierunki wyglądu.
import { DNI_KROTKIE, dzienTygodnia, dodajDni, ileCzasu, kluczDnia, minutaDnia, naGodzine, opisDaty, tydzien, zKlucza } from '../silnik/daty.js';
import { odmiana } from '../silnik/liczby.js';
import { terazINastepne } from '../silnik/plan.js';
import { OBSZARY, idZBloku, wynikDnia } from '../silnik/zadania.js';
import { licznikDni, licznikZDanych, moduly, nazwaLicznika, seria, srubki } from '../silnik/postep.js';
import { rutynaRano, rutynaWieczor } from '../silnik/rutyny.js';
import { dzienZeStanu } from '../silnik/stan.js';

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
  const ileSrubek = srubki(dane, stan);
  const licznik = licznikZDanych(dane);
  const stale = w.zadania.filter((z) => !z.blok), bloki = w.zadania.filter((z) => z.blok);

  return {
    klucz, dzis, czyDzis: klucz === dzis, minuta, godzina: naGodzine(minutaDnia(teraz)),
    powitanie: powitanie(teraz.getHours()), imie: dane.profil?.imie || '',
    data: opisDaty(klucz), uwaga: w.plan.uwaga, rodzaj: w.plan.rodzaj,
    procent: w.procent, ileZrobione: w.ileZrobione, razem: w.razem, czesci: w.czesci, obudzony: w.obudzony, zaliczony: w.zaliczony,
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
    rano: rutynaRano(dane, klucz), wieczor: rutynaWieczor(dane, klucz, dzien),
    wpisy: dzien.wpisy || {},
    seria: seria(dane, stan, teraz),
    srubki: ileSrubek, moduly: moduly(ileSrubek),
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

export const tekstSrubek = (n) => `${n} ${odmiana(n, 'śrubka', 'śrubki', 'śrubek')}`;
export const tekstDni = (n) => `${n} ${odmiana(n, 'dzień', 'dni', 'dni')}`;

// Zmyślone odhaczenia do obejrzenia wyglądu. Nie trafiają do pamięci aplikacji.
export function przykladoweWpisy(dane, stan, klucz, minuta, { wstep = false, calyDzien = false } = {}) {
  const ile = wstep ? 3 : 9;
  stan.start = dodajDni(klucz, -ile);
  stan.ustawienia.pominPierwszeDni = !wstep;
  const los = (k, i) => ((k.split('-').reduce((a, x) => a * 31 + +x, 7) + i * 7919) % 97) / 97;
  for (let d = -ile; d <= 0; d++) {
    const k = dodajDni(klucz, d);
    stan.dni[k] = { zrobione: {} };
    const w = wynikDnia(dane, stan, k);
    w.zadania.forEach((z, i) => {
      if (d < 0) { if (z.minimum || los(k, i) < (wstep ? 0.8 : 0.72)) stan.dni[k].zrobione[z.id] = true; return; }
      const b = w.plan.os.find((x) => zadanieBloku(x, w.zadania)?.id === z.id);
      if (calyDzien || (b && b.do <= minuta)) stan.dni[k].zrobione[z.id] = true;
    });
  }
  return stan;
}
export { dzienTygodnia, ileCzasu };
