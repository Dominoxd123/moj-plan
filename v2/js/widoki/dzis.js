// Ekran Dziś: góra na całą szerokość, dzień jako pozioma wstęga, zaznaczanie w czterech obszarach.
import { esc, ikona, nawigacja, pasekTygodnia, przelacznikMinimum, przelacznikTreningu, przyciskOpoznienia, pytanieSkory, rutyna, wiersz, wpisy } from './wspolne.js';
import { NAZWY_TYPOW, ileCzasu, tekstDni } from './dzis-model.js';
import { DNI_KROTKIE, naGodzine, zKlucza } from '../silnik/daty.js';

const zamknijPrzycisk = (m) => (m.poraZamykac ? `<button class="zrobione wieczorem" data-akcja="zamykanie" data-k="${m.klucz}">Zamknij dzień</button>` : '');
const teraz = (m) => {
  if (!m.czyDzis || !m.os.length) {
    const staly = m.stalePunkty[0];
    if (!staly && !m.uwaga && !m.poraZamykac) return '';
    return `<div class="chwila">${staly ? `<h2>${esc(staly.co)}</h2>${staly.od ? `<p>o ${naGodzine(staly.od)}, reszta dnia bez godzin</p>` : ''}` : ''}${m.uwaga && !m.poraZamykac ? `<p>${esc(m.uwaga)}</p>` : ''}${zamknijPrzycisk(m)}</div>`;
  }
  if (!m.teraz && !m.nastepne) return '<div class="chwila"><h2>Plan na dziś skończony</h2><p>Śpij dobrze.</p>' + zamknijPrzycisk(m) + '</div>';
  const z = !m.pierwszeDni && !m.poraZamykac && m.teraz?.zadanie;
  return `<div class="chwila"><h2>${m.teraz ? esc(m.teraz.tytul) : 'Jeszcze przed planem'}</h2>
    <p>${m.teraz ? `do ${m.teraz.koniec}, jeszcze ${ileCzasu(m.zostalo)}` : `Start o ${m.nastepne.godzina}`}</p>
    ${m.teraz ? `<span class="pasek"><i style="width:${Math.round(100 * (m.minuta - m.teraz.od) / m.teraz.dl)}%"></i></span>` : ''}
    ${m.dojazd ? `<p class="wyjscie">${ikona('autobus')}<span>Wyjście o ${m.dojazd.godzina}, za <b>${ileCzasu(m.doWyjscia)}</b></span></p>` : ''}
    ${z ? `<button class="zrobione" data-akcja="zrob" data-id="${esc(z.id)}" aria-pressed="${z.zrobione}">${ikona('ptaszek')}<span>Zrobione</span></button>` : ''}${zamknijPrzycisk(m)}</div>`;
};

const scena = (m) => {
  const { metry, cel, brakuje } = m.droga;
  return `<section class="scena"><div class="obraz"><div data-gora></div><span class="cien"></span>
      <div class="powitanie"><h1>${m.czyDzis ? `${m.powitanie}${m.imie ? `, ${esc(m.imie)}` : ''}` : m.przyszly ? 'Plan na ten dzień' : 'Tak było'}</h1><p>${m.data}</p></div>
      <button class="okragly tylko-telefon" data-akcja="ustawienia" aria-label="Ustawienia">${ikona('ustawienia')}</button>
      <div class="wynik"><p class="procent">${m.procent}<i>%</i></p><p>${m.ileZrobione} z ${m.razem}${m.czyDzis ? ' na dziś' : ''}</p></div>
      ${teraz(m)}</div>
    <div class="pod-gora">
      <p class="metry"><span>Teraz <b>${metry} m</b></span><span>${cel ? `${cel.nazwa} <b>${cel.metry} m</b>, jeszcze ${brakuje} m` : 'Wszystkie szczyty zdobyte'}</span></p>
      <ul class="paski">${m.obszary.map((o) => `<li class="${o.czesc === 1 ? 'pelny' : ''}"><span>${o.nazwa}</span><b>${o.czesc == null ? 'wkrótce' : `${Math.round(o.czesc * 100)}%`}</b><span class="pasek"><i style="width:${Math.round((o.czesc || 0) * 100)}%"></i></span></li>`).join('')}</ul>
      <div class="fakty"><dl><div><dt>Seria</dt><dd>${tekstDni(m.seria)}</dd></div>${m.licznik ? `<div><dt>${esc(m.licznik.nazwa)}</dt><dd>${m.licznik.dni}</dd></div>` : ''}</dl>
        <button class="przycisk na-scenie" data-akcja="ciezko">Jest ciężko</button></div>
    </div></section>`;
};

