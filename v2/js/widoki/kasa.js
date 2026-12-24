// Zakładka Pieniądze: ile zostało, budżety i wpisy, a obok cele jako ścieżki i sprawy do załatwienia.
import { esc, ikona, nawigacja, pasek, segment, zlotych } from './wspolne.js';
import { pokazLiczbe } from '../silnik/liczby.js';
import { NA_POCZATEK } from './kasa-model.js';
import { dataKrotko } from './wyglad.js';

const komorka = (nazwa, wartosc, dodatek = '') => `<li><span>${nazwa}</span><b>${wartosc}</b>${dodatek}</li>`;
const naglowek = (m, podpis, duza, opis, komorki, klasa = '') => `<section class="scena plaska"><div class="powitanie"><h1>${m.zakladka === 'cele' ? 'Cele' : 'Pieniądze'}</h1><p>${podpis}</p></div>${segment('widokKasy', 'Widok', [['pieniadze', 'Pieniądze'], ['cele', 'Cele']], m.zakladka, 'na-scenie')}
  <div class="licznik"><p class="duza">${duza}</p><p>${opis}</p></div><ul class="makro ${klasa}">${komorki.join('')}</ul></section>`;

/* Pieniądze */
const nowyWpis = (m) => {
  const wydatek = m.typ === 'wydatek';
  const lista = wydatek ? m.kasa.budzety.map((b) => [b.nazwa, b.limit ? (b.zostalo >= 0 ? `zostało ${zlotych(b.zostalo)}` : `${zlotych(-b.zostalo)} ponad`) : 'bez budżetu']) : m.zarobki.map((z) => [z, '']);
  return `<section class="karta nowy-wpis">${segment('typWpisu', 'Rodzaj', [['wydatek', 'Wydatek'], ['zarobek', 'Zarobek']], m.typ)}
    <label class="pole kwota-duza"><span>Kwota</span><span class="wejscie"><input id="w-kwota" type="text" inputmode="decimal" autocomplete="off" data-kwota value="${esc(m.wpisana)}" placeholder="0"><i>zł</i></span></label>
    <p class="podpis">${wydatek ? 'Stuknij, na co poszło, i gotowe.' : 'Stuknij, skąd są, i gotowe.'}</p>
    <div class="kafle">${lista.map(([n, opis]) => `<button data-akcja="dodajKwote" data-id="${esc(n)}"><span>${esc(n)}</span>${opis ? `<small>${opis}</small>` : ''}</button>`).join('')}</div></section>`;
};
const poleBudzetu = (id, nazwa, wartosc) => `<label class="budzet-pole"><span>${esc(nazwa)}</span><span class="wejscie"><input id="w-b-${esc(id)}" type="text" inputmode="decimal" autocomplete="off" data-budzet="${esc(id)}" value="${pokazLiczbe(wartosc, 2)}"><i>zł</i></span></label>`;
const budzety = (m) => {
  const k = m.kasa;
  return `<section class="karta budzety"><div class="tytul"><h2>Budżety</h2><button class="przycisk ${m.edycja ? 'glowny' : ''}" data-akcja="edycjaBudzetow">${m.edycja ? 'Gotowe' : 'Zmień'}</button></div>
    ${m.edycja ? `${poleBudzetu('*start', 'Pieniądze na start', k.start)}${k.budzety.map((b) => poleBudzetu(b.nazwa, b.nazwa, b.limit)).join('')}<p class="podpis">Puste pole wraca do planu.</p>`
    : `<ul>${k.budzety.map((b) => `<li class="${b.limit && b.zostalo < 0 ? 'ponad' : ''}"><span>${esc(b.nazwa)}</span><b>${b.limit ? `${zlotych(b.wydane)} <small>z ${zlotych(b.limit)}</small>` : `${zlotych(b.wydane)} <small>bez budżetu</small>`}</b>${b.limit ? pasek(b.procent) : ''}</li>`).join('')}</ul>
    ${k.ponad ? `<p class="podpis">Budżety razem to ${zlotych(k.razemBudzety)}, a pieniędzy jest ${zlotych(k.start + k.zarobione)}. Brakujące ${zlotych(k.ponad)} trzeba dorobić albo obniżyć któryś budżet.</p>` : ''}`}
    ${m.zakupy ? `<p class="podpis">Jedzenie liczy się osobno: lista zakupów to ok. ${Math.round(m.zakupy)} zł tygodniowo.</p>` : ''}</section>`;
};
const wpis = (w) => `<button class="termin" data-akcja="kwota" data-id="${esc(w.id)}"><span><b>${esc(w.co || w.kategoria)}</b><small>${dataKrotko(w.data)}${w.co ? `, ${esc(w.kategoria)}` : ''}</small></span><i class="${w.typ}">${w.typ === 'zarobek' ? '+' : '−'}${w.przyblizone ? '<small>ok.</small> ' : ''}${zlotych(w.kwota)}</i></button>`;
const historia = (m) => {
  const h = m.kasa.historia, lista = m.calaHistoria ? h : h.slice(0, NA_POCZATEK);
  return `<section class="karta"><div class="tytul"><h2>Ostatnie wpisy</h2>${h.length > NA_POCZATEK ? `<button class="tekstowy" data-akcja="calaHistoria">${m.calaHistoria ? 'Zwiń' : `Wszystkie (${h.length})`}</button>` : ''}</div>${lista.length ? lista.map(wpis).join('') : '<p class="podpis odstep">Jeszcze nic tu nie ma.</p>'}</section>`;
};
const widelki = (x) => (x.od == null ? 'cena do uzupełnienia' : x.od === x.do ? zlotych(x.od) : `${x.od}–${x.do} zł`);
const vinted = (m) => {
  const p = m.polowanie;
  if (!p.lista.length) return '';
  return `<section class="karta polowanie"><h2>Lista na Vinted</h2>${p.lista.map((x) => `<button class="wiersz" data-akcja="upolowane" data-id="${esc(x.nazwa)}" aria-pressed="${!!x.wpis}"><span class="kratka">${ikona('ptaszek')}</span><span class="nazwa">${esc(x.nazwa)}</span><small>${x.wpis ? `kupione za ${zlotych(x.wpis.kwota)}` : widelki(x)}</small></button>`).join('')}
    <p class="podpis">${p.ile ? `Reszta listy to ${p.od === p.do ? zlotych(p.od) : `${p.od}–${p.do} zł`}.${m.ubrania ? ` W budżecie „${esc(m.ubrania.nazwa)}” zostało ${zlotych(m.ubrania.zostalo)}.` : ''}` : 'Wszystko kupione.'}</p></section>`;
};
const pieniadze = (m) => {
  const k = m.kasa;
  return `${naglowek(m, m.data, zlotych(k.zostalo).replace(' zł', '<i> zł</i>'), `zostało z ${zlotych(k.start + k.zarobione)}`, [komorka('Wydane', zlotych(k.wydane)), komorka('Zarobione', zlotych(k.zarobione)), komorka('Na start', zlotych(k.start))])}
  <div class="tresc"><div class="kolumny"><div>${nowyWpis(m)}</div><div>${budzety(m)}</div><div>${historia(m)}${vinted(m)}</div></div></div>`;
};

