// Małe kawałki ekranu, z których składają się widoki.
import { pokazLiczbe } from '../silnik/liczby.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SCIEZKI = {
  dzis: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4', jedzenie: 'M7 4v6a3 3 0 0 0 6 0V4M10 4v16M17 4c-2 2-2 6 0 8v8',
  wyglad: 'M12 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM5 20c1-3 4-4 7-4s6 1 7 4', kasa: 'M4 7h16v11H4zM4 11h16M15 15h2',
  postep: 'M4 19h16M6 16l4-5 3 3 5-8', ptaszek: 'M5 12.500l4.500 4.500L19 7.500', zegar: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
  autobus: 'M5 6h14v10H5zM5 11h14M8 16v2M16 16v2', cofnij: 'M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2', strzalka: 'M9 6l6 6-6 6',
  ustawienia: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 5.500v5M9 13.500v5', zamknij: 'M6 6l12 12M18 6L6 18', ksiezyc: 'M19 14.500A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500z',
  sloik: 'M8 4h8M8.500 4v3C6.500 8 6 9.500 6 11v7a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-7c0-1.500-.5-3-2.500-4V4M6 13h12',
};
export const ikona = (n) => `<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="${SCIEZKI[n]}"/></svg>`;

export const ZAKLADKI = [['dzis', 'Dziś'], ['jedzenie', 'Jedzenie'], ['wyglad', 'Wygląd'], ['kasa', 'Pieniądze'], ['postep', 'Postęp']];
export const nawigacja = (aktywna = 'dzis') => `<nav class="menu" aria-label="Ekrany">${ZAKLADKI.map(([id, n]) => `<button data-akcja="ekran" data-id="${id}" ${id === aktywna ? 'aria-current="page"' : ''}>${ikona(id)}<span>${n}</span></button>`).join('')}<button class="tylko-laptop" data-akcja="ustawienia">${ikona('ustawienia')}<span>Ustawienia</span></button></nav>`;

export const segment = (akcja, opis, lista, wybrane, klasa = '') => `<div class="segment ${klasa}" role="group" aria-label="${opis}">${lista.map(([id, n]) => `<button data-akcja="${akcja}" data-v="${id}" aria-pressed="${id === wybrane}">${n}</button>`).join('')}</div>`;
export const pasek = (p) => `<span class="pasek"><i style="width:${Math.max(0, Math.min(100, Math.round(p)))}%"></i></span>`;
// „12,50 zł”, ale „40 zł” bez zbędnych zer
export const zlotych = (n) => `${n < 0 ? '−' : ''}${Number.isInteger(n) ? Math.abs(n) : Math.abs(n).toFixed(2).replace('.', ',')} zł`;

export const pierscien = (p, r = 15) => {
  const o = 2 * Math.PI * r;
  return `<svg class="pierscien" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${r}"/>${p ? `<circle class="pelne" cx="20" cy="20" r="${r}" stroke-dasharray="${o * p / 100} ${o}" transform="rotate(-90 20 20)"/>` : ''}</svg>`;
};
export const pasekTygodnia = (m) => `<div class="tydzien" role="group" aria-label="Tydzień">${m.tydzien.map((d) => `<button data-akcja="dzien" data-k="${d.klucz}" class="${d.dzis ? 'dzis ' : ''}${d.przyszly ? 'przyszly' : ''}" aria-pressed="${d.wybrany}" aria-label="${d.skrot} ${d.numer}, ${d.procent}%">
  <span>${d.skrot}</span><span class="kolo">${pierscien(d.procent)}<b>${d.numer}</b></span></button>`).join('')}</div>`;

export const wiersz = (z, dopisek = '', { akcja = 'zrob', blokada = false } = {}) => `<button type="button" class="wiersz" data-akcja="${akcja}" data-id="${esc(z.id)}" aria-pressed="${z.zrobione}" ${blokada ? 'disabled' : ''}><span class="kratka">${ikona('ptaszek')}</span><span class="nazwa">${esc(z.nazwa)}</span>${dopisek ? `<small>${esc(dopisek)}</small>` : ''}</button>`;