// Do południa można jeszcze uzupełnić wczoraj.
const zaproszenie = (m) => {
  if (m.synchro) return `<section class="karta zaproszenie"><div><h2>${m.synchro.wygasla ? 'Zaloguj się ponownie' : 'Wpisy czekają na wysłanie'}</h2><p class="podpis">${m.synchro.wygasla ? 'Telefon i laptop przestały się łączyć. Wpisy są bezpieczne na tym urządzeniu.' : 'Od ponad dwóch dni nie mogę połączyć się z bazą. Wpisy są bezpieczne na tym urządzeniu.'}</p></div><button class="przycisk glowny" data-akcja="${m.synchro.wygasla ? 'laczenie' : 'ustawienia'}">${m.synchro.wygasla ? 'Zaloguj się' : 'Sprawdź'}</button></section>`;
  if (m.wczoraj) return `<section class="karta zaproszenie"><div><h2>Wczoraj czeka na zamknięcie</h2><p class="podpis">Do południa. Zgadnę za Ciebie, Ty tylko poprawisz.</p></div><button class="przycisk glowny" data-akcja="zamykanie" data-k="${m.wczoraj}">Uzupełnij wczoraj</button></section>`;
  if (m.raport) return `<section class="karta zaproszenie"><div><h2>Raport tygodnia gotowy</h2><p class="podpis">Co wyszło, co zmienić i jedno pytanie.</p></div><button class="przycisk glowny" data-akcja="raport" data-v="${m.raport}">Zobacz raport</button></section>`;
  return '';
};
const stopkaDnia = (m) => {
  if (m.przyszly || m.poraZamykac) return '';
  return `<section class="karta zaproszenie"><div><h2>${m.zamkniety ? 'Dzień zamknięty' : 'Koniec dnia'}</h2><p class="podpis">${m.zamkniety ? `${m.procent}% planu, ${m.metryDnia} m na szlaku.` : m.czyDzis ? `Najlepiej o ${m.pora}. Zajmie pół minuty.` : 'Możesz go jeszcze zamknąć.'}</p></div>
    <button class="przycisk" data-akcja="zamykanie" data-k="${m.klucz}">${m.zamkniety ? 'Popraw' : 'Zamknij dzień'}</button></section>`;
};

// Krótki blok na wstędze mieści jedno słowo: „Basen: skoki” → „Basen”, „Konsultacje: chemia” → „Chemia”.
const naWstedze = (b) => {
  const [przed, po] = b.tytul.split(': ');
  if (b.dl >= 120 || !po) return b.tytul;
  return przed.length <= 8 ? przed : po[0].toUpperCase() + po.slice(1);
};
const wstega = (m) => {
  if (!m.os.length) return '';
  const od = m.os[0].od, doo = m.os.at(-1).do, zakres = doo - od;
  const x = (min) => `${(100 * (min - od) / zakres).toFixed(3)}%`;
  const godziny = [];
  for (let g = Math.ceil(od / 60); g * 60 < doo; g += 1) godziny.push(g);
  return `<section class="wstega"><div class="tytul"><h2>Twój dzień</h2>${przyciskOpoznienia(m)}</div>
    <div class="tasma"><div class="bloki-dnia">${m.os.map((b) => `<span class="blok ${b.typ} ${b.kiedy}" data-blok="${b.id}" title="${b.godzina}–${b.koniec} ${esc(b.co)}" style="left:${x(b.od)};width:${(100 * b.dl / zakres).toFixed(3)}%">${b.dl >= 60 && b.typ !== 'dojazd' ? `<b>${esc(naWstedze(b))}</b>` : ''}</span>`).join('')}
      ${m.minuta >= od && m.minuta < doo ? `<i class="igla" style="left:${x(m.minuta)}"><b>${m.godzina}</b></i>` : ''}</div>
      <div class="godziny" aria-hidden="true">${godziny.map((g) => `<span class="${g % 3 ? 'gesta' : ''}" style="left:${x(g * 60)}">${g}</span>`).join('')}</div></div>
    <p class="legenda">${['stale', 'dojazd', 'elastyczne', 'posilek', 'rutyna', 'zapas', 'wolne'].map((t) => `<span><i class="blok ${t}"></i>${NAZWY_TYPOW[t]}</span>`).join('')}</p></section>`;
};

