// Okna nad ekranem Dziś. Każde to sam HTML, a stuknięcia obsługuje aplikacja.js.
import { esc, ikona, wiersz } from './wspolne.js';
import { ileCzasu, opisZmiany, podziel, tekstDni } from './dzis-model.js';
import { DNI_KROTKIE, naGodzine, opisDaty, zKlucza, MIESIACE } from '../silnik/daty.js';
import { odmiana, pokazLiczbe } from '../silnik/liczby.js';
import { kwota } from '../silnik/kasa.js';
import { opoznij } from '../silnik/opoznienia.js';
import { roznice } from '../silnik/trening.js';
import { RODZAJE } from '../silnik/nauka.js';
import { ile, nazwaStanu } from './jedzenie.js';

const zamknijKrzyzyk = `<button class="okragly" type="button" data-akcja="schowaj" aria-label="Zamknij okno">${ikona('zamknij')}</button>`;
const naglowek = (tytul, podpis = '') => `<header><div><h2>${tytul}</h2>${podpis ? `<p class="podpis">${podpis}</p>` : ''}</div>${zamknijKrzyzyk}</header>`;
export const krotkaData = (k) => { const d = zKlucza(k); return `${d.getDate()} ${MIESIACE[d.getMonth()]}`; };

const listaZmian = (zmiany) => (zmiany.length ? `<ul class="zmiany">${zmiany.map(opisZmiany).map((z) => `<li class="${z.jest === 'wypada' || z.jest === 'znika' ? 'znika' : ''}"><span>${esc(z.co)}${z.dopisek ? `<small>${esc(z.dopisek)}</small>` : ''}</span><span><s>${z.bylo}</s><b>${z.jest}</b></span></li>`).join('')}</ul>` : '');

// Podgląd odświeża się osobno, żeby nie zamykać wybierania godziny.
export function podgladTreningu({ os, proba }) {
  if (!proba) return '<p class="podpis">Wpisz godziny albo dodaj trening bez godziny.</p>';
  if (proba.problem === 'kolizja') return `<p class="brak">O tej porze masz w planie: ${esc(podziel(proba.blok.co)[0])} (${naGodzine(proba.blok.od)}–${naGodzine(proba.blok.do)}). Zmień godzinę albo dodaj trening bez godziny.</p>`;
  if (proba.problem) return `<p class="brak">${esc(proba.problem)}</p>`;
  if (!os.length) return '<p class="podpis">Ten dzień nie ma godzin, więc trening będzie po prostu na górze.</p>';
  const dojazd = proba.os.filter((b) => b.id.startsWith('dt-') && b.typ === 'dojazd');
  return `${dojazd.length ? `<p class="podpis">Z dojazdem od ${naGodzine(dojazd[0].od)} do ${naGodzine(dojazd.at(-1).do)}.</p>` : ''}${listaZmian(roznice(os, proba.os))}`;
}
export const oknoTreningu = (o) => `${naglowek('Dodatkowy trening', 'Trening w domu tego dnia wtedy odpada.')}
  <div class="pola">${[['od', 'Od'], ['do', 'Do']].map(([id, n]) => `<label class="pole"><span>${n}</span><span class="wejscie"><input id="w-tr-${id}" type="time" step="300" data-czas="${id}" value="${o[id]}"></span></label>`).join('')}</div>
  <div class="podglad" aria-live="polite">${podgladTreningu(o)}</div>
  <div class="stopka"><button class="przycisk cichy" type="button" data-akcja="treningBezGodziny">Bez godziny</button><button class="przycisk glowny" type="button" data-akcja="dodajTrening" ${o.proba?.problem || !o.proba ? 'disabled' : ''}>Dodaj trening</button></div>`;

