// Kierunek B: gabinet. Robot stoi na scenie, dzień to jedna pozioma wstęga, zaznaczasz obszarami.
import { esc, ikona, nawigacja, pasekTygodnia, przelacznikMinimum, przyciskOpoznienia, rutyna, uruchom, wiersz, wpisy } from '../js/widoki/dzis-wspolne.js';
import { NAZWY_TYPOW, ileCzasu, tekstDni, tekstSrubek } from '../js/widoki/dzis-model.js';
import { robotObiekt } from '../js/widoki/robot-obiekt.js';
import { naGodzine } from '../js/silnik/daty.js';

const teraz = (m) => {
  if (!m.czyDzis || !m.os.length) {
    const staly = m.stalePunkty[0];
    return `<div class="chwila">${staly ? `<h2>${esc(staly.co)}</h2>${staly.od ? `<p>o ${naGodzine(staly.od)}, reszta dnia bez godzin</p>` : ''}` : ''}${m.uwaga ? `<p>${esc(m.uwaga)}</p>` : ''}</div>`;
  }
  if (!m.teraz && !m.nastepne) return '<div class="chwila"><h2>Plan na dziś skończony</h2><p>Śpij dobrze.</p></div>';
  return `<div class="chwila"><h2>${m.teraz ? esc(m.teraz.tytul) : 'Jeszcze przed planem'}</h2>
    <p>${m.teraz ? `do ${m.teraz.koniec}, jeszcze ${ileCzasu(m.zostalo)}` : `Start o ${m.nastepne.godzina}`}</p>
    ${m.teraz ? `<span class="pasek"><i style="width:${Math.round(100 * (m.minuta - m.teraz.od) / m.teraz.dl)}%"></i></span>` : ''}
    ${m.dojazd ? `<p class="wyjscie">${ikona('autobus')}<span>Wyjście o ${m.dojazd.godzina}, za <b>${ileCzasu(m.doWyjscia)}</b></span></p>` : ''}</div>`;
};

const scena = (m) => {
  const { nastepny, brakuje } = m.moduly;
  return `<section class="scena">
    <div class="powitanie"><h1>${m.powitanie}${m.imie ? `, ${esc(m.imie)}` : ''}</h1><p>${m.data}</p>${teraz(m)}</div>
    <div class="cokol"><div data-robot></div><span class="polka"></span></div>
    <div class="wynik"><p class="procent">${m.procent}<i>%</i></p><p>${m.ileZrobione} z ${m.razem} na dziś</p>
      <ul>${m.obszary.map((o) => `<li class="${o.czesc === 1 ? 'pelny' : ''}"><span>${o.nazwa}</span><span class="pasek"><i style="width:${Math.round((o.czesc || 0) * 100)}%"></i></span><b>${o.czesc == null ? 'wkrótce' : `${Math.round(o.czesc * 100)}%`}</b></li>`).join('')}</ul></div>
    <dl class="fakty"><div><dt>Seria</dt><dd>${tekstDni(m.seria)}</dd></div>${m.licznik ? `<div><dt>${esc(m.licznik.nazwa)}</dt><dd>${m.licznik.dni}</dd></div>` : ''}
      <div><dt>${tekstSrubek(m.srubki)}</dt><dd>${nastepny ? `${nastepny.nazwa} za ${brakuje}` : 'Robot złożony'}</dd></div></dl>
  </section>`;
};

const wstega = (m) => {
  if (!m.os.length) return '';
  const od = m.os[0].od, doo = m.os.at(-1).do, zakres = doo - od;
  const x = (min) => `${(100 * (min - od) / zakres).toFixed(3)}%`;
  const godziny = [];
  for (let g = Math.ceil(od / 60); g * 60 < doo; g += 1) godziny.push(g);
  return `<section class="wstega"><div class="tytul"><h2>Twój dzień</h2>${przyciskOpoznienia(m)}</div>
    <div class="tasma"><div class="bloki-dnia">${m.os.map((b) => `<span class="blok ${b.typ} ${b.kiedy}" data-blok="${b.id}" title="${b.godzina}–${b.koniec} ${esc(b.co)}" style="left:${x(b.od)};width:${(100 * b.dl / zakres).toFixed(3)}%">${b.dl >= 60 && b.typ !== 'dojazd' ? `<b>${esc(b.tytul)}</b>` : ''}</span>`).join('')}
      ${m.minuta >= od && m.minuta < doo ? `<i class="igla" style="left:${x(m.minuta)}"><b>${m.godzina}</b></i>` : ''}</div>
      <div class="godziny" aria-hidden="true">${godziny.map((g) => `<span class="${g % 3 ? 'gesta' : ''}" style="left:${x(g * 60)}">${g}</span>`).join('')}</div></div>
    <p class="legenda">${['stale', 'dojazd', 'elastyczne', 'posilek', 'rutyna', 'zapas', 'wolne'].map((t) => `<span><i class="blok ${t}"></i>${NAZWY_TYPOW[t]}</span>`).join('')}</p></section>`;
};

