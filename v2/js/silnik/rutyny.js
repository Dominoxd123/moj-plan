import { dzienTygodnia } from './daty.js';
import { czyTreningKlub } from './plan.js';

const wielka = (t) => t.replace(/^./, (l) => l.toUpperCase());

// „Twarz: po treningu A, bez treningu B” -> tylko to, co dotyczy dzisiaj.
function wariantTreningu(krok, trening) {
  const m = /^(.*?):\s*po treningu (.+), bez treningu (.+)$/i.exec(krok);
  if (!m) return krok;
  return trening ? `${m[1]}, był trening: ${m[2]}` : `${m[1]}, bez treningu: ${m[3]}`;
}

// Preparat na dni treningu ma datę startu. Wcześniej obowiązuje wariant bez treningu.
const preparatOd = (dane) =>
  Object.values(dane.rutyny.twarzWieczor || {}).find((v) => v && typeof v === 'object' && v.start)?.start || '';

export function rutynaRano(dane, k) {
  const dt = dzienTygodnia(k), r = dane.rutyny;
  const styl = Object.values(r.wlosyStylizacja).find((s) => s.dni?.includes(dt));
  const wlosy = r.kalendarzTygodnia[dt].wlosyRano;
  return {
    id: 'rano', nazwa: 'Rutyna poranna', wlosy, minuty: styl?.min ?? null,
    kroki: r.kolejnoscRano.map((krok) => (/włosy według dnia/i.test(krok)
      ? { tekst: `Włosy, ${wlosy}`, szczegoly: styl?.kroki || [] }
      : { tekst: krok, szczegoly: [] })),
  };
}

export function rutynaWieczor(dane, k, dzien = {}) {
  const dt = dzienTygodnia(k), r = dane.rutyny, kal = r.kalendarzTygodnia[dt];
  const trening = czyTreningKlub(dane, k, dzien) && k >= preparatOd(dane);
  return {
    id: 'wieczor', nazwa: 'Rutyna wieczorna', wlosy: kal.wlosyWieczor, trening,
    kroki: r.kolejnoscWieczor.map((krok) => (/włosy według dnia/i.test(krok)
      ? { tekst: wielka(krok.replace(/włosy według dnia/i, `włosy: ${kal.wlosyWieczor}`)), szczegoly: [] }
      : { tekst: wariantTreningu(krok, trening), szczegoly: [] })),
    dodatkowo: kal.dodatkowo || [],
  };
}
