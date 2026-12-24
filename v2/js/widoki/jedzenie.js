// Zakładka Jedzenie: posiłki dnia, mikroskładniki, kuchnia i lista zakupów.
import { esc, ikona, nawigacja, pasekTygodnia } from './wspolne.js';
import { odmiana, pokazLiczbe } from '../silnik/liczby.js';

export const STANY = { 'za malo': 'za mało', 'za duzo': 'za dużo', prawie: 'prawie', dobrze: 'dobrze' };
export const nazwaStanu = (s) => (s.typ === 'max' && s.stan === 'prawie' ? 'trochę za dużo' : STANY[s.stan]);
const cale = (n) => String(Math.round(n));
export const ile = (n) => pokazLiczbe(n, n < 10 ? 1 : 0);
export const zl = (n) => `${n.toFixed(2).replace('.', ',')} zł`;
const produktow = (n) => `${n} ${odmiana(n, 'produkt', 'produkty', 'produktów')}`;

const segment = (akcja, opis, lista, wybrane, klasa = '') => `<div class="segment ${klasa}" role="group" aria-label="${opis}">${lista.map(([id, n]) => `<button data-akcja="${akcja}" data-v="${id}" aria-pressed="${id === wybrane}">${n}</button>`).join('')}</div>`;
const pasek = (p) => `<span class="pasek"><i style="width:${Math.max(0, Math.min(100, Math.round(p)))}%"></i></span>`;

const naglowek = (m) => {
  const przelacznik = segment('widokJedzenia', 'Widok', [['posilki', 'Posiłki'], ['zakupy', 'Zakupy']], m.zakladka, 'na-scenie');
  const tytul = `<div class="powitanie"><h1>Jedzenie</h1><p>${m.zakladka === 'zakupy' ? 'Lista na tydzień' : m.data}</p></div>${przelacznik}`;
  if (m.zakladka === 'zakupy') {
    const z = m.zakupy;
    return `<section class="scena plaska">${tytul}<div class="licznik"><p class="duza">${zl(z.tydzien)}</p><p>${z.budzet == null ? 'na tydzień' : z.roznica > 0 ? `na tydzień, ${zl(z.roznica)} ponad budżet` : z.roznica < 0 ? `na tydzień, ${zl(-z.roznica)} mniej niż budżet` : 'na tydzień, równo z budżetem'}</p></div>
      <ul class="makro">${z.listy.map((l) => `<li><span>${l.nazwa}</span><b>${zl(l.naTydzien)}</b></li>`).join('')}</ul></section>`;
  }
  if (m.swieto) return `<section class="scena plaska">${tytul}<div class="licznik"><p class="duza tekst">Smacznego</p><p>${esc(m.swieto)}</p></div></section>`;
  return `<section class="scena plaska">${tytul}
    <div class="licznik"><p class="duza">${cale(m.zjedzone.kcal)}<i> kcal</i></p><p>zjedzone z ${cale(m.plan.kcal)} w planie${m.celKcal ? `, cel ${m.celKcal[0]}–${m.celKcal[1]}` : ''}</p>${pasek(100 * m.zjedzone.kcal / (m.plan.kcal || 1))}</div>
    <ul class="makro">${m.makro.map((x) => `<li><span>${x.nazwa}</span><b>${cale(x.zjedzone)} z ${cale(x.plan)} g</b>${pasek(100 * x.zjedzone / (x.plan || 1))}</li>`).join('')}</ul></section>`;
};

const posilek = (m, p, otwarte) => `<li class="posilek"><button class="tyk" data-akcja="zjedzone" data-id="${p.pora}" aria-pressed="${p.zjedzone}" aria-label="${esc(`${p.nazwaPory}: ${p.nazwa}, zjedzone`)}" ${m.przyszly ? 'disabled' : ''}><span class="kratka">${ikona('ptaszek')}</span></button>
  <details class="kroki" data-szczegoly="posilek-${p.pora}" ${otwarte.has(`posilek-${p.pora}`) ? 'open' : ''}><summary><span><small>${p.nazwaPory}${p.zmieniony ? ', zamienione' : ''}</small><b>${esc(p.nazwa)}</b><small>${p.braki ? 'do uzupełnienia' : `${cale(p.suma.kcal)} kcal, ${cale(p.suma.bialko)} g białka`}</small></span>${ikona('strzalka')}</summary>
    <ul class="skladniki">${p.skladniki.map((s) => `<li><span>${esc(s.produkt)}</span><small>${s.wyglada ? `${esc(s.wyglada)}, ` : ''}${pokazLiczbe(s.g)} g</small></li>`).join('')}</ul>
    <p class="podpis">Węglowodany ${cale(p.suma.wegle)} g, tłuszcz ${cale(p.suma.tluszcz)} g</p>
    ${p.przepis ? `<p class="przepis"><b>Jak zrobić.</b> ${esc(p.przepis)}</p>` : ''}
    <button class="przycisk" data-akcja="zamien" data-id="${p.pora}">Zamień</button></details></li>`;

