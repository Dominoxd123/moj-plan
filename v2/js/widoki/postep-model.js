// Wszystko, co zakładka Postęp ma do pokazania, bez HTML.
import { DNI_KROTKIE, kluczDnia, opisDaty, zKlucza } from '../silnik/daty.js';
import { godzinyTygodni, historia, okno, pelne, rokDni, sredniaZ, tygodnieWagi } from '../silnik/historia.js';
import { SZCZYTY, droga, metry, pelnyLicznik, rekordSerii, seria } from '../silnik/postep.js';
import { propozycje } from '../silnik/sloik.js';
import { wnioski } from '../silnik/wnioski.js';
import { domyslnyTydzien, raport, tekstDlaClaude, tygodnieZDanymi } from '../silnik/raport.js';

export const ZAKRESY = [[7, '7 dni'], [30, '30 dni'], [90, '90 dni']];
const cel = (dane, id) => (dane.cele || []).find((c) => c.id === id);

function modelDrogi(dane, stan, h, teraz, widok) {
  const d = droga(metry(dane, stan));
  return {
    droga: d, seria: seria(dane, stan, teraz), rekordSerii: rekordSerii(dane, stan),
    szczyty: SZCZYTY.map((s) => ({ ...s, zdobyty: stan.szczyty[s.id] || null, nastepny: d.cel === s, brakuje: Math.max(0, s.metry - d.metry) })),
    ileZdobytych: SZCZYTY.filter((s) => stan.szczyty[s.id]).length,
    licznik: pelnyLicznik(dane, stan, teraz), sloik: stan.sloik, propozycja: propozycje(dane, stan, teraz)[0] || null,
    rok: rokDni(h, widok.rok), dniZWpisem: h.klucze.length,
  };
}

function modelWykresow(dane, stan, h, widok) {
  const { od, do: doo } = okno(h, widok.zakres), dni = h.zakres(od, doo), jest = dni.filter((d) => d.jest), zamkniete = pelne(dni);
  const wagi = jest.filter((d) => d.waga != null), sen = jest.filter((d) => d.sen != null), wagaCel = cel(dane, 'masa');
  const tygodnie = tygodnieWagi(h.zakres(od, h.dzis > doo ? doo : h.dzis));
  // Podpisy na dole: na tygodniu każdy dzień, dalej tylko niektóre daty.
  const co = dni.length <= 8 ? 1 : dni.length <= 31 ? 7 : Math.ceil(dni.length / 5);
  const os = dni.map((d, i) => ({ i, k: d.klucz })).filter(({ i }) => (dni.length - 1 - i) % co === 0)
    .map(({ i, k }) => ({ i, tekst: co === 1 ? DNI_KROTKIE[zKlucza(k).getDay()] : `${zKlucza(k).getDate()}.${String(zKlucza(k).getMonth() + 1).padStart(2, '0')}` }));
  return {
    zakres: widok.zakres, od, do: doo, dni, os, ile: jest.length,
    procent: { srednia: sredniaZ(zamkniete, 'procent'), ile: zamkniete.length, punkty: jest.length },
    sen: { srednia: sredniaZ(sen, 'sen'), ile: sen.length, cel: cel(dane, 'sen')?.godziny || null },
    waga: { punkty: wagi, tygodnie, cel: wagaCel || null, zmiana: tygodnie.length > 1 ? tygodnie.at(-1).srednia - tygodnie[0].srednia : null },
    godziny: godzinyTygodni(dane, h, widok.zakres === 90 ? 13 : 5),
    wnioski: wnioski(dane, h),
  };
}

export function modelPostepu({ dane, stan, teraz, widok }) {
  const dzis = kluczDnia(teraz), h = historia(dane, stan, dzis), m = { dzis, data: opisDaty(dzis), zakladka: widok.zakladka, pusto: !h.klucze.length };
  if (widok.zakladka === 'droga') return { ...m, ...modelDrogi(dane, stan, h, teraz, widok) };
  if (m.pusto) return m;
  if (widok.zakladka === 'wykresy') return { ...m, ...modelWykresow(dane, stan, h, widok) };
  const tygodnie = tygodnieZDanymi(h), pon = tygodnie.includes(widok.tydzien) ? widok.tydzien : domyslnyTydzien(h, teraz), i = tygodnie.indexOf(pon), r = raport(dane, stan, h, pon, teraz);
  const wybor = stan.ustawienia.dlaClaude;
  return { ...m, raport: r, wczesniejszy: tygodnie[i - 1] || null, pozniejszy: tygodnie[i + 1] || null, wybor, tekst: tekstDlaClaude(r, wnioski(dane, h), wybor) };
}
