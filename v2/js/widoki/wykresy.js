// Wykresy z samego HTML i CSS, więc napisy mają zawsze czytelny rozmiar.
import { esc } from './wspolne.js';

const pion = (v, min, max) => Math.max(0, Math.min(100, 100 * (v - min) / (max - min)));
// „72%|środa, 13 stycznia”: najpierw wartość, potem czego dotyczy.
const opis = (wartosc, czego) => `data-opis="${esc(`${wartosc}|${czego}`)}"`;

const rama = ({ nazwa, klasa = '', ile, siatka, min, max, cel, os, srodek }) => `<div class="wykres ${klasa}" data-wykres tabindex="0" role="group" aria-label="${esc(nazwa)}. Strzałki w lewo i w prawo czytają kolejne wartości." style="--n:${ile}">
  <div class="pole-wykresu">${siatka.map((v) => `<i class="siatka" style="bottom:${pion(v, min, max)}%"><span>${String(v).replace('.', ',')}</span></i>`).join('')}${srodek}
    ${cel ? `<i class="linia-celu" style="bottom:${pion(cel, min, max)}%"><span>${String(cel).replace('.', ',')}</span></i>` : ''}</div>
  <div class="os-x" aria-hidden="true">${os.map((o) => `<span style="left:min(${(100 * (o.i + 0.5) / ile).toFixed(2)}%, 100% - 14px)">${esc(o.tekst)}</span>`).join('')}</div></div>`;

export const slupki = ({ punkty, min = 0, max, ...reszta }) => rama({
  ...reszta, min, max, ile: punkty.length,
  srodek: `<div class="slupki">${punkty.map((p) => `<span class="slot ${p.klasa || ''}" ${p.opis ? opis(...p.opis) : ''}>${p.v == null ? '' : `<i style="height:${p.v ? Math.max(1.5, pion(p.v, min, max)) : 0}%"></i>`}</span>`).join('')}</div>`,
});

// Pomiary jako kropki, a średnia tygodniowa jako linia. x to numer dnia na wykresie.
export function punktyILinia({ punkty, srednie, min, max, ile, ...reszta }) {
  const x = (i) => 100 * (i + 0.5) / ile, y = (v) => 100 - pion(v, min, max);
  return rama({
    ...reszta, min, max, ile, klasa: 'liniowy',
    srodek: `${srednie.length > 1 ? `<svg class="srednie" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${srednie.map((s, i) => `${i ? 'L' : 'M'}${x(s.x).toFixed(2)} ${y(s.v).toFixed(2)}`).join('')}"/></svg>` : ''}
      <div class="slupki">${Array.from({ length: ile }, (_, i) => { const p = punkty.find((q) => q.x === i); return `<span class="slot" ${p ? opis(...p.opis) : ''}>${p ? `<b style="bottom:${pion(p.v, min, max)}%"></b>` : ''}</span>`; }).join('')}</div>`,
  });
}

// Okrągłe wartości na osi, żeby skala była czytelna bez liczenia.
export function skala(wartosci, krok) {
  const lo = Math.min(...wartosci), hi = Math.max(...wartosci), k = [krok, krok * 2, krok * 5, krok * 10].find((s) => (hi - lo) / s <= 4) || krok * 20;
  let min = Math.floor(lo / k) * k, max = Math.ceil(hi / k) * k;
  if (max - min < 2 * k) { min -= k / 2 >= krok ? k / 2 : k; max += k / 2 >= krok ? k / 2 : k; }
  const siatka = [];
  for (let v = Math.ceil(min / k) * k; v <= max + 1e-9; v += k) siatka.push(Math.round(v * 100) / 100);
  return { min, max, siatka };
}