/* Cele */
const etap = (s, e, i) => {
  const teraz = s.kolejno && i === s.aktualny;
  const koniec = e.koniec ? `Koniec, gdy: ${esc(e.koniec.replace(/^[A-ZĄĆĘŁŃÓŚŹŻ](?=[a-ząćęłńóśźż])/, (l) => l.toLowerCase()))}` : teraz ? 'Warunek ukończenia: do uzupełnienia' : '';
  return `<li class="${teraz ? 'teraz' : ''}"><button class="wiersz etap" data-akcja="etap" data-id="${esc(e.nazwa)}" data-v="${s.id}" aria-pressed="${!!e.zrobione}"><span class="kratka">${ikona('ptaszek')}</span><span class="nazwa"><b>${esc(e.nazwa)}</b>${e.zrobione ? `<small>zrobione ${dataKrotko(e.zrobione)}</small>` : [e.opis, e.stan].filter(Boolean).map((x) => `<small>${esc(x)}</small>`).join('') + (koniec ? `<small>${koniec}</small>` : '')}</span></button></li>`;
};
const sciezka = (s) => `<section class="karta sciezka"><div class="tytul"><h2>${esc(s.nazwa)}</h2><small>${s.ile} z ${s.etapy.length}</small></div>${pasek(100 * s.ile / s.etapy.length)}
  ${s.stan || s.termin || s.tygodniowoH ? `<p class="podpis">${[s.termin && `Termin: ${esc(s.termin)}`, s.stan && !s.ile && `Teraz: ${esc(s.stan)}`, s.tygodniowoH && `cel ${s.tygodniowoH} h tygodniowo`, s.budzet && `na start ${zlotych(s.budzet)}`].filter(Boolean).join(', ')}</p>` : ''}
  <ol>${s.etapy.map((e, i) => etap(s, e, i)).join('')}</ol>${s.rynki.length ? `<p class="podpis">Rynki: ${esc(s.rynki.join(', '))}</p>` : ''}${s.zasada ? `<p class="brak">${esc(s.zasada)}</p>` : ''}</section>`;
