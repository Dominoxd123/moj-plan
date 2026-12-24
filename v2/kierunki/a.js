// Kierunek A: arkusz rysunku technicznego. Dzień to jedna pionowa lista, zaznaczasz tam, gdzie coś się dzieje.
import { esc, ikona, nawigacja, pasekTygodnia, przelacznikMinimum, przyciskOpoznienia, ptaszek, rutyna, uruchom, wiersz, wpisy } from '../js/widoki/dzis-wspolne.js';
import { NAZWY_TYPOW, ileCzasu, tekstDni, tekstSrubek } from '../js/widoki/dzis-model.js';
import { robotRysunek } from '../js/widoki/robot-rysunek.js';
import { naGodzine } from '../js/silnik/daty.js';

const wysokosc = (b) => Math.round(Math.min(118, Math.max(50, 34 + b.dl * 0.36)));

const blok = (b, m) => {
  const wskaznik = b.kiedy === 'teraz' ? `<i class="wskaznik" style="top:${Math.round(100 * (m.minuta - b.od) / b.dl)}%"></i>` : '';
  return `<li class="blok ${b.typ} ${b.kiedy}" data-blok="${b.id}" style="min-height:${wysokosc(b)}px" ${b.kiedy === 'teraz' ? 'aria-current="time"' : ''}>
    <time>${b.godzina}</time><span class="slad">${wskaznik}</span>
    <div><b>${esc(b.tytul)}</b>${b.opis ? `<span>${esc(b.opis)}</span>` : ''}<small>${NAZWY_TYPOW[b.typ]}, ${ileCzasu(b.dl)}</small></div>
    ${b.zadanie ? ptaszek(b.zadanie) : ''}</li>`;
};

const teraz = (m) => {
  if (!m.czyDzis || !m.os.length) return '';
  const koniec = !m.teraz && !m.nastepne;
  return `<section class="teraz"><div><small>Teraz, ${m.godzina}</small><b>${koniec ? 'Dzień zamknięty, śpij dobrze' : m.teraz ? esc(m.teraz.tytul) : 'Jeszcze przed planem'}</b>${m.teraz ? `<span>jeszcze ${ileCzasu(m.zostalo)}</span>` : ''}</div>
    ${m.nastepne ? `<div><small>Potem, ${m.nastepne.godzina}</small><b>${esc(m.nastepne.tytul)}</b><span>za ${ileCzasu(m.doNastepnego)}</span></div>` : ''}
    ${m.dojazd ? `<div class="wyjscie">${ikona('autobus')}<span><small>Wyjście ${m.dojazd.godzina}</small><b>${ileCzasu(m.doWyjscia)}</b></span></div>` : ''}</section>`;
};

const plan = (m) => {
  if (m.os.length) {
    return `<section class="plan"><div class="tytul"><h2>Plan dnia</h2>${przyciskOpoznienia(m)}</div>
      ${m.uwaga ? `<p class="uwaga">${esc(m.uwaga)}</p>` : ''}<ol class="os-dnia">${m.os.map((b) => blok(b, m)).join('')}
      <li class="blok sen"><time>${m.os.at(-1).koniec}</time><span class="slad"></span><div><b>Sen</b></div></li></ol></section>`;
  }
  const zrobione = m.bloki.filter((z) => z.zrobione).length;
  const doGodziny = m.stalePunkty.map((s) => `<li class="blok stale"><time>${s.od ? naGodzine(s.od) : 'dziś'}</time><span class="slad"></span><div><b>${esc(s.co)}</b><small>stały punkt</small></div>${(() => { const z = m.bezGodziny.find((x) => /^trening|przeglad/.test(x.id)); return z ? ptaszek(z) : ''; })()}</li>`).join('');
  return `<section class="plan"><div class="tytul"><h2>${m.rodzaj === 'przerwa' ? 'Dzień bez godzin' : 'Plan dnia'}</h2></div>
    ${m.uwaga ? `<p class="uwaga">${esc(m.uwaga)}</p>` : ''}
    ${doGodziny ? `<ol class="os-dnia">${doGodziny}</ol>` : ''}
    ${m.bloki.length ? `<div class="tytul drugi"><h3>Bloki w dowolnej kolejności</h3><span class="licznik"><b>${zrobione}</b> z ${m.celBlokow}</span></div>
      <p class="podpis">Cel to ${m.celBlokow}, najwyżej ${m.najwyzejBlokow}.</p><div class="bloki">${m.bloki.map((z) => wiersz(z, `${z.min} min`)).join('')}</div>` : ''}</section>`;
};

const tabliczka = (m) => {
  const { nastepny, brakuje, lista } = m.moduly;
  const mam = lista.filter((x) => x.zdobyty).length;
  return `<dl class="tabliczka"><div class="duza"><dt>Wykonanie dnia</dt><dd>${m.procent}<i>%</i></dd></div>
    <div><dt>Seria</dt><dd>${tekstDni(m.seria)}</dd></div>
    ${m.licznik ? `<div><dt>${esc(m.licznik.nazwa)}</dt><dd>${m.licznik.dni}</dd></div>` : ''}
    <div><dt>Zdobyte moduły</dt><dd>${mam} z ${lista.length}</dd></div>
    <div class="szeroka"><dt>${tekstSrubek(m.srubki)}</dt><dd>${nastepny ? `${nastepny.nazwa}: jeszcze ${brakuje}` : 'Robot złożony'}</dd><span class="pasek"><i style="width:${Math.round(m.moduly.postep * 100)}%"></i></span></div></dl>`;
};

const zaznaczenia = (m) => {
  if (m.pierwszeDni) {
    return `<section class="trzy"><h2>Dziś tylko trzy rzeczy</h2><p class="podpis">Pierwszy tydzień jest celowo lekki. Zaliczone dni: ${m.zaliczoneWstep} z 7, po 5 dojdzie reszta.</p>${m.obszary.flatMap((o) => o.zadania).map((z) => wiersz(z)).join('')}</section>`;
  }
  const lista = m.bezGodziny.filter((z) => m.os.length || !/^trening|przeglad/.test(z.id));
  return `<section><h2>${m.tylkoMinimum ? 'Dziś wystarczy minimum' : 'Bez godziny'}</h2>${lista.map((z) => wiersz(z, z.minimum && !m.tylkoMinimum ? 'minimum' : '')).join('')}</section>`;
};

const uklad = (m, otwarte) => `${nawigacja()}
<main class="a ${m.pierwszeDni ? 'pierwszy-tydzien' : ''}">
  <header><div><h1>${m.powitanie}${m.imie ? `, ${esc(m.imie)}` : ''}</h1><p>${m.data}</p></div>${pasekTygodnia(m)}</header>
  <div class="arkusz-pole"><section class="arkusz" aria-label="Robot"><div data-robot></div>${tabliczka(m)}</section>${teraz(m)}</div>
  ${m.pierwszeDni ? `<div class="pierwsza">${zaznaczenia(m)}</div>` : ''}
  ${plan(m)}
  <div class="reszta">${m.pierwszeDni ? '' : zaznaczenia(m)}
    <section><h2>Rutyny na dziś</h2>${rutyna(m.rano, otwarte.has('rano'))}${rutyna(m.wieczor, otwarte.has('wieczor'))}</section>
    ${m.pierwszeDni ? '' : `<section><h2>Szybkie wpisy</h2>${wpisy(m)}</section>`}
    ${przelacznikMinimum(m) && `<section>${przelacznikMinimum(m)}</section>`}</div>
</main>`;

uruchom({ robot: robotRysunek, uklad });