export const INNY = 'Inny';
const skrotDaty = (k) => { const d = zKlucza(k); return `${DNI_KROTKIE[d.getDay()]} ${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`; };
export const gotowySprawdzian = (o) => !!(o.przedmiot && (o.przedmiot !== INNY || o.inny.trim()) && o.data);
export const oknoSprawdzianu = (o) => {
  const wybor = (akcja, lista, wybrany) => lista.map(([v, n]) => `<button type="button" data-akcja="${akcja}" data-v="${esc(v)}" aria-pressed="${v === wybrany}">${esc(n)}</button>`).join('');
  return `${naglowek(o.id ? 'Popraw termin' : 'Nowy termin')}
  <div class="wybor maly dwa" role="group" aria-label="Rodzaj">${wybor('rodzajSprawdzianu', Object.entries(RODZAJE).map(([id, r]) => [id, r.nazwa]), o.typ)}</div>
  <div class="wybor maly przedmioty" role="group" aria-label="Przedmiot">${wybor('przedmiot', [...o.przedmioty, INNY].map((p) => [p, p]), o.przedmiot)}</div>
  ${o.przedmiot === INNY && o.inne.length ? `<div class="wybor maly przedmioty inne" role="group" aria-label="Pozostałe przedmioty">${wybor('innyPrzedmiot', o.inne.map((p) => [p, p]), o.inny)}</div>` : ''}
  ${o.przedmiot === INNY ? `<label class="pole"><span>${o.inne.length ? 'Albo wpisz' : 'Jaki przedmiot'}</span><span class="wejscie"><input id="w-sp-inny" type="text" maxlength="40" autocomplete="off" data-wpis="inny" value="${esc(o.inny)}"></span></label>` : ''}
  ${o.terminy.length ? `<div class="terminy"><p class="podpis">Najbliższe lekcje</p><div class="wybor maly cztery" role="group" aria-label="Najbliższe lekcje">${wybor('terminLekcji', o.terminy.map((t) => [t.klucz, skrotDaty(t.klucz)]), o.data)}</div></div>` : ''}
  <label class="pole"><span>${o.terminy.length ? 'Albo inny dzień' : 'Kiedy'}</span><span class="wejscie"><input id="w-sp-data" type="date" min="${o.dzis}" data-wpis="data" value="${o.data}"></span></label>
  <label class="pole"><span>Z czego (nieobowiązkowe)</span><span class="wejscie"><input id="w-sp-temat" type="text" maxlength="80" autocomplete="off" data-wpis="temat" value="${esc(o.temat)}"></span></label>
  <p class="podpis">Sprawdzian dostaje do 3 ostatnich bloków nauki przed terminem, kartkówka jeden.</p>
  <div class="stopka">${o.id ? '<button class="przycisk cichy" type="button" data-akcja="usunSprawdzian">Usuń</button>' : ''}<button class="przycisk glowny" type="button" data-akcja="zapiszSprawdzian" data-zapis ${gotowySprawdzian(o) ? '' : 'disabled'}>Zapisz</button></div>`;
};

export const oknoZamiany = ({ nazwaPory, posilki, wybrany, zPlanu, nazwaZPlanu, zmieniony }) => `${naglowek(nazwaPory, wybrany ? 'Zamiana dotyczy tylko tego dnia.' : 'Dodajesz tylko na ten dzień.')}
  <ul class="zamiany">${posilki.map((p) => `<li><button type="button" data-akcja="wybierzPosilek" data-id="${esc(p.id)}" aria-pressed="${p.id === wybrany}"><span><b>${esc(p.nazwa)}</b><small>${Math.round(p.suma.kcal)} kcal, ${Math.round(p.suma.bialko)} g białka${p.id === zPlanu ? ', z planu' : ''}</small></span>${p.roznica == null || p.id === wybrany ? '' : `<i>${p.roznica > 0 ? '+' : p.roznica < 0 ? '−' : ''}${Math.abs(p.roznica)} kcal</i>`}</button></li>`).join('')}</ul>
  <div class="stopka">${zmieniony ? `<button class="przycisk" type="button" data-akcja="wrocDoPlanu">Wróć do planu${nazwaZPlanu ? `: ${esc(nazwaZPlanu)}` : ''}</button>` : ''}${wybrany ? '<button class="przycisk cichy" type="button" data-akcja="bezPosilku">Nic nie jem</button>' : ''}</div>`;