const lista = (l) => `<ol class="dalej">${l.map((b) => `<li class="${b.typ} ${b.kiedy}"><time>${b.godzina}</time><i class="blok ${b.typ}"></i><span><b>${esc(b.tytul)}</b>${b.opis ? `<small>${esc(b.opis)}</small>` : ''}</span><small>${ileCzasu(b.dl)}</small></li>`).join('')}</ol>`;
const dalej = (m, otwarte) => {
  if (!m.os.length) {
    const zrobione = m.bloki.filter((z) => z.zrobione).length;
    return `${m.bloki.length ? `<section class="karta wybierz"><div class="tytul"><h2>Wybierz ${m.celBlokow} bloki</h2><span class="kropki" aria-label="${zrobione} z ${m.celBlokow}">${Array.from({ length: m.celBlokow }, (_, i) => `<i class="${i < zrobione ? 'pelna' : ''}"></i>`).join('')}</span></div><p class="podpis">W dowolnej kolejności, najwyżej ${m.najwyzejBlokow}.</p><div class="kafle">${m.bloki.map((z) => `<button data-akcja="zrob" data-id="${esc(z.id)}" aria-pressed="${z.zrobione}"><span>${esc(z.nazwa)}</span><small>${z.min} min</small></button>`).join('')}</div></section>` : ''}`;
  }
  const przed = m.os.filter((b) => b.kiedy !== 'bylo' && b.kiedy !== 'teraz'), blisko = przed.slice(0, 5), reszta = przed.slice(5);
  const byly = m.os.filter((b) => b.kiedy === 'bylo');
  return `<section class="karta"><h2>${przed.length ? 'Co dalej' : 'Plan dnia'}</h2>${przed.length ? lista(blisko) : lista(byly)}
    ${reszta.length ? `<details data-szczegoly="reszta" ${otwarte.has('reszta') ? 'open' : ''}><summary>Reszta dnia, ${reszta.length} punktów</summary>${lista(reszta)}</details>` : ''}</section>`;
};

const obszary = (m) => {
  if (m.pierwszeDni) {
    return `<section class="karta trzy"><h2>Dziś tylko trzy rzeczy</h2><p class="podpis">Pierwszy tydzień jest celowo lekki. Zaliczone dni: ${m.zaliczoneWstep} z 7, po 5 dojdzie reszta.</p>${m.obszary.flatMap((o) => o.zadania).map((z) => wiersz(z)).join('')}</section>`;
  }
  return `<section class="karta obszary"><h2>${m.tylkoMinimum ? 'Dziś wystarczy minimum' : 'Do zaznaczenia'}</h2><div>${m.obszary.filter((o) => o.zadania.length).map((o) => `<div><h3>${o.nazwa}<small>${o.zadania.filter((z) => z.zrobione).length} z ${o.zadania.length}</small></h3>${o.zadania.map((z) => wiersz(z, z.minimum && !m.tylkoMinimum ? 'minimum' : '')).join('')}</div>`).join('')}</div></section>`;
};

const uklad = (m, otwarte) => `${nawigacja()}
<main class="b">${scena(m)}
  <div class="tresc">${m.pierwszeDni ? obszary(m) : ''}<section class="tydzien-pole">${pasekTygodnia(m)}</section>
  ${wstega(m)}
  <div class="kolumny"><div>${dalej(m, otwarte)}</div>${m.pierwszeDni ? '' : `<div>${obszary(m)}</div>`}
    <div><section class="karta"><h2>Rutyny na dziś</h2>${rutyna(m.rano, otwarte.has('rano'))}${rutyna(m.wieczor, otwarte.has('wieczor'))}</section>
    ${m.pierwszeDni ? '' : `<section class="karta"><h2>Szybkie wpisy</h2>${wpisy(m)}</section>`}
    ${przelacznikMinimum(m) && `<section class="karta">${przelacznikMinimum(m)}</section>`}</div></div></div>
</main>`;

uruchom({ robot: robotObiekt, uklad });
