// Obsługa ekranu Dziś wspólna dla obu kierunków: stuknięcia, opóźnienia, wpisy, podgląd.
import { kluczDnia, minutaDnia, naMinuty, zKlucza } from '../silnik/daty.js';
import { opoznij } from '../silnik/opoznienia.js';
import { zadaniaDnia } from '../silnik/zadania.js';
import { dzienDoZmiany, przelacz, pustyStan, zapiszWpis } from '../silnik/stan.js';
import { pokazLiczbe } from '../silnik/liczby.js';
import { wczytajPlik } from '../silnik/import.js';
import { wczytaj, zapiszDane } from '../magazyn.js';
import { ustawRobota } from './robot-wspolne.js';
import { modelDzis, opisZmiany, przykladoweWpisy, ileCzasu, podziel } from './dzis-model.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SCIEZKI = {
  dzis: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4', jedzenie: 'M7 4v6a3 3 0 0 0 6 0V4M10 4v16M17 4c-2 2-2 6 0 8v8',
  wyglad: 'M12 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM5 20c1-3 4-4 7-4s6 1 7 4', kasa: 'M4 7h16v11H4zM4 11h16M15 15h2',
  postep: 'M4 19h16M6 16l4-5 3 3 5-8', ptaszek: 'M5 12.500l4.500 4.500L19 7.500', zegar: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2',
  autobus: 'M5 6h14v10H5zM5 11h14M8 16v2M16 16v2', cofnij: 'M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2', strzalka: 'M9 6l6 6-6 6',
};
export const ikona = (n) => `<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="${SCIEZKI[n]}"/></svg>`;

export const ZAKLADKI = [['dzis', 'Dziś'], ['jedzenie', 'Jedzenie'], ['wyglad', 'Wygląd'], ['kasa', 'Pieniądze'], ['postep', 'Postęp']];
export const nawigacja = () => `<nav class="menu" aria-label="Ekrany">${ZAKLADKI.map(([id, n], i) => `<button data-akcja="ekran" ${i ? '' : 'aria-current="page"'}>${ikona(id)}<span>${n}</span></button>`).join('')}</nav>`;

export const pierscien = (p, r = 15) => {
  const o = 2 * Math.PI * r;
  return `<svg class="pierscien" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${r}"/>${p ? `<circle class="pelne" cx="20" cy="20" r="${r}" stroke-dasharray="${o * p / 100} ${o}" transform="rotate(-90 20 20)"/>` : ''}</svg>`;
};
export const pasekTygodnia = (m) => `<div class="tydzien" role="group" aria-label="Tydzień">${m.tydzien.map((d) => `<button data-akcja="dzien" data-k="${d.klucz}" class="${d.dzis ? 'dzis ' : ''}${d.przyszly ? 'przyszly' : ''}" aria-pressed="${d.wybrany}" aria-label="${d.skrot} ${d.numer}, ${d.procent}%">
  <span>${d.skrot}</span><span class="kolo">${pierscien(d.procent)}<b>${d.numer}</b></span></button>`).join('')}</div>`;

export const ptaszek = (z, etykieta = z.nazwa) => `<button class="ptaszek" data-akcja="zrob" data-id="${esc(z.id)}" aria-pressed="${z.zrobione}" aria-label="${esc(etykieta)}">${ikona('ptaszek')}</button>`;
export const wiersz = (z, dopisek = '') => `<button class="wiersz" data-akcja="zrob" data-id="${esc(z.id)}" aria-pressed="${z.zrobione}"><span class="kratka">${ikona('ptaszek')}</span><span class="nazwa">${esc(z.nazwa)}</span>${dopisek ? `<small>${esc(dopisek)}</small>` : ''}</button>`;