export const oknoMikro = ({ s, okres, zrodla, podniesie, braki, dawka }) => {
  const najwiecej = zrodla[0]?.wartosc || 1;
  return `${naglowek(s.nazwa, okres)}
  <p class="duza-liczba">${ile(s.ile)} <small>${s.jednostka}, ${s.typ === 'max' ? 'limit' : 'norma'} ${String(s.norma).replace('.', ',')} ${s.jednostka}: ${nazwaStanu(s)}</small></p>
  ${s.komentarz ? `<p>${esc(s.komentarz)}</p>` : ''}
  <section><h3>Skąd masz najwięcej</h3><ul class="zrodla">${zrodla.slice(0, 6).map((z) => `<li><span>${esc(z.produkt)}</span><b>${ile(z.wartosc)} ${s.jednostka}</b><span class="pasek"><i style="width:${Math.round(100 * z.wartosc / najwiecej)}%"></i></span></li>`).join('')}</ul></section>
  ${podniesie.length ? `<section><h3>Co to podniesie</h3><ul class="zrodla">${podniesie.map((z) => `<li><span>${esc(z.produkt)} <small>${esc(z.porcja)}</small></span><b>+${ile(z.wartosc)} ${s.jednostka}</b></li>`).join('')}</ul></section>` : ''}
  ${dawka == null ? '' : `<section><label class="pole"><span>Dawka D3 ustalona z lekarzem</span><span class="wejscie"><input id="w-dawka" type="text" maxlength="60" autocomplete="off" data-dawka value="${esc(dawka)}" placeholder="Puste, dopóki jej nie znasz"></span></label><p class="podpis">Tylko do zapamiętania. Nie dolicza się do sumy.</p></section>`}
  ${braki.length ? `<details class="pomoc"><summary>Do uzupełnienia: ${braki.length} ${odmiana(braki.length, 'produkt', 'produkty', 'produktów')} bez danych</summary><p class="podpis">W danych nie ma dla nich tej wartości, więc liczą się jako zero: ${esc(braki.join(', '))}.</p></details>` : ''}`;
};

export function oknoOpoznienia({ os, minuta, ile }) {
  const po = ile && opoznij(os, { teraz: minuta, ile }), przed = po?.przed;
  return `${naglowek('Ile masz opóźnienia?')}
    <div class="wybor">${[15, 30, 60].map((n) => `<button type="button" data-akcja="ile" data-v="${n}" aria-pressed="${ile === n}">${n} min</button>`).join('')}</div>
    ${!po ? '<p>Najpierw zobaczysz, co się zmieni. Szkoła, treningi w klubie, dojazdy i sen zostają na swoim miejscu.</p>'
    : `${listaZmian(po.zmiany)}
      ${po.brakuje ? `<p class="brak">${przed ? `Przed „${esc(podziel(przed.co)[0])}” (${naGodzine(przed.od)}) brakuje ${ileCzasu(po.brakuje)}. Nie ma już z czego zabrać.` : `Do końca dnia brakuje ${ileCzasu(po.brakuje)}. Sen zostaje bez zmian.`}</p>` : ''}
      ${!po.zmiany.length && !po.brakuje ? '<p>Plan na dziś już się skończył. Nic nie trzeba przesuwać.</p>' : ''}`}
    <div class="stopka"><button class="przycisk cichy" type="button" data-akcja="schowaj">Zostaw, jak jest</button>${po?.zmiany.length ? '<button class="przycisk glowny" type="button" data-akcja="przesun">Przesuń plan</button>' : ''}</div>`;
}

export function oknoZamykania({ klucz, dzis, zadania, proba, tekst, wstep }) {
  const stale = zadania.filter((z) => !z.blok), bloki = zadania.filter((z) => z.blok);
  const rzad = (z) => wiersz(z, '', { akcja: 'popraw' });
  return `${naglowek(klucz === dzis ? 'Zamknij dzień' : 'Uzupełnij dzień', `${opisDaty(klucz)}. ${wstep ? 'Zaznacz, co się udało.' : 'Tak zgaduję z planu. Popraw, co się nie zgadza.'}`)}
    <div class="lista-zamykania ${stale.length > 6 ? 'dwie' : ''}">${stale.map(rzad).join('')}</div>
    ${bloki.length ? `<h3>Bloki</h3><div class="lista-zamykania dwie">${bloki.map(rzad).join('')}</div>` : ''}
    <label class="pole dziennik"><span>Co dziś było trudne, a i tak to zrobiłeś? Możesz pominąć.</span><input id="w-trudne" type="text" maxlength="160" autocomplete="off" value="${esc(tekst)}" placeholder="Jedno zdanie do słoika"></label>
    <div class="stopka"><p class="przymiarka"><b>${proba.procent}%</b><small>+${proba.metry} m${proba.zaliczony ? ', seria zostaje' : ''}</small></p><button class="przycisk glowny" type="button" data-akcja="zatwierdz">Zamknij dzień</button></div>`;
}

