// Zakładka Wygląd: rutyny, trening, półka z kosmetykami i zdjęcia.
import { esc, ikona, krokiRutyny, nawigacja, pasek, pasekTygodnia, pytanieSkory, segment } from './wspolne.js';
import { MIESIACE, zKlucza } from '../silnik/daty.js';
import { odmiana, pokazLiczbe } from '../silnik/liczby.js';
import { opisWyniku } from '../silnik/cwiczenia.js';

const WIDOKI = [['rutyny', 'Rutyny'], ['trening', 'Trening'], ['polka', 'Półka'], ['zdjecia', 'Zdjęcia']];
const wielka = (t) => t.replace(/^./, (l) => l.toUpperCase());
const bezNawiasu = (t) => t.replace(/\s*\(.*?\)/g, '');
export const dataKrotko = (k) => { const d = zKlucza(k); return `${d.getDate()} ${MIESIACE[d.getMonth()]}`; };
const zdjec = (n) => `${n} ${odmiana(n, 'zdjęcie', 'zdjęcia', 'zdjęć')}`;
const komorka = (nazwa, wartosc, dodatek = '') => `<li><span>${nazwa}</span><b>${wartosc}</b>${dodatek}</li>`;

const naglowek = (m, { duza, tekst = true, opis, komorki }) => `<section class="scena plaska"><div class="powitanie"><h1>Wygląd</h1><p>${['polka', 'zdjecia'].includes(m.zakladka) ? { polka: 'Kosmetyki i akcesoria', zdjecia: 'Tylko na tym urządzeniu' }[m.zakladka] : m.data}</p></div>${segment('widokWygladu', 'Widok', WIDOKI, m.zakladka, 'na-scenie')}
  <div class="licznik"><p class="duza ${tekst ? 'tekst' : ''}">${duza}</p><p>${opis}</p></div><ul class="makro">${komorki.join('')}</ul></section>`;

/* Rutyny */
const kartaRutyny = (m, r, tytul) => `<section class="karta rutyna-dnia ${r.id === 'wieczor' && m.wieczorNajpierw ? 'pierwsza' : ''}"><div class="tytul"><h2>${tytul}</h2><button class="przycisk zrobione-cale" data-akcja="zrob" data-id="${r.id}" aria-pressed="${!!m.zrobione[r.id]}" ${m.przyszly ? 'disabled' : ''}><span class="kratka">${ikona('ptaszek')}</span>${m.zrobione[r.id] ? 'Zrobione' : 'Odhacz całą'}</button></div>
  ${r.id === 'wieczor' && m.pytanie ? pytanieSkory() : ''}<div class="kroki">${krokiRutyny(m.czyDzis ? r : { ...r, dodatkowo: [] })}${!m.czyDzis && r.dodatkowo?.length ? `<p class="dodatkowo">Tego dnia też: ${esc(r.dodatkowo.join(', ').toLowerCase())}</p>` : ''}</div>
  ${r.id === 'wieczor' && m.skora.coDrugi ? `<div class="brak"><p>${m.skora.znowu ? '<b>Drugi raz z rzędu.</b> ' : ''}${esc(m.stop)}</p><button class="przycisk" data-akcja="skora" data-v="wroc">Wróć do każdego treningu</button></div>` : ''}</section>`;
const tydzienCaly = (m) => `<section class="karta caly-tydzien"><h2>Cały tydzień</h2><table class="tydzien-rutyn"><thead><tr><th>Dzień</th><th>Włosy rano</th><th>Włosy wieczorem</th><th>Twarz wieczorem</th></tr></thead><tbody>${m.tydzien.map((d) => `<tr class="${d.klucz === m.klucz ? 'ten' : ''}"><th scope="row">${d.dzien}</th><td data-co="Rano">${esc(d.rano)}</td><td data-co="Wieczorem">${esc(d.wieczor)}${d.dodatkowo.length ? `<small>${esc(d.dodatkowo.join(', '))}</small>` : ''}</td><td data-co="Twarz">${esc(d.twarz)}</td></tr>`).join('')}</tbody></table></section>`;
const rutyny = (m) => `${naglowek(m, {
  duza: esc(wielka(bezNawiasu(m.wieczor.wlosy))), opis: `włosy ${m.czyDzis ? 'dziś' : 'tego dnia'} wieczorem`,
  komorki: [komorka('Włosy rano', esc(m.rano.wlosy.split(':')[0])), komorka('Twarz', esc(m.wieczor.twarz)), komorka('Dodatkowo', m.wieczor.dodatkowo.length ? esc(m.wieczor.dodatkowo.join(', ').toLowerCase()) : 'nic')],
})}<div class="tresc"><section class="tydzien-pole">${pasekTygodnia({ tydzien: m.pasek })}</section><div class="kolumny">
  <div>${kartaRutyny(m, m.rano, m.czyDzis ? 'Dziś rano' : 'Rano')}</div><div class="${m.wieczorNajpierw ? 'najpierw' : ''}">${kartaRutyny(m, m.wieczor, m.czyDzis ? 'Dziś wieczorem' : 'Wieczorem')}</div>
  <div><section class="karta w-ciagu-dnia"><h2>W ciągu dnia i co jakiś czas</h2><dl>${m.wCiaguDnia.map((x) => `<div><dt>${x.nazwa}</dt><dd>${esc(x.tekst)}${x.dopisek ? `<small>${esc(x.dopisek)}</small>` : ''}</dd></div>`).join('')}</dl></section></div></div>${tydzienCaly(m)}</div>`;