const lista = (l) => `<ol class="dalej">${l.map((b) => `<li class="${b.typ} ${b.kiedy}"><time>${b.godzina}</time><i class="blok ${b.typ}"></i><span><b>${esc(b.tytul)}</b>${b.opis ? `<small>${esc(b.opis)}</small>` : ''}</span><small>${ileCzasu(b.dl)}</small></li>`).join('')}</ol>`;
const dalej = (m, otwarte) => {
  if (!m.os.length) {
    const zrobione = m.bloki.filter((z) => z.zrobione).length;
    return `${m.bloki.length ? `<section class="karta wybierz"><div class="tytul"><h2>Wybierz ${m.celBlokow} bloki</h2><span class="kropki" role="img" aria-label="${zrobione} z ${m.celBlokow}">${Array.from({ length: m.celBlokow }, (_, i) => `<i class="${i < zrobione ? 'pelna' : ''}"></i>`).join('')}</span></div><p class="podpis">${zrobione > m.najwyzejBlokow ? 'Wystarczy na dziś. Odpocznij.' : `W dowolnej kolejności, najwyżej ${m.najwyzejBlokow}.`}</p><div class="kafle">${m.bloki.map((z) => `<button data-akcja="zrob" data-id="${esc(z.id)}" aria-pressed="${z.zrobione}" ${m.przyszly ? 'disabled' : ''}><span>${esc(z.nazwa)}</span><small>${z.min} min</small></button>`).join('')}</div></section>` : ''}`;
  }
  const przed = m.os.filter((b) => b.kiedy === 'bedzie'), blisko = przed.slice(0, 5), reszta = przed.slice(5);
  const byly = m.os.filter((b) => b.kiedy === 'bylo');
  return `<section class="karta"><h2>${m.czyDzis && przed.length ? 'Co dalej' : 'Plan dnia'}</h2>${przed.length ? lista(blisko) : lista(byly)}
    ${reszta.length ? `<details data-szczegoly="reszta" ${otwarte.has('reszta') ? 'open' : ''}><summary>Reszta dnia, ${reszta.length} punktów</summary>${lista(reszta)}</details>` : ''}</section>`;
};

const obszary = (m) => {
  const blokada = m.przyszly;
  if (m.pierwszeDni) {
    return `<section class="karta trzy"><h2>Dziś tylko trzy rzeczy</h2><p class="podpis">Pierwszy tydzień jest celowo lekki. Zaliczone dni: ${m.zaliczoneWstep} z 7, po 5 dojdzie reszta.</p><div class="rzeczy">${m.obszary.flatMap((o) => o.zadania).map((z) => wiersz(z, '', { blokada })).join('')}</div></section>`;
  }
  return `<section class="karta obszary"><h2>${m.tylkoMinimum ? 'Dziś wystarczy minimum' : 'Do zaznaczenia'}</h2><div>${m.obszary.filter((o) => o.zadania.length).map((o) => `<div><h3>${o.nazwa}<small>${o.zadania.filter((z) => z.zrobione).length} z ${o.zadania.length}</small></h3>${o.zadania.map((z) => wiersz(z, z.minimum && !m.tylkoMinimum ? 'minimum' : '', { blokada })).join('')}</div>`).join('')}</div></section>`;
};

const sloik = (m) => {
  const p = m.propozycje[0], ostatni = m.sloik.at(-1);
  return `<section class="karta sloik"><div class="tytul"><h2>Słoik</h2>${m.sloik.length ? `<button class="tekstowy" data-akcja="sloik">Wszystkie (${m.sloik.length})</button>` : ''}</div>
    ${p ? `<div class="propozycja"><p>${esc(p.tekst)}</p><span><button class="przycisk" data-akcja="fakt" data-id="${p.fakt}">Wrzuć</button><button class="przycisk cichy" data-akcja="pomin" data-id="${p.fakt}">Pomiń</button></span></div>`
    : `<p class="podpis">${ostatni ? `Ostatnio: ${esc(ostatni.tekst)}` : 'Wrzucaj tu rzeczy, które były trudne, a i tak się udały. Przydadzą się w gorszy dzień.'}</p>`}
    <form class="dorzuc" data-formularz="sloik"><input id="w-sloik" name="tekst" type="text" maxlength="160" autocomplete="off" aria-label="Co było trudne" placeholder="Co było trudne?"><button class="przycisk">Wrzuć</button></form></section>`;
};

