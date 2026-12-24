import { DNI_PELNE, dzienTygodnia, tydzien, zKlucza } from './daty.js';
import { czyPreparat, przerwaOdPreparatu } from './skora.js';
import { czyTreningKlub } from './plan.js';
import { dzienZeStanu } from './stan.js';

const wielka = (t) => t.replace(/^./, (l) => l.toUpperCase());
const WARIANTY = /^(.*?):\s*po treningu (.+), bez treningu (.+)$/i;

// „Twarz: po treningu A, bez treningu B” -> tylko to, co dotyczy dzisiaj.
function wariantTreningu(krok, trening, przerwa) {
  const m = WARIANTY.exec(krok);
  if (!m) return krok;
  if (przerwa) return `${m[1]}, dziś przerwa (co drugi trening): ${m[3]}`;
  return trening ? `${m[1]}, był trening: ${m[2]}` : `${m[1]}, bez treningu: ${m[3]}`;
}

// Krótki krok z kolejności dostaje ilość z dokładnego opisu: „Krem” -> „Krem, ilość jak groszek”.
const zIloscia = (krok, ...opisy) => opisy.flatMap((o) => o?.kroki || []).find((x) => x.startsWith(`${krok},`)) || krok;

// Kroki mycia włosów pasujące do dnia: szampon tylko w swoje dni, odżywka albo maska.
function krokiMycia(r, dt) {
  const m = r.wlosyMycie;
  return (m?.kroki || []).filter((x) => !/w dni szamponu/i.test(x) || m.szampon?.includes(dt)).map((x) => {
    const albo = /^(.+?) albo w \S+ (.+)$/i.exec(x);
    return albo ? wielka(albo[m.maska?.includes(dt) ? 2 : 1]) : x.replace(/,?\s*w dni szamponu/i, '');
  });
}

export function rutynaRano(dane, k) {
  const dt = dzienTygodnia(k), r = dane.rutyny;
  const styl = Object.values(r.wlosyStylizacja).find((s) => s.dni?.includes(dt));
  const wlosy = r.kalendarzTygodnia[dt].wlosyRano;
  return {
    id: 'rano', nazwa: 'Rutyna poranna', wlosy, minuty: styl?.min ?? null,
    kroki: r.kolejnoscRano.map((krok) => (/włosy według dnia/i.test(krok)
      ? { tekst: `Włosy, ${wlosy}`, szczegoly: styl?.kroki || [] }
      : { tekst: zIloscia(krok, r.zebyRano, r.twarzRano), szczegoly: [] })),
  };
}

export function rutynaWieczor(dane, k, dzien = {}, stan = null) {
  const dt = dzienTygodnia(k), r = dane.rutyny, kal = r.kalendarzTygodnia[dt];
  const przerwa = !!stan && przerwaOdPreparatu(dane, stan, k), trening = czyPreparat(dane, k, dzien) && !przerwa;
  const twarz = r.kolejnoscWieczor.map((x) => WARIANTY.exec(x)).find(Boolean);
  return {
    id: 'wieczor', nazwa: 'Rutyna wieczorna', wlosy: kal.wlosyWieczor, trening, przerwa,
    twarz: twarz ? twarz[trening ? 2 : 3].replace(/\s*\(.*?\)/g, '') : '',
    kroki: r.kolejnoscWieczor.map((krok) => (/włosy według dnia/i.test(krok)
      ? { tekst: wielka(krok.replace(/włosy według dnia/i, `włosy: ${kal.wlosyWieczor}`)), szczegoly: krokiMycia(r, dt) }
      : { tekst: wariantTreningu(zIloscia(krok, r.zebyWieczor, r.twarzWieczor), trening, przerwa), szczegoly: [] })),
    dodatkowo: kal.dodatkowo || [],
  };
}

export const tydzienRutyn = (dane, stan, klucz) => tydzien(klucz).map((k) => {
  const w = rutynaWieczor(dane, k, dzienZeStanu(stan, k), stan);
  return { klucz: k, dzien: DNI_PELNE[zKlucza(k).getDay()], rano: rutynaRano(dane, k).wlosy, wieczor: w.wlosy, twarz: w.twarz, trening: w.trening, dodatkowo: w.dodatkowo };
});

// Rzeczy poza rutyną poranną i wieczorną. Teksty w całości z danych.
export function wCiaguDnia(dane, stan, k) {
  const r = dane.rutyny, klub = czyTreningKlub(dane, k, dzienZeStanu(stan, k));
  const przerwa = dane.przerwa && k >= dane.przerwa.od && k <= dane.przerwa.do;
  return [
    ['Zęby', r.zebyPlyn], ['Oczy', r.oczy && `${r.oczy.ile}. ${r.oczy.jak}`, r.oczy?.stop && `Przestań, gdy: ${r.oczy.stop.replace(/^./, (l) => l.toLowerCase())}`],
    ['Włosy na treningu', klub && r.wlosyTrening], ['Twarz po treningu', klub && r.twarzPoTreningu],
    ['Loki', r.wlosyStylizacja?.uwaga, przerwa && r.kalendarzUwaga], ['Barber', r.barber && `Co ${r.barber.coIle}. ${r.barber.co}`, r.barber?.stan && wielka(r.barber.stan)],
    ['Poszewka', r.poszewka], ['Szczoteczka i dentysta', r.zebyInne],
  ].filter(([, tekst]) => tekst).map(([nazwa, tekst, dopisek]) => ({ nazwa, tekst, dopisek: dopisek || '' }));
}