const posilki = (m, otwarte) => {
  if (m.swieto) return `<section class="karta"><h2>Bez liczenia</h2><p class="odstep">${esc(m.swieto)} Ten dzień nie wchodzi do średnich.</p></section>`;
  return `<section class="karta"><div class="tytul"><h2>Posiłki</h2>${m.przyszly ? '' : m.komplet ? '<span class="gotowe">Wszystko zjedzone</span>' : '<button class="przycisk" data-akcja="zjedzone" data-id="wszystko">Zjedzone wszystko</button>'}</div>
    <ul class="posilki">${m.posilki.map((p) => posilek(m, p, otwarte)).join('')}</ul>
    ${m.wolne.length ? `<div class="wolne-pory">${m.wolne.map((w) => `<button class="przycisk cichy" data-akcja="zamien" data-id="${w.pora}">+ ${w.nazwa}</button>`).join('')}</div>` : ''}</section>`;
};

const wierszMikro = (s) => `<button class="mikro ${s.stan.replace(' ', '-')} ${s.typ}" data-akcja="mikro" data-id="${s.id}"><span>${s.nazwa}</span><b>${ile(s.ile)} <small>${s.typ === 'max' ? 'limit' : 'z'} ${pokazLiczbe(s.norma)} ${s.jednostka}</small></b>${pasek(s.procent)}<em>${nazwaStanu(s)}</em></button>`;
const mikro = (m) => {
  const srednia = m.liczone === 7 ? 'Średnia z 7 dni' : `Średnia z ${m.liczone} dni`;
  return `<section class="karta mikroskladniki"><h2>Witaminy i minerały</h2>
    ${m.swieto ? `<p class="podpis">${srednia} tego tygodnia</p>` : segment('trybMikro', 'Okres', [['tydzien', srednia], ['dzien', m.czyDzis ? 'Dziś' : 'Ten dzień']], m.tryb)}
    <div class="lista-mikro">${m.mikro.map(wierszMikro).join('')}</div><p class="podpis">Liczone z planu posiłków, szacunek ±20%. Stuknij, żeby zobaczyć, skąd się biorą.</p></section>`;
};

const gotowanie = (g) => `${g.od ? `<b>${g.od}–${g.do}</b> ` : ''}${esc(g.co)}`;
const kuchnia = (m, otwarte) => {
  const k = m.kuchnia;
  return `<section class="karta kuchnia"><h2>W kuchni</h2>
    ${k.gotowanie.map((g) => `<p>${gotowanie(g)}</p>`).join('')}
    ${k.rozmrazanie ? `<p class="mroz"><b>Wieczorem z zamrażarki do lodówki:</b> ${esc(k.rozmrazanie)}</p>` : ''}
    ${k.gotowanie.length || k.rozmrazanie ? '' : `<p class="podpis">${m.czyDzis ? 'Dziś' : 'Tego dnia'} nic do gotowania ani rozmrażania.</p>`}
    ${k.tydzien.length ? `<details data-szczegoly="kuchnia" ${otwarte.has('kuchnia') ? 'open' : ''}><summary>Cały tydzień i zasady</summary><dl class="tydzien-kuchni">${k.tydzien.map((d) => `<div class="${d.dzis ? 'ten' : ''}"><dt>${d.dzien}</dt><dd>${d.gotowanie.map((g) => `<p>${gotowanie(g)}</p>`).join('')}${d.rozmrazanie ? `<p>Przełóż: ${esc(d.rozmrazanie)}.</p>` : ''}</dd></div>`).join('')}</dl><ul class="zasady">${k.zasady.map((z) => `<li>${esc(z)}</li>`).join('')}</ul></details>` : ''}</section>`;
};