const krok = (k) => `<li>${esc(k.tekst)}${k.szczegoly.length ? `<ul>${k.szczegoly.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</li>`;
export const rutyna = (r, otwarta) => `<details class="kroki" data-szczegoly="${r.id}" ${otwarta ? 'open' : ''}><summary><span><b>${r.nazwa}</b><small>włosy: ${esc(r.wlosy)}</small></span>${ikona('strzalka')}</summary>
  <ol>${r.kroki.map(krok).join('')}</ol>${r.dodatkowo?.length ? `<p class="dodatkowo">Dziś też: ${esc(r.dodatkowo.join(', ').toLowerCase())}</p>` : ''}</details>`;

const skala = (m, pole, nazwa) => `<div class="skala" role="group" aria-label="${nazwa}"><span>${nazwa}</span><div>${[1, 2, 3, 4, 5].map((n) => `<button data-akcja="skala" data-pole="${pole}" data-v="${n}" aria-pressed="${m.wpisy[pole] === n}">${n}</button>`).join('')}</div></div>`;
export const wpisy = (m) => {
  const pole = (id, nazwa, jedn) => `<label class="pole"><span>${nazwa}</span><span class="wejscie"><input id="w-${id}" type="text" inputmode="decimal" autocomplete="off" data-pole="${id}" value="${m.wpisy[id] == null ? '' : pokazLiczbe(m.wpisy[id], 2)}" placeholder="–"><i>${jedn}</i></span></label>`;
  return `<div class="wpisy"><div class="pola">${pole('waga', 'Waga', 'kg')}${pole('sen', 'Sen', 'h')}</div>${skala(m, 'energia', 'Energia')}${skala(m, 'nastroj', 'Nastrój')}
  <label class="pole dziennik"><span>Zdanie o dniu</span><input id="w-dziennik" type="text" data-pole="dziennik" value="${esc(m.wpisy.dziennik)}" placeholder="Jedno wystarczy"></label></div>`;
};
export const przelacznikMinimum = (m) => (m.pierwszeDni || m.wymuszoneMinimum ? '' : `<button class="minimum" data-akcja="minimum" aria-pressed="${m.tylkoMinimum}"><span><b>Tylko minimum</b><small>Weekend poza domem albo ciężki dzień. Seria zostaje.</small></span><i></i></button>`);
export const przyciskOpoznienia = (m) => (m.czyDzis && m.os.length ? `<span class="spoznienie"><button class="przycisk" data-akcja="opoznienie">${ikona('zegar')}Mam opóźnienie</button>${m.opoznienia.length ? `<button class="przycisk cichy" data-akcja="cofnij">${ikona('cofnij')}Cofnij</button>` : ''}</span>` : '');

function oknoOpoznienia(m, ile) {
  const po = ile && opoznij(m.os, { teraz: m.minuta, ile });
  const przed = po?.przed;
  return `<form method="dialog"><h2>Ile masz opóźnienia?</h2>
    <div class="wybor">${[15, 30, 60].map((n) => `<button type="button" data-akcja="ile" data-v="${n}" aria-pressed="${ile === n}">${n} min</button>`).join('')}</div>
    ${!po ? '<p>Najpierw zobaczysz, co się zmieni. Szkoła, treningi w klubie, dojazdy i sen zostają na swoim miejscu.</p>'
    : `${po.zmiany.length ? `<ul class="zmiany">${po.zmiany.map(opisZmiany).map((z) => `<li class="${z.jest === 'wypada' || z.jest === 'znika' ? 'znika' : ''}"><span>${esc(z.co)}${z.dopisek ? `<small>${esc(z.dopisek)}</small>` : ''}</span><span><s>${z.bylo}</s><b>${z.jest}</b></span></li>`).join('')}</ul>` : ''}
      ${po.brakuje ? `<p class="brak">${przed ? `Przed „${esc(podziel(przed.co)[0])}” (${Math.floor(przed.od / 60)}:${String(przed.od % 60).padStart(2, '0')}) brakuje ${ileCzasu(po.brakuje)}. Nie ma już z czego zabrać.` : `Do końca dnia brakuje ${ileCzasu(po.brakuje)}. Sen zostaje bez zmian.`}</p>` : ''}
      ${!po.zmiany.length && !po.brakuje ? '<p>Plan na dziś już się skończył. Nic nie trzeba przesuwać.</p>' : ''}`}
    <div class="stopka"><button class="przycisk cichy" value="nie">Zostaw, jak jest</button>${po?.zmiany.length ? '<button class="przycisk glowny" type="button" data-akcja="przesun">Przesuń plan</button>' : ''}</div></form>`;
}

const ekranStartowy = () => `<main class="start"><h1>Mój plan</h1><p>Aplikacja jest jeszcze pusta. Wczytaj swój plik z danymi, zostanie tylko na tym urządzeniu.</p>
  <label class="przycisk glowny">Wczytaj plik<input type="file" accept="application/json,.json" hidden></label><p class="blad" role="alert"></p></main>`;

// Parametry podglądu są po # w adresie, np. #dzien=2030-01-09&godz=9:20&wpisy=przyklad
const parametry = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1)));

export function uruchom({ robot, uklad }) {
  const korzen = document.getElementById('aplikacja');
  const okno = document.getElementById('okno');
  const svg = document.createRange().createContextualFragment(robot()).firstElementChild;
  let dane, stan, teraz, klucz, ile, pierwszyRaz, toast;
  const otwarte = new Set();

  function przygotuj() {
    const p = parametry();
    if (p.motyw) document.documentElement.dataset.motyw = p.motyw;
    else delete document.documentElement.dataset.motyw;
    dane = globalThis.DANE_PODGLADU || wczytaj(localStorage).dane;
    teraz = new Date();
    if (p.dzien) teraz = zKlucza(p.dzien);
    if (p.godz) teraz.setHours(0, naMinuty(p.godz), 0, 0);
    klucz = kluczDnia(teraz);
    // Kierunki służą do obejrzenia, więc nic z nich nie zapisuje się w aplikacji.
    stan = pustyStan(klucz);
    if (dane && p.wpisy) przykladoweWpisy(dane, stan, klucz, minutaDnia(teraz), { wstep: p.wpisy === 'wstep', calyDzien: p.wpisy === 'komplet' });
    pierwszyRaz = true;
    rysuj();
  }

  function rysuj() {
    if (!dane) { korzen.innerHTML = ekranStartowy(); return; }
    const m = modelDzis({ dane, stan, teraz, klucz });
    const fokus = document.activeElement?.closest?.('[data-akcja],[id]');
    const znacznik = fokus && korzen.contains(fokus) ? (fokus.id ? `#${fokus.id}` : `[data-akcja="${fokus.dataset.akcja}"]${['id', 'k', 'pole', 'v'].filter((a) => fokus.dataset[a]).map((a) => `[data-${a}="${fokus.dataset[a]}"]`).join('')}`) : null;
    const byly = new Map([...korzen.querySelectorAll('[data-blok]')].map((e) => [e.dataset.blok, e.getBoundingClientRect()]));
    korzen.innerHTML = uklad(m, otwarte);
    korzen.querySelector('[data-robot]').append(svg);
    for (const o of m.obszary) {
      const g = svg.querySelector(`[data-odnosnik="${o.id}"]`);
      if (!g) continue;
      g.querySelector('.nazwa').textContent = o.nazwa;
      g.querySelector('.ile').textContent = o.czesc == null ? 'wkrótce' : `${Math.round(o.czesc * 100)}%`;
      g.classList.toggle('pelny', o.czesc === 1);
    }
    ustawRobota(svg, m, pierwszyRaz);
    if (!pierwszyRaz && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const e of korzen.querySelectorAll('[data-blok]')) {
        const a = byly.get(e.dataset.blok), b = e.getBoundingClientRect();
        if (a && (Math.abs(a.top - b.top) > 1 || Math.abs(a.left - b.left) > 1)) e.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
    }
    pierwszyRaz = false;
    if (znacznik) korzen.querySelector(znacznik)?.focus({ preventScroll: true });
    document.title = `Dziś: ${m.procent}%`;
    return m;
  }

  function powiedz(t) {
    const e = document.getElementById('komunikat');
    e.textContent = t;
    e.classList.add('widac');
    clearTimeout(toast);
    toast = setTimeout(() => e.classList.remove('widac'), 2400);
  }

  const akcje = {
    zrob: (b) => { przelacz(stan, klucz, b.dataset.id); const m = rysuj(); if (m.obudzony && b.dataset.id) powiedz('Komplet. Robot otwiera oczy.'); },
    dzien: (b) => { klucz = b.dataset.k; pierwszyRaz = true; rysuj(); },
    minimum: () => { const d = dzienDoZmiany(stan, klucz); d.tylkoMinimum = !d.tylkoMinimum; rysuj(); },
    skala: (b) => { const { pole, v } = b.dataset; zapiszWpis(stan, klucz, pole, stan.dni[klucz]?.wpisy?.[pole] === +v ? '' : v); rysuj(); },
    ekran: (b) => { if (!b.hasAttribute('aria-current')) powiedz('Ten ekran powstanie w następnych etapach.'); },
    opoznienie: () => { ile = null; pokazOkno(); okno.showModal(); },
    ile: (b) => { ile = +b.dataset.v; pokazOkno(); okno.querySelector(`[data-v="${ile}"]`).focus(); },
    przesun: () => { (dzienDoZmiany(stan, klucz).opoznienia ||= []).push({ teraz: minutaDnia(teraz), ile }); okno.close(); rysuj(); powiedz('Plan przesunięty. Możesz to cofnąć.'); },
    cofnij: () => { stan.dni[klucz].opoznienia.pop(); rysuj(); powiedz('Wrócił poprzedni plan.'); },
  };
  function pokazOkno() {
    const os = zadaniaDnia(dane, stan, klucz).plan.os;
    okno.innerHTML = oknoOpoznienia({ os, minuta: minutaDnia(teraz) }, ile);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-akcja]');
    if (b) akcje[b.dataset.akcja]?.(b);
    else if (e.target === okno) okno.close();
  });
  korzen.addEventListener('toggle', (e) => {
    const id = e.target.dataset?.szczegoly;
    if (id) otwarte[e.target.open ? 'add' : 'delete'](id);
  }, true);
  korzen.addEventListener('change', async (e) => {
    const { pole } = e.target.dataset;
    if (pole) {
      const v = zapiszWpis(stan, klucz, pole, e.target.value);
      if (pole !== 'dziennik') e.target.value = v == null ? '' : pokazLiczbe(v, 2);
    } else if (e.target.type === 'file') {
      const w = wczytajPlik(await e.target.files[0].text(), kluczDnia(new Date()));
      if (w.dane) { zapiszDane(localStorage, w.dane); przygotuj(); } else korzen.querySelector('.blad').textContent = w.bledy?.[0] || 'W tym pliku nie ma danych planu.';
    }
  });
  addEventListener('hashchange', przygotuj);
  przygotuj();
}