export function oknoWyniku({ wynik, droga, seria, propozycje, klucz }) {
  const p = propozycje[0];
  return `<div class="obrazek" data-gora></div>
    <div class="podsumowanie"><h2>+${wynik.metry} m</h2>
    <p>${wynik.procent === 100 ? 'Pełny dzień. Flaga stoi na szczycie.' : wynik.minimum && wynik.procent < 50 ? 'Minimum zrobione. Ciężki dzień też liczy się na szlaku.' : `${opisDaty(klucz).replace(/^./, (l) => l.toUpperCase())}: ${wynik.procent}% planu.`}</p>
    <dl class="fakty-wyniku"><div><dt>Razem</dt><dd>${droga.metry} m</dd></div><div><dt>${droga.cel ? `Cel: ${droga.cel.nazwa}` : 'Szczyty'}</dt><dd>${droga.cel ? `jeszcze ${droga.brakuje} m` : 'wszystkie'}</dd></div><div><dt>Seria</dt><dd>${tekstDni(seria)}</dd></div></dl>
    ${p ? `<div class="propozycja"><p><small>Wrzucić do słoika?</small>${esc(p.tekst)}</p><span><button class="przycisk" type="button" data-akcja="fakt" data-id="${p.fakt}">Wrzuć</button><button class="przycisk cichy" type="button" data-akcja="pomin" data-id="${p.fakt}">Pomiń</button></span></div>` : ''}</div>
    <div class="stopka"><button class="przycisk glowny" type="button" data-akcja="schowaj">Gotowe</button></div>`;
}

export const oknoSzczytu = ({ szczyt, data, dni, nastepny, wSloiku }) => `<div class="obrazek duzy" data-gora></div>
  <div class="podsumowanie szczytowe"><p class="podpis">Szczyt zdobyty</p><h2>${szczyt.nazwa}</h2><p class="wysokosc">${szczyt.metry} m</p>
  <p>${krotkaData(data)}, po ${dni} ${odmiana(dni, 'dniu', 'dniach', 'dniach')} drogi.</p>${nastepny ? `<p class="podpis">Następny: ${nastepny.nazwa}, ${nastepny.metry} m</p>` : '<p class="podpis">To był najwyższy szczyt.</p>'}</div>
  <div class="stopka">${wSloiku ? '' : `<button class="przycisk" type="button" data-akcja="fakt" data-id="szczyt-${szczyt.id}">Wrzuć do słoika</button>`}<button class="przycisk glowny" type="button" data-akcja="schowaj">Idę dalej</button></div>`;

