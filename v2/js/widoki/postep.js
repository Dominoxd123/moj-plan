// Zakładka Postęp: droga ze szczytami, wykresy z wnioskami i raport tygodnia.
import { esc, ikona, nawigacja, pasek, segment } from './wspolne.js';
import { ZAKRESY } from './postep-model.js';
import { tekstDni } from './dzis-model.js';
import { dataKrotko } from './wyglad.js';
import { profilDrogi } from './profil.js';
import { punktyILinia, skala, slupki } from './wykresy.js';
import { DNI_KROTKIE, MIESIACE, opisDaty, zKlucza } from '../silnik/daty.js';
import { odmiana, pokazLiczbe } from '../silnik/liczby.js';
import { pisz } from '../silnik/raport.js';

const WIDOKI = [['droga', 'Droga'], ['wykresy', 'Wykresy'], ['raport', 'Raport']];
const MIES = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const komorka = (nazwa, wartosc) => `<li><span>${nazwa}</span><b>${wartosc}</b></li>`;
const naglowek = (m, { tytul = 'Postęp', podpis, duza, opis, komorki, pod = '' }) => `<section class="scena plaska"><div class="powitanie"><h1>${tytul}</h1><p>${podpis}</p></div>${segment('widokPostepu', 'Widok', WIDOKI, m.zakladka, 'na-scenie')}
  <div class="licznik"><p class="duza">${duza}</p><p>${opis}</p></div><ul class="makro">${komorki.join('')}</ul>${pod}</section>`;