/* Trening */
const seria = (m, c, x, i, wybrana) => `<button class="seria ${wybrana ? 'wybrana' : ''}" data-akcja="seria" data-id="${esc(c.nazwa)}" data-v="${i}" aria-pressed="${x != null}" aria-label="${esc(`${c.nazwa}, seria ${i + 1}${x == null ? '' : typeof x === 'number' ? `, ${x} ${c.zakres.jednostka}` : ', zrobiona'}`)}" ${m.przyszly ? 'disabled' : ''}>${x == null ? i + 1 : typeof x === 'number' ? `<b>${x}</b>` : ikona('ptaszek')}</button>`;
const cwiczenie = (m, c, nr) => {
  const e = m.trening.edytowana, i = e?.nazwa === c.nazwa && c.serie[e.i] != null ? e.i : -1, x = c.serie[i];
  return `<li class="cwiczenie ${c.zrobione === c.serie.length ? 'cale' : ''}"><div class="co"><b>${esc(c.nazwa)}</b><span>${esc(c.tekst)}</span></div>
    <p class="podpis">${c.ostatni ? `Ostatnio ${opisWyniku(c.ostatni)}${c.zakres.jednostka === 's' ? ' s' : ''}, ${dataKrotko(c.ostatni.klucz)}` : c.zrobione ? 'Pierwszy raz, następnym zobaczysz tu ten wynik' : 'Pierwszy raz: wpisz, ile wyszło'}</p>
    <div class="serie">${c.serie.map((s, j) => seria(m, c, s, j, j === i)).join('')}${c.ciezar ? `<label class="ciezar"><span class="wejscie"><input id="w-kg-${nr}" type="text" inputmode="decimal" autocomplete="off" data-kg="${esc(c.nazwa)}" value="${c.kg == null ? '' : pokazLiczbe(c.kg, 2)}" placeholder="–" aria-label="${esc(`${c.nazwa}, ciężar hantla`)}" ${m.przyszly ? 'disabled' : ''}><i>kg</i></span></label>` : ''}</div>
    ${i >= 0 ? `<div class="poprawka"><span>Seria ${i + 1}</span><button class="okragly" data-akcja="powtorzenia" data-v="-1" aria-label="Mniej">−</button><span class="wejscie"><input id="w-powt" type="text" inputmode="numeric" autocomplete="off" data-powt value="${typeof x === 'number' ? x : ''}" placeholder="ile?" aria-label="Wynik serii ${i + 1}"><i>${c.zakres.jednostka}</i></span><button class="okragly" data-akcja="powtorzenia" data-v="1" aria-label="Więcej">+</button><button class="tekstowy" data-akcja="cofnijSerie">Cofnij</button></div>` : ''}
    ${c.rada ? `<p class="rada ${c.rada.gotowe ? 'gotowe-dolozyc' : ''}">${esc(c.rada.tekst)}</p>` : ''}${c.uwaga ? `<p class="podpis">${esc(c.uwaga)}</p>` : ''}</li>`;
};
const kartaSesji = (m) => {
  const t = m.trening, s = t.sesja;
  if (!s) return '';
  return `<section class="karta sesja">${t.sesje.length > 1 ? segment('sesja', 'Sesja', t.sesje, t.wybrana) : `<h2>${esc(s.nazwa)}</h2>`}<p class="podpis">${wielka(t.kiedy(s))}. ${s.uwaga ? esc(s.uwaga) : ''}</p>
    ${t.rozgrzewka ? `<p class="rozgrzewka"><b>Rozgrzewka</b> ${esc(t.rozgrzewka)}</p>` : ''}<ol class="cwiczenia">${s.cwiczenia.map((c, i) => cwiczenie(m, c, i)).join('')}</ol>
    ${t.progresja ? `<p class="podpis progresja">${esc(t.progresja)}</p>` : ''}<button class="przycisk duzy zrobione-cale" data-akcja="zrob" data-id="${t.id}" aria-pressed="${t.zrobiony}" ${m.przyszly ? 'disabled' : ''}><span class="kratka">${ikona('ptaszek')}</span>${t.zrobiony ? 'Trening zrobiony' : 'Odhacz trening'}</button></section>`;
};
const wynikRekordu = (r) => (r.najlepszy ? `${pokazLiczbe(r.najlepszy.wartosc, r.miejsca)} <small>${r.jednostka}</small>` : '<small>do uzupełnienia</small>');
const boczne = (m) => {
  const t = m.trening, mob = t.mobilnosc, k = t.klubOpis;
  return `<section class="karta"><h2>Rekordy</h2><div class="rekordy">${t.rekordy.map((r) => `<button class="termin" data-akcja="rekord" data-id="${esc(r.nazwa)}"><span><b>${esc(wielka(bezNawiasu(r.nazwa.replace(/\s*max$/i, ''))))}</b><small>${r.najlepszy?.data ? `${dataKrotko(r.najlepszy.data)}${r.poprawa ? `, ${r.powt ? '+' : '−'}${pokazLiczbe(r.poprawa, 2)} ${r.jednostka}` : ''}` : r.najlepszy ? 'na start' : 'wpisz pierwszy wynik'}</small></span><i>${wynikRekordu(r)}</i></button>`).join('')}</div></section>
  ${t.klubDni.length ? `<section class="karta w-ciagu-dnia"><h2>W klubie</h2><p class="podpis">${esc(k.godziny || '')}</p><dl>${t.klubDni.map((d) => `<div class="${d.dzis ? 'ten' : ''}"><dt>${wielka(d.dzien)}</dt><dd>${esc(d.co)}</dd></div>`).join('')}${k.sobota ? `<div><dt>Sobota</dt><dd>${esc(k.sobota)}</dd></div>` : ''}</dl>${k.zasada ? `<p class="podpis">${esc(k.zasada)}</p>` : ''}</section>` : ''}
  ${mob ? `<section class="karta"><h2>Mobilność, ${mob.min} min</h2><ul class="zasady">${mob.cwiczenia.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>${t.nordic ? `<p class="podpis odstep">${esc(t.nordic.uwaga)}</p>` : ''}</section>` : ''}`;
};
const trening = (m) => {
  const t = m.trening, s = t.sesja, plan = t.sesje.find(([id]) => id === t.planowana)?.[1];
  const nastepna = t.nastepna ? `${plan ? 'następny' : 'najbliższy'} w domu: ${esc(t.nastepna.nazwa)}, ${t.nastepna.data}` : '';
  return `${naglowek(m, {
    duza: plan ? esc(plan) : t.klub ? 'Trening w klubie' : 'Bez treningu', opis: plan && t.klub ? `W domu, a potem klub. ${wielka(nastepna)}` : wielka(nastepna),
    komorki: [komorka('Serie', s ? `${s.zrobione} z ${s.razem}` : '–', s ? pasek(100 * s.zrobione / s.razem) : ''), komorka('Ostatni w domu', t.ostatni ? dataKrotko(t.ostatni) : 'jeszcze nie było'), komorka(`Ostatnie ${t.okres} dni`, `${t.ile} ${odmiana(t.ile, 'trening', 'treningi', 'treningów')}`)],
  })}<div class="tresc"><section class="tydzien-pole">${pasekTygodnia({ tydzien: m.pasek })}</section><div class="kolumny trening"><div>${kartaSesji(m)}</div><div>${boczne(m)}</div></div></div>`;
};

/* Półka */
const kosmetyk = (k) => `<button class="termin" data-akcja="kosmetyk" data-id="${esc(k.id)}"><span><b>${esc(k.nazwa)}</b>${k.do ? `<small>${esc(wielka(k.do))}</small>` : ''}${k.uwaga ? `<small>${esc(k.uwaga)}</small>` : ''}${!k.mam && k.cena ? `<small>${esc(k.cena)}</small>` : ''}</span><i>${k.konczySie ? 'kończy się' : ''}${ikona('strzalka')}</i></button>`;
const polka = (m) => {
  const p = m.polka, karta = (tytul, lista, pusto = '', klasa = '') => (lista.length || pusto ? `<section class="karta polka ${klasa}"><h2>${tytul}</h2>${lista.length ? lista.map(kosmetyk).join('') : `<p class="podpis">${pusto}</p>`}</section>` : '');
  const pol = Math.ceil(p.mam.length / 2);
  return `${naglowek(m, {
    duza: p.ileMam, tekst: false, opis: `${odmiana(p.ileMam, 'rzecz', 'rzeczy', 'rzeczy')} na półce`,
    komorki: [komorka('W użyciu', p.ileMam - p.odstawione.length), komorka('Kończy się', p.ileSieKonczy), komorka('Do kupienia', p.doKupienia.length)],
  })}<div class="tresc"><p class="podpis">Stuknij w rzecz, która się kończy, a trafi na listę do kupienia.</p><div class="kolumny polki"><div>${karta('Do kupienia', p.doKupienia, 'Nic nie brakuje.')}${karta('Odstawione', p.odstawione, '', 'odstawione')}</div>${karta('Masz', p.mam.slice(0, pol))}${karta('Masz, cd.', p.mam.slice(pol), '', 'ciag-dalszy')}</div></div>`;
};

/* Zdjęcia */
const dodajPrzycisk = (tekst, glowny) => `<label class="przycisk ${glowny ? 'glowny' : ''}">${tekst}<input class="plik" type="file" accept="image/*" data-zdjecie></label>`;
const porownanie = (m) => `<figure class="porownanie" style="--x:${m.suwak}%" data-suwak><div class="kadr"><img src="${m.lewe.url}" alt="Zdjęcie z ${dataKrotko(m.lewe.data)}" draggable="false"><img class="po" src="${m.prawe.url}" alt="Zdjęcie z ${dataKrotko(m.prawe.data)}" draggable="false"><i></i></div>
  <figcaption><span>${dataKrotko(m.lewe.data)}</span><input type="range" min="0" max="100" value="${m.suwak}" data-suwak-pole aria-label="Porównanie dwóch zdjęć"><span>${dataKrotko(m.prawe.data)}</span></figcaption></figure>`;
const zdjecia = (m) => {
  const k = m.kiedy, wczytane = !!m.zdjecia;
  const miniatury = (m.zdjecia || []).map((z) => `<li><button class="miniatura" data-akcja="wybierzZdjecie" data-id="${z.id}" aria-pressed="${z.id === m.lewe?.id || z.id === m.prawe?.id}"><img src="${z.url}" alt=""><span>${dataKrotko(z.data)}</span></button><button class="tekstowy" data-akcja="usunZdjecie" data-id="${z.id}">Usuń</button></li>`).join('');
  return `${naglowek(m, {
    duza: !wczytane ? '…' : !k ? zdjec(m.ile) : k.pora ? (m.ile ? 'Pora na zdjęcie' : 'Pierwsze zdjęcie') : `Za ${k.za} ${odmiana(k.za, 'dzień', 'dni', 'dni')}`, opis: esc(m.opis),
    komorki: [komorka('Zdjęć', m.ile), komorka('Ostatnie', k?.ostatnie ? dataKrotko(k.ostatnie) : 'jeszcze nie było'), komorka('Następne', k ? (k.pora ? 'dziś' : dataKrotko(k.data)) : '–')],
  })}<div class="tresc"><div class="kolumny zdjecia"><div><section class="karta"><div class="tytul"><h2>${m.ile > 1 ? 'Porównanie' : 'Zdjęcie'}</h2>${dodajPrzycisk('Dodaj zdjęcie', !!k?.pora)}</div>
    ${m.ile > 1 ? porownanie(m) : m.ile ? `<figure class="porownanie"><div class="kadr"><img src="${m.lewe.url}" alt="Zdjęcie z ${dataKrotko(m.lewe.data)}"></div></figure><p class="podpis">Porównanie pojawi się przy drugim zdjęciu.</p>` : '<p class="odstep">Zrób pierwsze zdjęcie, a przy następnym zobaczysz oba obok siebie na jednym suwaku.</p>'}</section></div>
    <div>${m.ile ? `<section class="karta"><h2>Wszystkie</h2>${m.ile > 2 ? `<p class="podpis">Stuknij dwa, które chcesz porównać.</p>` : ''}<ul class="miniatury">${miniatury}</ul></section>` : ''}
    <section class="karta"><h2>Gdzie są zdjęcia</h2><p class="odstep">Tylko na tym urządzeniu. Nie trafiają do internetu ani do pliku z kopią. Jeśli usuniesz aplikację, znikną razem z nią, więc oryginały zostaw w Zdjęciach.</p></section></div></div></div>`;
};

export const ekranWyglad = (m) => `${nawigacja('wyglad')}
<main class="b zakladka wyglad">${{ rutyny, trening, polka, zdjecia }[m.zakladka](m)}</main>`;