const sprawa = (s) => `<div class="sprawa"><button class="wiersz" data-akcja="sprawa" data-id="${esc(s.id)}" aria-pressed="${!!s.zrobione}"><span class="kratka">${ikona('ptaszek')}</span><span class="nazwa">${esc(s.tekst)}</span>${s.zrobione ? `<small>${dataKrotko(s.zrobione)}</small>` : ''}</button>${s.wlasna ? `<button class="okragly" data-akcja="usunSprawe" data-id="${esc(s.id)}" aria-label="Usuń: ${esc(s.tekst)}">${ikona('zamknij')}</button>` : ''}</div>`;
const doZalatwienia = (m, otwarte) => {
  const { otwarte: lista, zalatwione } = m.sprawy;
  return `<section class="karta sprawy"><h2>Do załatwienia</h2>${lista.length ? lista.map(sprawa).join('') : '<p class="podpis odstep">Wszystko załatwione.</p>'}
    <form class="dorzuc" data-formularz="sprawa"><input id="w-sprawa" name="tekst" type="text" maxlength="120" autocomplete="off" aria-label="Nowa sprawa" placeholder="Nowa sprawa"><button class="przycisk">Dodaj</button></form>
    ${zalatwione.length ? `<details data-szczegoly="zalatwione" ${otwarte.has('zalatwione') ? 'open' : ''}><summary>Załatwione (${zalatwione.length})</summary>${zalatwione.map(sprawa).join('')}</details>` : ''}</section>`;
};
const codziennie = (m) => (m.naCoDzien.length ? `<section class="karta"><h2>Po drodze</h2>${m.naCoDzien.map((x) => `<h3>${esc(x.nazwa)}</h3><ul class="zasady">${x.lista.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}</section>` : '');
const cele = (m, otwarte) => {
  const ile = m.sciezki.reduce((n, s) => n + s.ile, 0), razem = m.sciezki.reduce((n, s) => n + s.etapy.length, 0), pol = Math.ceil(m.sciezki.length / 2);
  return `${naglowek(m, 'Ścieżki i sprawy do załatwienia', `${ile}<i> z ${razem}</i>`, 'etapów za Tobą', m.sciezki.map((s) => komorka(esc(s.skrot), `${s.ile} z ${s.etapy.length}`, pasek(100 * s.ile / s.etapy.length))), 'cztery')}
  <div class="tresc"><div class="kolumny cele"><div>${doZalatwienia(m, otwarte)}${codziennie(m)}</div><div>${m.sciezki.slice(0, pol).map(sciezka).join('')}</div><div>${m.sciezki.slice(pol).map(sciezka).join('')}</div></div></div>`;
};

export const ekranKasa = (m, otwarte) => `${nawigacja('kasa')}
<main class="b zakladka kasa">${m.zakladka === 'cele' ? cele(m, otwarte) : pieniadze(m)}</main>`;