export const oknoCiezko = ({ wygrana, ile, ratunek }) => `${naglowek('Jest ciężko')}
  ${wygrana ? `<figure class="wygrana"><figcaption>To już zrobiłeś</figcaption><blockquote>${esc(wygrana.tekst)}</blockquote><small>${krotkaData(wygrana.data)}</small></figure>` : '<p>Słoik jest jeszcze pusty. Przeczekaj te pięć minut, a będzie co do niego wrzucić.</p>'}
  <div class="odliczanie"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="pelne" cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 60 60)"/></svg><b role="timer">5:00</b></div>
  <p class="po-czasie" role="status">Poczekaj tylko pięć minut.</p>
  ${ratunek.kroki.length ? `<ul class="ratunek">${ratunek.kroki.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>` : ''}
  ${ratunek.pomoc ? `<p class="podpis">${esc(ratunek.pomoc)}</p>` : ''}
  <div class="stopka">${ile > 1 ? '<button class="przycisk cichy" type="button" data-akcja="inna">Inna wygrana</button>' : ''}<button class="przycisk glowny" type="button" data-akcja="schowaj">Już lepiej</button></div>`;

export const oknoSloika = ({ sloik }) => `${naglowek('Słoik', `${sloik.length} ${odmiana(sloik.length, 'wygrana', 'wygrane', 'wygranych')}`)}
  <ul class="wygrane">${[...sloik].reverse().map((w) => `<li><span>${esc(w.tekst)}<small>${krotkaData(w.data)}</small></span><button class="okragly" type="button" data-akcja="wyjmij" data-id="${w.id}" aria-label="Wyjmij ze słoika: ${esc(w.tekst)}">${ikona('zamknij')}</button></li>`).join('')}</ul>`;

// Spokojnie i bez oceniania: to tylko data, a reszta historii zostaje.
export const gotowePotkniecie = (o) => !!(o.data && o.godzina);
export const oknoPotkniecia = (o) => `${naglowek('Zapisz potknięcie', 'Zdarza się. To jeden moment, a nie koniec drogi.')}
  <div class="pola"><label class="pole"><span>Kiedy</span><span class="wejscie"><input id="w-pot-data" type="date" min="${o.od}" max="${o.dzis}" data-wpis="data" value="${o.data}"></span></label>
    <label class="pole"><span>O której</span><span class="wejscie"><input id="w-pot-godzina" type="time" data-wpis="godzina" value="${o.godzina}"></span></label></div>
  <p>Zostaje Twój rekord (${tekstDni(o.rekord)}) i wszystkie dni razem (${tekstDni(o.suma)}). Metry i seria się nie zmieniają, a licznik po prostu rusza od nowa.</p>
  <div class="stopka"><button class="przycisk cichy" type="button" data-akcja="ciezko">Jest ciężko</button><button class="przycisk glowny" type="button" data-akcja="zapiszPotkniecie" data-zapis ${gotowePotkniecie(o) ? '' : 'disabled'}>Zapisz</button></div>`;

const MOTYWY = [['systemowy', 'Jak w systemie'], ['jasny', 'Jasny'], ['ciemny', 'Ciemny']];
export const oknoUstawien = ({ motyw, wstep, pora, komunikat, synchro, razem }) => `${naglowek('Ustawienia')}
  <section><h3>Wygląd</h3><div class="wybor maly">${MOTYWY.map(([id, n]) => `<button type="button" data-akcja="motyw" data-v="${id}" aria-pressed="${motyw === id}">${n}</button>`).join('')}</div></section>
  <section><button class="minimum" type="button" data-akcja="wstep" aria-pressed="${wstep}"><span><b>Pierwsze 7 dni z trzema rzeczami</b><small>Wyłącz, jeśli chcesz od razu cały plan.</small></span><i></i></button></section>
  <section><h3>Przypomnienie</h3><p>Ustaw w telefonie zwykły budzik na ${pora} i nazwij go „Zamknij dzień”.</p></section>
  ${synchro}
  <section><h3>Twoje dane</h3><p class="podpis">${razem ? 'Wpisy są na tym urządzeniu i w Twojej bazie, a zdjęcia tylko tutaj. Kopia dalej się przydaje.' : 'Wpisy są tylko na tym urządzeniu. Co jakiś czas zapisz kopię.'}</p>
    <div class="przyciski"><button class="przycisk" type="button" data-akcja="kopia">Zapisz kopię</button><label class="przycisk">Wgraj plan albo kopię<input class="plik" type="file" accept="application/json,.json"></label></div>
    <p class="blad" role="alert">${esc(komunikat)}</p></section>`;

export const oknoPytania = ({ tytul, tekst, tak }) => `${naglowek(tytul)}<p>${tekst}</p>
  <div class="stopka"><button class="przycisk cichy" type="button" data-akcja="schowaj">Zostaw, jak jest</button><button class="przycisk glowny" type="button" data-akcja="tak">${tak}</button></div>`;

/* Wygląd i pieniądze */
export const oknoKosmetyku = (k) => `${naglowek(esc(k.nazwa), k.do ? esc(k.do.replace(/^./, (l) => l.toUpperCase())) : '')}
  ${k.uwaga ? `<p>${esc(k.uwaga)}</p>` : ''}${k.cena ? `<p><b>Cena:</b> ${esc(k.cena)}</p>` : ''}${k.kupione ? `<p class="podpis">Kupione ${krotkaData(k.kupione)}</p>` : ''}
  ${k.mam ? `<button class="minimum" type="button" data-akcja="kosmetykStan" data-v="konczySie" aria-pressed="${k.konczySie}"><span><b>Kończy się</b><small>Trafi na listę do kupienia.</small></span><i></i></button>` : ''}
  <div class="stopka">${k.mam ? '<button class="przycisk cichy" type="button" data-akcja="kosmetykStan" data-v="skonczylSie">Już nie mam</button>' : ''}${k.mam && !k.konczySie ? '' : '<button class="przycisk glowny" type="button" data-akcja="kosmetykStan" data-v="kupione">Kupione</button>'}</div>`;

export const gotowyRekord = (o) => !!(kwota(o.wartosc) && o.data);
export const oknoRekordu = (o) => `${naglowek(esc(o.nazwa.replace(/\s*max$/i, '').replace(/^./, (l) => l.toUpperCase())), o.najlepszy ? `Najlepszy wynik: ${pokazLiczbe(o.najlepszy.wartosc, o.miejsca)} ${o.jednostka}` : 'Wpisz pierwszy wynik.')}
  <div class="pola"><label class="pole"><span>Wynik</span><span class="wejscie"><input id="w-rek-wartosc" type="text" inputmode="decimal" autocomplete="off" data-wpis="wartosc" value="${esc(o.wartosc)}"><i>${o.jednostka}</i></span></label>
    <label class="pole"><span>Kiedy</span><span class="wejscie"><input id="w-rek-data" type="date" max="${o.dzis}" data-wpis="data" value="${o.data}"></span></label></div>
  ${o.wpisy.length || o.start != null ? `<section><h3>Wszystkie wyniki</h3><ul class="wygrane">${[...o.wpisy].reverse().map((w) => `<li><span>${pokazLiczbe(w.wartosc, o.miejsca)} ${o.jednostka}<small>${krotkaData(w.data)}</small></span><button class="okragly" type="button" data-akcja="usunWynik" data-id="${w.id}" aria-label="Usuń wynik ${pokazLiczbe(w.wartosc, o.miejsca)}">${ikona('zamknij')}</button></li>`).join('')}${o.start != null ? `<li><span>${pokazLiczbe(o.start, o.miejsca)} ${o.jednostka}<small>na start</small></span></li>` : ''}</ul></section>` : ''}
  <div class="stopka"><button class="przycisk glowny" type="button" data-akcja="zapiszRekord" data-zapis ${gotowyRekord(o) ? '' : 'disabled'}>Zapisz wynik</button></div>`;

export const gotowaKwota = (o) => !!(kwota(o.kwota) && o.kategoria && o.data);
export const oknoKwoty = (o) => `${naglowek(o.id ? 'Popraw wpis' : esc(o.co), o.id ? '' : 'Za ile kupione?')}
  <div class="pola"><label class="pole"><span>Kwota</span><span class="wejscie"><input id="w-kw-kwota" type="text" inputmode="decimal" autocomplete="off" data-wpis="kwota" value="${esc(o.kwota)}"><i>zł</i></span></label>
    <label class="pole"><span>Kiedy</span><span class="wejscie"><input id="w-kw-data" type="date" max="${o.dzis}" data-wpis="data" value="${o.data}"></span></label></div>
  <label class="pole"><span>${o.typ === 'zarobek' ? 'Za co' : 'Na co'} (nieobowiązkowe)</span><span class="wejscie"><input id="w-kw-co" type="text" maxlength="80" autocomplete="off" data-wpis="co" value="${esc(o.co)}"></span></label>
  <div class="wybor maly przedmioty" role="group" aria-label="Kategoria">${o.kategorie.map((x) => `<button type="button" data-akcja="kategoriaKwoty" data-v="${esc(x)}" aria-pressed="${x === o.kategoria}">${esc(x)}</button>`).join('')}</div>
  <div class="stopka">${o.id ? '<button class="przycisk cichy" type="button" data-akcja="usunKwote">Usuń</button>' : ''}<button class="przycisk glowny" type="button" data-akcja="zapiszKwote" data-zapis ${gotowaKwota(o) ? '' : 'disabled'}>Zapisz</button></div>`;