const skrotZakupow = (m) => (m.najblizsze?.lista.length ? `<section class="karta zaproszenie"><div><h2>Najbliższe zakupy</h2><p class="podpis">${m.czyDzisZakupy ? 'Dziś' : m.najblizsze.nazwa}, ${m.najblizsze.ileZostalo ? `${produktow(m.najblizsze.ileZostalo)}, ${zl(m.najblizsze.zostalo)}` : 'wszystko kupione'}</p></div><button class="przycisk" data-akcja="widokJedzenia" data-v="zakupy">Lista</button></section>` : '');

/* Zakupy */
const pozycja = (x) => {
  const zapas = x.kiedy === 'zapasy';
  const opis = [zapas && x.tygodnie ? `starcza na ok. ${x.tygodnie} tyg.` : esc(x.opis), x.ilosc !== x.iloscZPlanu ? `teraz ilość ${pokazLiczbe(x.ilosc, 3)}` : ''].filter(Boolean).join(', ');
  return `<button class="wiersz zakup" data-akcja="kupione" data-id="${esc(x.id)}" aria-pressed="${x.kupione}"><span class="kratka">${ikona('ptaszek')}</span><span class="nazwa"><span>${esc(x.produkt)}</span>${opis ? `<small>${opis}</small>` : ''}</span><b>${x.cena == null ? '<small>cena do uzupełnienia</small>' : zl(zapas ? x.cena : x.koszt)}</b></button>`;
};
const pole = (x, id, nazwa, miejsca) => `<label class="pole"><span>${nazwa}</span><span class="wejscie"><input id="w-z-${id}-${esc(x.id)}" type="text" inputmode="decimal" autocomplete="off" data-zakup="${esc(x.id)}" data-czego="${id}" value="${x[id] == null ? '' : pokazLiczbe(x[id], miejsca)}" aria-label="${esc(`${x.produkt}, ${nazwa.toLowerCase()}`)}"></span></label>`;
const edycja = (x) => `<div class="popraw"><p><b>${esc(x.produkt)}</b>${x.opis ? `<small>${esc(x.opis)}</small>` : ''}</p>${pole(x, 'ilosc', 'Ilość', 3)}${pole(x, 'cena', 'Cena', 2)}</div>`;

export const sumaListy = (l) => (l.id === 'zapasy'
  ? `<b>${zl(l.razem)}</b><small>${l.razem ? 'za odhaczone opakowania' : 'odhacz to, co się kończy'}</small>`
  : `<b>${zl(l.razem)}</b><small>${l.ileZostalo ? `zostało ${produktow(l.ileZostalo)}, ${zl(l.zostalo)}` : 'wszystko kupione'}</small>`);

const listaZakupow = (m, l) => `<section class="karta lista-zakupow ${l.id === m.lista ? 'wybrana' : ''}"><div class="tytul"><h2>${l.nazwa}</h2><p class="suma" data-suma="${l.id}">${sumaListy(l)}</p></div>
  ${l.id === 'zapasy' ? '<p class="podpis">Kupujesz tylko to, co się kończy. Cena jest za całe opakowanie.</p>' : ''}
  <div>${l.lista.map(m.edycja ? edycja : pozycja).join('')}</div>
  ${!m.edycja && l.lista.some((x) => x.kupione) ? `<button class="tekstowy" data-akcja="odznaczListe" data-id="${l.id}">Odznacz wszystko</button>` : ''}</section>`;

const zakupy = (m) => `<div class="tresc"><div class="pasek-zakupow">${segment('listaZakupow', 'Lista', m.zakupy.listy.map((l) => [l.id, l.nazwa]), m.lista, 'tylko-telefon')}
    <p class="podpis">${m.edycja ? 'Wpisz ceny z paragonu. Puste pole wraca do planu.' : 'Ceny są szacunkowe. Odhaczone znika samo po 5 dniach, przed następnymi zakupami.'}</p><button class="przycisk ${m.edycja ? 'glowny' : ''}" data-akcja="edycjaZakupow">${m.edycja ? 'Gotowe' : 'Popraw ceny i ilości'}</button></div>
  <div class="kolumny zakupy">${m.zakupy.listy.map((l) => listaZakupow(m, l)).join('')}</div></div>`;

export const ekranJedzenie = (m, tydzien, otwarte) => `${nawigacja('jedzenie')}
<main class="b jedzenie">${naglowek(m)}${m.zakladka === 'zakupy' ? zakupy(m) : `<div class="tresc"><section class="tydzien-pole">${pasekTygodnia({ tydzien })}</section>
  <div class="kolumny"><div>${posilki(m, otwarte)}${kuchnia(m, otwarte)}${skrotZakupow(m)}</div><div>${mikro(m)}</div></div></div>`}</main>`;