const krok = (k) => `<li>${esc(k.tekst)}${k.szczegoly.length ? `<ul>${k.szczegoly.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</li>`;
export const krokiRutyny = (r) => `<ol>${r.kroki.map(krok).join('')}</ol>${r.dodatkowo?.length ? `<p class="dodatkowo">Dziś też: ${esc(r.dodatkowo.join(', ').toLowerCase())}</p>` : ''}`;
export const pytanieSkory = () => `<div class="propozycja pytanie-skory"><p><small>Raz w tygodniu</small>Czy skóra piecze albo się łuszczy?</p><span><button class="przycisk" data-akcja="skora" data-v="nie">Nie</button><button class="przycisk" data-akcja="skora" data-v="tak">Tak</button></span></div>`;
export const rutyna = (r, otwarta) => `<details class="kroki" data-szczegoly="${r.id}" ${otwarta ? 'open' : ''}><summary><span><b>${r.nazwa}</b><small>włosy: ${esc(r.wlosy)}</small></span>${ikona('strzalka')}</summary>
  ${krokiRutyny(r)}</details>`;

const skala = (m, pole, nazwa) => `<div class="skala" role="group" aria-label="${nazwa}"><span>${nazwa}</span><div>${[1, 2, 3, 4, 5].map((n) => `<button data-akcja="skala" data-pole="${pole}" data-v="${n}" aria-pressed="${m.wpisy[pole] === n}">${n}</button>`).join('')}</div></div>`;
export const wpisy = (m) => {
  const pole = (id, nazwa, jedn) => `<label class="pole"><span>${nazwa}</span><span class="wejscie"><input id="w-${id}" type="text" inputmode="decimal" autocomplete="off" data-pole="${id}" value="${m.wpisy[id] == null ? '' : pokazLiczbe(m.wpisy[id], 2)}" placeholder="–"><i>${jedn}</i></span></label>`;
  return `<div class="wpisy"><div class="pola">${pole('waga', 'Waga', 'kg')}${pole('sen', 'Sen', 'h')}</div>${skala(m, 'energia', 'Energia')}${skala(m, 'nastroj', 'Nastrój')}
  <label class="pole dziennik"><span>Zdanie o dniu</span><input id="w-dziennik" type="text" data-pole="dziennik" value="${esc(m.wpisy.dziennik)}" placeholder="Jedno wystarczy"></label></div>`;
};
export const przelacznikMinimum = (m) => (m.pierwszeDni || m.wymuszoneMinimum || m.przyszly ? '' : `<button class="minimum" data-akcja="minimum" aria-pressed="${m.tylkoMinimum}"><span><b>Tylko minimum</b><small>Weekend poza domem albo ciężki dzień. Seria zostaje.</small></span><i></i></button>`);
export const przelacznikTreningu = ({ trening: t, czyDzis }) => {
  if (!t.pokaz) return '';
  const [nazwa, opis] = t.wKlubie ? [czyDzis ? 'Dziś bez treningu' : 'Tego dnia bez treningu', t.zmieniony ? 'Plan i rutyna wieczorna są zmienione.' : 'Trening w klubie wypada, plan i rutyna wieczorna się dopasują.']
    : ['Mam dodatkowy trening', t.zmieniony ? 'Jest w planie, rutyna wieczorna jak po treningu.' : 'Plan i rutyna wieczorna się dopasują.'];
  return `<button class="minimum" data-akcja="trening" aria-pressed="${t.zmieniony}"><span><b>${nazwa}</b><small>${opis}</small></span><i></i></button>`;
};
export const przyciskOpoznienia = (m) => (m.czyDzis && m.os.length ? `<span class="spoznienie"><button class="przycisk" data-akcja="opoznienie">${ikona('zegar')}Mam opóźnienie</button>${m.opoznienia.length ? `<button class="przycisk cichy" data-akcja="cofnij">${ikona('cofnij')}Cofnij</button>` : ''}</span>` : '');