const krotkiDzien = (k) => { const d = zKlucza(k); return `${DNI_KROTKIE[d.getDay()].toLowerCase()} ${d.getDate()}`; };
const lekcje = (l, otwarte) => (!l ? '' : `<details class="kroki lekcje" data-szczegoly="lekcje" ${otwarte.has('lekcje') ? 'open' : ''}><summary><span><small>${l.kiedy}, ${l.od}–${l.do}</small><b>${l.teraz ? `Teraz: ${esc(l.teraz.przedmiot)}` : l.nastepna ? `${l.lista[0].od === l.nastepna.od ? 'Na początek' : 'Następna'}: ${esc(l.nastepna.przedmiot)}` : 'Lekcje'}</b>${l.teraz ? `<small>do ${l.teraz.do}${l.nastepna ? `, potem: ${esc(l.nastepna.przedmiot)}` : ', potem koniec'}</small>` : ''}</span>${ikona('strzalka')}</summary>
    <ol>${l.lista.map((x) => `<li class="${x.kiedy}"><time>${x.od}</time><span>${esc(x.przedmiot)}</span></li>`).join('')}</ol></details>`);
const szkola = (m, otwarte) => {
  if (!m.sprawdziany) return '';
  const nauka = (s) => (!s.nauka ? '' : s.nauka.length ? `Nauka: ${s.nauka.map(krotkiDzien).join(', ')}` : 'Przed tym dniem nie ma już bloku nauki w planie.');
  return `<section class="karta sprawdziany"><div class="tytul"><h2>Szkoła</h2><button class="przycisk" data-akcja="sprawdzian">Dodaj sprawdzian</button></div>${lekcje(m.lekcje, otwarte)}
    ${m.sprawdziany.length ? m.sprawdziany.map((s) => `<button class="termin" data-akcja="sprawdzian" data-id="${s.id}"><span><b>${esc(s.przedmiot)}</b><small>${s.nazwaRodzaju}, ${s.dzien}${s.temat ? `: ${esc(s.temat)}` : ''}</small>${nauka(s) ? `<small>${nauka(s)}</small>` : ''}</span><i>${s.za}</i></button>`).join('')
    : '<p class="podpis">Dodaj kartkówkę albo sprawdzian, a nauka w planie sama się do nich ustawi.</p>'}</section>`;
};

const przelaczniki = (m) => {
  const p = przelacznikTreningu(m) + przelacznikMinimum(m);
  return p && `<section class="karta przelaczniki">${p}</section>`;
};

export const ekranDzis = (m, otwarte) => `${nawigacja()}
<main class="b">${scena(m)}
  <div class="tresc">${zaproszenie(m)}${m.pierwszeDni ? obszary(m) : ''}<section class="tydzien-pole">${pasekTygodnia(m)}</section>
  ${wstega(m)}
  <div class="kolumny ${m.pierwszeDni ? 'dwie' : ''}"><div>${dalej(m, otwarte)}${szkola(m, otwarte)}${przelaczniki(m)}${stopkaDnia(m)}</div>${m.pierwszeDni ? '' : `<div class="najpierw">${obszary(m)}</div>`}
    <div><section class="karta"><h2>Rutyny na ${m.czyDzis ? 'dziś' : 'ten dzień'}</h2>${rutyna(m.rano, otwarte.has('rano'))}${rutyna(m.wieczor, otwarte.has('wieczor'))}${m.pytanieSkory ? pytanieSkory() : ''}</section>
    ${m.przyszly ? '' : `<section class="karta" data-szybkie tabindex="-1"><h2>Szybkie wpisy</h2>${m.pierwszeDni ? '<p class="podpis">Nieobowiązkowe, nie liczą się do planu. Z nich powstają wykresy i wnioski.</p>' : ''}${wpisy(m)}</section>`}${sloik(m)}</div></div></div>
</main>`;

export const ekranStartowy = (maWpisy) => `<main class="start"><div class="start-gora" data-gora></div><div class="start-tresc"><h1>Wgraj swój plan</h1>
  <p>Aplikacja jest jeszcze pusta. Wybierz plik <b>dane.json</b>. Zostanie tylko na tym urządzeniu, nigdzie go nie wysyłam.</p>
  ${maWpisy ? '<p class="podpis">Twoje wpisy ze starej wersji są już przeniesione.</p>' : ''}
  <label class="przycisk glowny duzy">Wybierz plik<input class="plik" type="file" accept="application/json,.json"></label><p class="blad" role="alert"></p>
  <details class="pomoc"><summary>Jak przenieść plik na iPhone’a?</summary><ol><li>Na Macu kliknij plik prawym przyciskiem i wybierz Udostępnij, potem AirDrop.</li><li>Na iPhonie wybierz „Zapisz w Plikach”.</li><li>Wróć tutaj, stuknij „Wybierz plik” i wskaż dane.json.</li></ol></details></div></main>`;