const ze = (n) => `z ${n} ${odmiana(n, 'dnia', 'dni', 'dni')}`;
// Od pięciu cyfr liczba bez odstępu jest nieczytelna.
const tysiace = (n) => (n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'));
const jeszczeNic = (m, tekst) => `<div class="tresc"><section class="karta zaproszenie"><div><h2>Jeszcze nic do pokazania</h2><p class="podpis">${tekst}</p></div><button class="przycisk glowny" data-akcja="ekran" data-id="dzis">Przejdź do Dziś</button></section></div>`;

/* Droga */
const licznik = (l, otwarte) => {
  if (!l) return '';
  const doProgu = l.prog ? l.prog - l.dni : 0;
  return `<section class="karta bez-przerwy"><h2>${esc(l.nazwa)}</h2>
    <p class="wielka"><b>${l.dni}</b><span>${odmiana(l.dni, 'dzień', 'dni', 'dni')} i ${l.godziny} ${odmiana(l.godziny, 'godzina', 'godziny', 'godzin')}</span></p>
    ${l.prog ? `<div class="do-progu">${pasek(100 * (l.dni - l.poprzedniProg) / (l.prog - l.poprzedniProg))}<p class="podpis">Do ${tekstDni(l.prog).replace('1 dzień', '1 dnia')} ${doProgu === 1 ? 'został 1 dzień' : `${odmiana(doProgu, 'został', 'zostały', 'zostało')} ${tekstDni(doProgu)}`}.</p></div>` : ''}
    <dl class="fakty-wyniku"><div><dt>Rekord</dt><dd>${tekstDni(l.rekord)}</dd></div><div><dt>Razem</dt><dd>${tekstDni(l.suma)}</dd></div>${l.oszczednosci ? `<div><dt>Zostało u Ciebie</dt><dd>${l.oszczednosci.razem} zł</dd></div>` : ''}</dl>
    ${l.oszczednosci ? `<p class="podpis">Liczone po ${l.oszczednosci.tygodniowo} zł na tydzień.</p>` : '<p class="podpis">Pieniądze: cena jest do uzupełnienia w danych.</p>'}
    <div class="przyciski"><button class="przycisk glowny" data-akcja="ciezko">Jest ciężko</button><button class="przycisk cichy" data-akcja="potkniecie">Zapisz potknięcie</button></div>
    ${l.potkniecia.length ? `<details data-szczegoly="potkniecia" ${otwarte.has('potkniecia') ? 'open' : ''}><summary>Zapisane potknięcia: ${l.potkniecia.length}</summary><ul class="wygrane">${l.potkniecia.map((p) => `<li><span>${dataKrotko(p.slice(0, 10))}<small>o ${p.slice(11).replace(/^0/, '')}</small></span><button class="okragly" data-akcja="usunPotkniecie" data-id="${p}" aria-label="Usuń potknięcie z ${dataKrotko(p.slice(0, 10))}">${ikona('zamknij')}</button></li>`).join('')}</ul></details>` : ''}</section>`;
};
const szczyty = (m) => `<section class="karta szczyty"><h2>Szczyty</h2><ol>${m.szczyty.map((s) => `<li class="${s.zdobyty ? 'zdobyty' : s.nastepny ? 'nastepny' : ''}"><span class="kratka">${ikona('ptaszek')}</span><span><b>${s.nazwa}</b><small>${s.zdobyty ? `${dataKrotko(s.zdobyty.data)}, po ${s.zdobyty.dni} ${odmiana(s.zdobyty.dni, 'dniu', 'dniach', 'dniach')}` : s.nastepny ? `jeszcze ${s.brakuje} m` : `${s.brakuje} m przed Tobą`}</small>${s.nastepny ? pasek(100 * m.droga.postep) : ''}</span><i>${s.metry} m</i></li>`).join('')}</ol>
  <p class="podpis">Pełny dzień to 100 m, a samo minimum co najmniej 50 m. Metrów nie da się stracić.</p></section>`;

// Słoik z karteczkami. Im więcej wygranych, tym pełniejszy.
const KARTECZKI = ['#f0dfba', '#cdd6e8', '#dcae62', '#9fceb0', '#fcf9f2'];
const rysunekSloika = (ile) => {
  const n = Math.min(ile, 28), los = (i, z) => ((Math.sin(i * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1;
  const kartki = Array.from({ length: n }, (_, i) => { const rzad = Math.floor(i / 4), x = 24 + (i % 4) * 15 + (rzad % 2 ? 5 : 0) + los(i, 1) * 5, y = 118 - rzad * 12.5 - los(i, 2) * 4; return `<rect x="-8" y="-5" width="16" height="10" rx="1.5" fill="${KARTECZKI[i % 5]}" stroke="#14264a" stroke-opacity=".35" stroke-width=".8" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(los(i, 3) * 70 - 35).toFixed(0)})"/>`; }).join('');
  return `<svg class="rysunek-sloika" viewBox="0 0 100 134" aria-hidden="true"><path class="szklo" d="M28 18v6c0 6-16 8-16 22v70c0 8 5 12 12 12h52c7 0 12-4 12-12V46c0-14-16-16-16-22v-6Z"/>${kartki}<path class="kontur" d="M28 18v6c0 6-16 8-16 22v70c0 8 5 12 12 12h52c7 0 12-4 12-12V46c0-14-16-16-16-22v-6"/><rect class="zakretka" x="23" y="6" width="54" height="13" rx="4"/><path class="blik" d="M20 52v46"/></svg>`;
};
const NA_KARCIE = 6;
const sloik = (m) => {
  const p = m.propozycja, lista = [...m.sloik].reverse();
  return `<section class="karta sloik"><div class="ze-sloikiem">${rysunekSloika(lista.length)}<div><h2>Słoik</h2><p class="podpis">${lista.length ? `${lista.length} ${odmiana(lista.length, 'rzecz, która była trudna, a i tak się udała', 'rzeczy, które były trudne, a i tak się udały', 'rzeczy, które były trudne, a i tak się udały')}.` : 'Wrzucaj tu rzeczy, które były trudne, a i tak się udały.'}</p></div></div>
    ${p ? `<div class="propozycja"><p>${esc(p.tekst)}</p><span><button class="przycisk" data-akcja="fakt" data-id="${esc(p.fakt)}">Wrzuć</button><button class="przycisk cichy" data-akcja="pomin" data-id="${esc(p.fakt)}">Pomiń</button></span></div>` : ''}
    ${lista.length ? `<ul class="wygrane">${lista.slice(0, NA_KARCIE).map((w) => `<li><span>${esc(w.tekst)}<small>${dataKrotko(w.data)}</small></span></li>`).join('')}</ul>${lista.length > NA_KARCIE ? `<button class="tekstowy" data-akcja="sloik">Wszystkie (${lista.length})</button>` : ''}` : ''}
    <form class="dorzuc" data-formularz="sloik"><input id="w-sloik" name="tekst" type="text" maxlength="160" autocomplete="off" aria-label="Co było trudne" placeholder="Co było trudne?"><button class="przycisk">Wrzuć</button></form></section>`;
};
// Samo minimum też ma swój kolor, bo liczymy metry, a nie sam procent.
const stopien = (d) => (d.metry >= 100 ? 4 : d.metry >= 70 ? 3 : d.metry >= 40 ? 2 : 1);
const rok = (m) => {
  const r = m.rok, a = r.miesiace[0], z = r.miesiace.at(-1);
  const kratka = (d) => (d.przyszly ? '<i class="przed"></i>' : `<i class="${d.klucz === m.dzis ? 'dzis ' : ''}${d.jest ? `s${stopien(d)}` : ''}" data-opis="${d.jest ? `${d.procent}%, ${d.metry} m` : 'Bez wpisu'}|${opisDaty(d.klucz)}"></i>`);
  return `<section class="karta rok"><div class="tytul"><div><h2>Kalendarz roku</h2><p class="podpis">${MIES[a.miesiac]} ${a.rok} – ${MIES[z.miesiac]} ${z.rok}, ${m.dniZWpisem} ${odmiana(m.dniZWpisem, 'dzień', 'dni', 'dni')} z wpisem</p></div>${r.starsze || r.nowsze ? `<span class="strony"><button class="okragly wstecz" data-akcja="rok" data-v="1" aria-label="Wcześniejszy rok" ${r.starsze ? '' : 'disabled'}>${ikona('strzalka')}</button><button class="okragly" data-akcja="rok" data-v="-1" aria-label="Późniejszy rok" ${r.nowsze ? '' : 'disabled'}>${ikona('strzalka')}</button></span>` : ''}</div>
    <div class="miesiace" data-wykres tabindex="0" role="group" aria-label="Kalendarz roku. Strzałki w lewo i w prawo czytają kolejne dni.">${r.miesiace.map((x) => `<div><span>${MIES[x.miesiac]}</span>${x.dni.map(kratka).join('')}</div>`).join('')}</div>
    <p class="skala-kolorow"><span>mniej</span><i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><span>pełny dzień</span></p></section>`;
};
const droga = (m, otwarte) => {
  const { metry, cel, brakuje } = m.droga;
  return `${naglowek(m, {
    podpis: m.data, duza: `${tysiace(metry)}<i> m</i>`, opis: cel ? `${cel.nazwa} ma ${cel.metry} m, zostało ${brakuje} m` : 'Wszystkie szczyty zdobyte',
    komorki: [komorka('Szczyty', `${m.ileZdobytych} z ${m.szczyty.length}`), komorka('Seria', tekstDni(m.seria)), komorka('Rekord serii', tekstDni(m.rekordSerii))], pod: profilDrogi(m.droga),
  })}<div class="tresc"><div class="kolumny"><div>${licznik(m.licznik, otwarte)}</div><div>${szczyty(m)}</div><div>${sloik(m)}</div></div>${rok(m)}</div>`;
};

/* Wykresy */
const dzienKrotko = (k) => { const d = zKlucza(k); return `${DNI_KROTKIE[d.getDay()].toLowerCase()}, ${d.getDate()} ${MIESIACE[d.getMonth()]}`; };
const cyframi = (k) => { const d = zKlucza(k); return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`; };
const dzienCyframi = (k) => `${DNI_KROTKIE[zKlucza(k).getDay()].toLowerCase()} ${cyframi(k)}`;
const kartaWykresu = (nazwa, liczba, podpis, wykres, dol = '') => `<section class="karta karta-wykresu"><div class="tytul"><h2>${nazwa}</h2><p class="wynik-wykresu"><b>${liczba}</b><small>${podpis}</small></p></div>${wykres}${dol}</section>`;
// Jeden punkt to jeszcze nie wykres.
const zaMalo = '<p class="podpis odstep">Wykres pojawi się po następnym wpisie.</p>';
const slupkiDni = (m, pole, tekst, reszta) => slupki({ os: m.os, ...reszta, punkty: m.dni.map((d) => ({ v: d.jest ? d[pole] : null, klasa: `${d.przyszly ? 'przed ' : ''}${d.trwa && pole === 'procent' ? 'trwa' : ''}`, opis: d.przyszly ? null : [d.jest && d[pole] != null ? tekst(d) : 'Bez wpisu', dzienKrotko(d.klucz)] })) });

const wykonanie = (m) => kartaWykresu('Wykonanie planu', m.procent.ile ? `${Math.round(m.procent.srednia)}%` : `${m.dni.find((d) => d.trwa).procent}%`, m.procent.ile ? `średnio ${ze(m.procent.ile)}` : 'dziś, na razie',
  m.procent.punkty > 1 ? slupkiDni(m, 'procent', (d) => `${d.procent}%${d.trwa ? ' na razie' : ''}`, { nazwa: 'Wykonanie planu, procent dnia', klasa: 'zielony', max: 100, siatka: [0, 50, 100] }) : zaMalo, m.procent.punkty > 1 && m.dni.some((d) => d.trwa) ? '<p class="klucz-wykresu"><span><i class="kratka-koloru"></i>dziś, na razie</span></p>' : '');
const sen = (m) => {
  const s = m.sen, max = Math.max(10, ...m.dni.map((d) => Math.ceil(d.sen || 0)));
  return kartaWykresu('Sen', `${pokazLiczbe(s.srednia, 1)} h`, `średnio ${ze(s.ile)}`, s.ile > 1 ? slupkiDni(m, 'sen', (d) => `${pokazLiczbe(d.sen, 2)} h`, { nazwa: 'Sen w godzinach', max, siatka: [0, 4], cel: s.cel }) : zaMalo, s.ile > 1 && s.cel ? `<p class="klucz-wykresu"><span><i class="kreski"></i>cel ${s.cel} h</span></p>` : '');
};
const znakLiczby = (n, miejsca, jedn) => { const r = Number(n.toFixed(miejsca)); return `${r > 0 ? '+' : r < 0 ? '−' : ''}${pokazLiczbe(Math.abs(r), miejsca)}${jedn}`; };
const waga = (m) => {
  const w = m.waga, ost = w.tygodnie.at(-1), nr = new Map(m.dni.map((d, i) => [d.klucz, i]));
  const os = w.punkty.length > 1 && skala([...w.punkty.map((d) => d.waga), ...w.tygodnie.map((t) => t.srednia)], 0.5);
  return kartaWykresu('Waga', `${pokazLiczbe(ost.srednia, 1)} kg`, `średnia tygodnia, ${ost.ile} ${odmiana(ost.ile, 'pomiar', 'pomiary', 'pomiarów')}`,
    os ? punktyILinia({ nazwa: 'Waga w kilogramach', os: m.os, ile: m.dni.length, ...os, punkty: w.punkty.map((d) => ({ x: nr.get(d.klucz), v: d.waga, opis: [`${pokazLiczbe(d.waga, 1)} kg`, dzienKrotko(d.klucz)] })), srednie: w.tygodnie.map((t) => ({ x: t.srodek, v: t.srednia })) }) : zaMalo,
    `${w.zmiana == null ? '' : `<p class="klucz-wykresu"><span><i class="kropka"></i>pomiar</span><span><i class="kreska"></i>średnia tygodniowa: ${znakLiczby(w.zmiana, 1, ' kg')} w tym czasie</span></p>`}${w.cel?.zasada ? `<p class="podpis">${esc(w.cel.zasada)}</p>` : ''}`);
};
const zWykresem = (g) => g.tygodnie.length > 1 && g.tygodnie.some((t) => t.ile);
const godziny = (m, lista) => `<section class="karta karta-wykresu godziny-celow"><h2>Godziny na cele</h2>${lista.map((g) => {
  const teraz = g.tygodnie.at(-1), max = Math.max(g.cel * 1.25, ...g.tygodnie.map((t) => t.ile)), nazwa = g.id === 'robot' ? 'Robot' : g.nazwa;
  return `<div><p class="ten-tydzien"><b>${esc(nazwa)}</b><span>${pokazLiczbe(teraz.ile, 1)} z ${g.cel} h w tym tygodniu</span></p>${pasek(100 * teraz.ile / g.cel)}
    ${zWykresem(g) ? slupki({ nazwa: `${nazwa}, godziny w tygodniu`, klasa: 'niski mosiezny', max, siatka: [0], cel: g.cel, os: g.tygodnie.map((t, i) => ({ i, tekst: cyframi(t.pon) })).filter((_, i, a) => a.length <= 6 || (a.length - 1 - i) % 3 === 0), punkty: g.tygodnie.map((t) => ({ v: t.ile, klasa: t.ten ? 'trwa' : '', opis: [`${pokazLiczbe(t.ile, 1)} h`, `tydzień od ${dataKrotko(t.pon)}`] })) }) : ''}</div>`;
}).join('')}<p class="podpis">${lista.some(zWykresem) ? 'Przerywana linia to cel na tydzień. ' : ''}Liczone z odhaczonych bloków w planie.</p></section>`;

const wniosek = (x) => `<li><p>${esc(x.zdanie)}</p>${x.grupy.map((g) => `<div><span>${esc(g.nazwa)} <small>${g.ile} ${odmiana(g.ile, 'dzień', 'dni', 'dni')}</small></span><b>${esc(g.tekst)}</b>${pasek(g.procent)}</div>`).join('')}</li>`;
const NAJMOCNIEJSZE = 3;
const wnioski = (w, otwarte) => {
  if (!w.gotowe) return `<section class="karta wnioski"><h2>Wnioski o Tobie</h2><p>Pojawią się po ${w.potrzeba} zamkniętych dniach. Masz ${w.dni}.</p>${pasek(100 * w.dni / w.potrzeba)}<p class="podpis">Najwięcej powiedzą sen, energia i nastrój, czyli szybkie wpisy na ekranie Dziś.</p></section>`;
  if (!w.lista.length) return `<section class="karta wnioski"><h2>Wnioski o Tobie</h2><p>Z ${w.dni} dni nie wynika jeszcze żadna wyraźna różnica. Zwykłych wahań nie nazywam wnioskiem.</p><p class="podpis">Najwięcej powiedzą sen, energia i nastrój, jeśli wpiszesz je w co najmniej 10 dniach.</p></section>`;
  const [pierwsze, reszta] = [w.lista.slice(0, NAJMOCNIEJSZE), w.lista.slice(NAJMOCNIEJSZE)];
  return `<section class="karta wnioski"><h2>Wnioski o Tobie</h2><ul>${pierwsze.map(wniosek).join('')}</ul>${reszta.length ? `<details data-szczegoly="wnioski" ${otwarte.has('wnioski') ? 'open' : ''}><summary>Jeszcze ${reszta.length}</summary><ul>${reszta.map(wniosek).join('')}</ul></details>` : ''}<p class="podpis">Tak było w te dni. To nie musi być przyczyna.</p></section>`;
};
const tabela = (m, otwarte) => {
  const dni = m.dni.filter((d) => d.jest).reverse(), kol = [['procent', 'Plan', (d) => `${d.procent}%`], ['sen', 'Sen', (d) => `${pokazLiczbe(d.sen, 2)} h`], ['waga', 'Waga', (d) => `${pokazLiczbe(d.waga, 1)} kg`], ['energia', 'Energia', (d) => d.energia], ['nastroj', 'Nastrój', (d) => d.nastroj]].filter(([p]) => dni.some((d) => d[p] != null));
  return `<details class="karta liczby-tabela" data-szczegoly="tabela" ${otwarte.has('tabela') ? 'open' : ''}><summary>Wszystkie liczby w tabeli${ikona('strzalka')}</summary><div class="przewijana"><table><thead><tr><th>Dzień</th>${kol.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${dni.map((d) => `<tr><th scope="row">${dzienCyframi(d.klucz)}</th>${kol.map(([p, , f]) => `<td>${d[p] == null ? '' : f(d)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
};
const wykresy = (m, otwarte) => {
  const cele = m.godziny.filter((g) => g.tygodnie.some((t) => t.ile)), brak = [!m.sen.ile && 'Sen: wpisz rano, ile godzin spałeś.', !m.waga.punkty.length && 'Waga: wpisz pierwszy pomiar.', !cele.length && m.godziny.length && 'Godziny na cele: policzą się same z odhaczonych bloków.'].filter(Boolean);
  const karty = [wykonanie(m), m.sen.ile && sen(m), m.waga.punkty.length && waga(m), cele.length && godziny(m, m.godziny), brak.length && `<section class="karta czeka-na-dane"><h2>Czeka na pierwszy wpis</h2><ul>${brak.map((b) => `<li>${b}</li>`).join('')}</ul><button class="przycisk" data-akcja="ekran" data-id="dzis">Wpisz na Dziś</button></section>`].filter(Boolean);
  const srednie = [komorka('Dni z wpisem', m.ile), komorka('Sen', m.sen.ile ? `${pokazLiczbe(m.sen.srednia, 1)} h` : '–'), komorka('Waga', m.waga.punkty.length ? `${pokazLiczbe(m.waga.tygodnie.at(-1).srednia, 1)} kg` : '–')];
  return `${naglowek(m, { podpis: `${dataKrotko(m.od)} – ${dataKrotko(m.do > m.dzis ? m.dzis : m.do)}`, duza: m.procent.ile ? `${Math.round(m.procent.srednia)}<i>%</i>` : '–', opis: m.procent.ile ? `planu dnia, średnio ${ze(m.procent.ile)}` : 'średnia będzie po pierwszym zamkniętym dniu', komorki: srednie })}
  <div class="tresc"><div class="pasek-zakresu">${segment('zakres', 'Okres', ZAKRESY, m.zakres)}</div>
    <div class="kolumny wykresow"><div>${karty.filter((_, i) => i % 2 === 0).join('')}</div><div>${karty.filter((_, i) => i % 2).join('')}</div><div class="${m.wnioski.lista.length ? 'najpierw' : ''}">${wnioski(m.wnioski, otwarte)}</div></div>${tabela(m, otwarte)}</div>`;
};

/* Raport */
const porownanie = (r) => `<section class="karta liczby-tygodnia"><h2>Tydzień w liczbach</h2><table><thead><tr><th></th><th>Ten</th>${r.jestPoprzedni ? '<th>Poprzedni</th><th>Zmiana</th>' : ''}</tr></thead><tbody>${r.teraz.map((x) => `<tr><th scope="row">${esc(x.nazwa)}${x.cel ? `<small>cel ${x.cel} h</small>` : ''}</th><td>${pisz(x)}</td>${r.jestPoprzedni ? `<td>${x.przed == null ? '' : pisz(x, x.przed)}</td><td>${x.zmiana == null || (x.sumowane && !r.gotowy) ? '' : x.zmiana ? znakLiczby(x.zmiana, x.miejsca, '') : 'bez zmian'}</td>` : ''}</tr>`).join('')}</tbody></table>
  ${r.jestPoprzedni ? '' : '<p class="podpis">Za tydzień zobaczysz tu porównanie.</p>'}</section>`;
const zgoda = (m, id, nazwa, jest) => (jest ? `<button class="wiersz" data-akcja="dlaClaude" data-v="${id}" aria-pressed="${!!m.wybor[id]}"><span class="kratka">${ikona('ptaszek')}</span><span class="nazwa">${esc(nazwa)}</span></button>` : '');
const dlaClaude = (m) => {
  const r = m.raport, zgody = zgoda(m, 'licznik', r.licznik?.nazwa, r.licznik) + zgoda(m, 'waga', 'Waga', r.teraz.some((x) => x.id === 'waga')) + zgoda(m, 'zdania', 'Moje zdania i odpowiedź', r.zdania.length || r.odpowiedz);
  return `<section class="karta dla-claude"><h2>Zapytaj Claude</h2><p class="podpis">Kopiuję poniższy tekst, a Ty wklejasz go w rozmowie. Aplikacja sama niczego do Claude nie wysyła.</p>${zgody ? `<div class="zgody" role="group" aria-label="Co ma być w tekście">${zgody}</div>` : ''}
    <pre class="podglad-tekstu" id="tekst-claude" data-przewin tabindex="0" role="region" aria-label="Tekst do skopiowania">${esc(m.tekst)}</pre><button class="przycisk glowny duzy" data-akcja="kopiujDlaClaude">Skopiuj dla Claude</button></section>`;
};
const raport = (m) => {
  const r = m.raport, p = r.teraz.find((x) => x.id === 'procent'), zaliczone = r.zamkniete.filter((d) => d.zaliczony).length;
  const strona = (k, nazwa, klasa) => `<button class="okragly ${klasa}" data-akcja="tydzienRaportu" data-v="${k || ''}" aria-label="${nazwa}" ${k ? '' : 'disabled'}>${ikona('strzalka')}</button>`;
  return `${naglowek(m, { tytul: 'Raport tygodnia', podpis: r.opis, duza: p ? `${Math.round(p.teraz)}<i>%</i>` : `${r.dni.at(-1).procent}<i>%</i>`, opis: p ? `planu, średnio ${ze(r.zamkniete.length)}` : 'dziś, na razie', komorki: [komorka('Zaliczone dni', `${zaliczone} z ${r.zamkniete.length}`), komorka('Metry', `${r.teraz.find((x) => x.id === 'metry')?.teraz || 0} m`), komorka('Raport', r.gotowy ? 'gotowy' : 'nd. o 17:00')] })}
  <div class="tresc"><div class="wybor-tygodnia">${strona(m.wczesniejszy, 'Wcześniejszy tydzień', 'wstecz')}<p><b>${r.opis}</b><small>${r.gotowy ? 'cały tydzień' : 'na razie, pełny raport w niedzielę o 17:00'}</small></p>${strona(m.pozniejszy, 'Późniejszy tydzień', '')}</div>
    <div class="kolumny"><div><section class="karta wyszlo"><h2>${r.wyszlo.length === 1 ? 'To wyszło' : 'Co wyszło'}</h2>${r.wyszlo.length ? `<ol>${r.wyszlo.map((x) => `<li>${esc(x.tekst)}</li>`).join('')}</ol>` : '<p class="podpis odstep">Zamknij pierwszy dzień, a coś się tu pojawi.</p>'}</section>
      <section class="karta do-zmiany"><h2>Jedno do zmiany</h2><p>${r.zmiana ? esc(r.zmiana.tekst) : r.zamkniete.length < 3 ? 'Za mało dni, żeby coś doradzać. Wystarczą trzy.' : 'Nic pilnego. Zostaw tak, jak jest.'}</p></section>
      ${r.zdania.length ? `<section class="karta"><h2>Twoje zdania</h2><ul class="wygrane">${r.zdania.map((z) => `<li><span>${esc(z.tekst)}<small>${dzienKrotko(z.klucz)}</small></span></li>`).join('')}</ul></section>` : ''}</div>
      <div>${porownanie(r)}<section class="karta pytanie-tygodnia"><h2>Pytanie na koniec</h2><form data-formularz="raport"><label for="w-odpowiedz">${esc(r.pytanie)}</label><textarea id="w-odpowiedz" name="tekst" rows="3" maxlength="600" data-odpowiedz placeholder="Jedno albo dwa zdania">${esc(r.odpowiedz)}</textarea><button class="przycisk">Zapisz</button></form></section></div>
      <div>${dlaClaude(m)}</div></div></div>`;
};

export const ekranPostep = (m, otwarte) => `${nawigacja('postep')}
<main class="b zakladka postep">${m.zakladka === 'droga' ? droga(m, otwarte) : m.pusto
  ? `${naglowek(m, { tytul: m.zakladka === 'raport' ? 'Raport tygodnia' : 'Postęp', podpis: m.data, duza: '0', opis: 'dni z wpisem', komorki: [] })}${jeszczeNic(m, m.zakladka === 'raport' ? 'Raport ułoży się sam z zamkniętych dni.' : 'Wykresy zaczną się od pierwszego odhaczonego dnia.')}`
  : m.zakladka === 'wykresy' ? wykresy(m, otwarte) : raport(m)}</main>`;
