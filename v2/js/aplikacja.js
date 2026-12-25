// Łączy silnik z ekranem: czyta i zapisuje dane, obsługuje stuknięcia i okna.
import { dzienTygodnia, kluczDnia, minutaDnia, naGodzine, naMinuty } from './silnik/daty.js';
import { dzienDoZmiany, przelacz, zapiszWpis } from './silnik/stan.js';
import { zadaniaDnia } from './silnik/zadania.js';
import { czyTreningKlub, planDnia } from './silnik/plan.js';
import { godzinyTreningu, wstawTrening } from './silnik/trening.js';
import { innePrzedmioty, nastepneLekcje, przedmioty, usunSprawdzian, zapiszSprawdzian } from './silnik/nauka.js';
import { SZCZYTY, domknijMinione, droga, metry, pelnyLicznik, seria, usunPotkniecie, zamknijDzien, zapiszPotkniecie } from './silnik/postep.js';
import { poraZamkniecia, przymierz, zgadnij } from './silnik/zamykanie.js';
import { pomin, propozycje, ratunek, wrzuc, wyjmij, wylosuj } from './silnik/sloik.js';
import { eksportuj, wczytajPlik } from './silnik/import.js';
import { dolaczStare, dolaczWydatki } from './silnik/migracja.js';
import { pokazLiczbe } from './silnik/liczby.js';
import { KLUCZ_STANU, wczytaj, zapiszDane } from './magazyn.js';
import { nowaSynchronizacja } from './synchronizacja.js';
import { opisBledu } from './chmura.js';
import { opisPolaczenia, rozpoznaj, sprawdzAdres, sprawdzKlucz } from './silnik/polaczenie.js';
import { czescUstawien, gotoweLaczenie, oknoLaczenia, opisStanu } from './widoki/polaczenie.js';
import { modelDzis } from './widoki/dzis-model.js';
import { kluczeMikro, modelJedzenia, wartosciMikro } from './widoki/jedzenie-model.js';
import { ekranJedzenie, sumaListy } from './widoki/jedzenie.js';
import { PORY, bezWartosci, coPodniesie, mikroskladniki, posilkiDnia, sumaPosilku, ustawZjedzone, zamienPosilek, zrodlaSkladnika } from './silnik/jedzenie.js';
import { odznaczListe, poprawZakup, przelaczKupione, zakupy } from './silnik/zakupy.js';
import { ekranDzis, ekranStartowy } from './widoki/dzis.js';
import { modelWygladu } from './widoki/wyglad-model.js';
import { ekranWyglad } from './widoki/wyglad.js';
import { budzetNaUbrania, modelKasy } from './widoki/kasa-model.js';
import { ekranKasa } from './widoki/kasa.js';
import { modelPostepu } from './widoki/postep-model.js';
import { ekranPostep } from './widoki/postep.js';
import { wlaczDymek } from './widoki/dymek.js';
import { obejrzyjRaport, zapiszOdpowiedz } from './silnik/raport.js';
import { zlotych } from './widoki/wspolne.js';
import { dodajWynik, przelaczSerie, rekordy, stanSesji, ustawCiezar, ustawSerie, usunWynik } from './silnik/cwiczenia.js';
import { oznaczKosmetyk, polka } from './silnik/kosmetyki.js';
import { odpowiedzOSkorze } from './silnik/skora.js';
import { ZAROBKI, kasa, kwota, polowanie, ustawBudzet, usunWpisKasy, zapiszWpisKasy } from './silnik/kasa.js';
import { dodajSprawe, przelaczEtap, przelaczSprawe, usunSprawe } from './silnik/cele.js';
import { dodajZdjecie, usunZdjecie, wczytajZdjecia } from './zdjecia.js';
import { nowaGora } from './widoki/gora.js';
import { INNY, gotowaKwota, gotowePotkniecie, gotowyRekord, gotowySprawdzian, krotkaData, oknoCiezko, oknoKosmetyku, oknoKwoty, oknoMikro, oknoOpoznienia, oknoPotkniecia, oknoPytania, oknoRekordu, oknoSloika, oknoSprawdzianu, oknoSzczytu, oknoTreningu, oknoUstawien, oknoWyniku, oknoZamiany, oknoZamykania, podgladTreningu } from './widoki/okna.js';

const korzen = document.getElementById('aplikacja'), okno = document.getElementById('okno'), napis = document.getElementById('komunikat');
const gora = nowaGora();
const otwarte = new Set();
const zegar = () => new Date();
let { dane, stan } = wczytaj(localStorage);
let ekran = 'dzis', klucz = kluczDnia(zegar()), dzisiaj = klucz, odRazu = true, toast, odliczanie, naTak;
// Co jest wybrane w zakładce Jedzenie.
const wJedzeniu = { zakladka: 'posilki', mikro: 'tydzien', lista: null, edycja: false };
const wWygladzie = { zakladka: 'rutyny', sesja: null, seria: null, lewe: null, prawe: null, strona: 'prawe', suwak: 50 };
const wKasie = { zakladka: 'pieniadze', typ: 'wydatek', kwota: '', edycja: false, historia: false };
const wPostepie = { zakladka: 'droga', zakres: 7, rok: 0, tydzien: null };
const schowajDymek = wlaczDymek();
// Zdjęcia są w osobnej bazie i wczytują się dopiero, gdy ktoś otworzy ich widok.
let zdjecia = null;
// Otwarte okno: rodzaj i to, co w nim już ustawiono.
let o = null;

const spokojnie = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function powiedz(t) {
  napis.textContent = t;
  // Napis musi być nad otwartym oknem, więc na ten czas przenosi się do środka.
  (okno.open ? okno : document.body).append(napis);
  napis.classList.add('widac');
  clearTimeout(toast);
  toast = setTimeout(() => napis.classList.remove('widac'), 2600);
}
function zapisz() {
  try { if (synchro.zapisz(stan)) wyslijZaraz(); return true; } catch { powiedz('Nie udało się zapisać. Zwolnij miejsce w urządzeniu.'); return false; }
}
const zmien = () => { zapisz(); return rysuj(); };

/* Synchronizacja telefonu z laptopem */
const CO_ILE = 15000, PO_ZMIANIE = 1500, DWA_DNI = 2 * 86400000;
let czekaNaWyslanie, przepis = '';
const synchro = nowaSynchronizacja({
  magazyn: localStorage, kluczStanu: KLUCZ_STANU, podajStan: () => stan, naStatus: pokazStanSynchro,
  poZmianie: (nowy) => {
    stan = nowy;
    if (dane && domknijMinione(dane, stan, zegar())) zapisz();
    if (!pisze()) rysuj();
  },
});
const pisze = () => !!document.activeElement?.matches?.('input:not([type=file]), textarea, [data-wykres]') && korzen.contains(document.activeElement);
function wyslijZaraz() {
  clearTimeout(czekaNaWyslanie);
  czekaNaWyslanie = setTimeout(synchro.synchronizuj, PO_ZMIANIE);
}
// Podmieniamy samo zdanie, żeby nie zabrać przycisku spod palca.
function pokazStanSynchro() {
  const s = synchro.status(), zdanie = okno.querySelector('[data-stan-synchro]');
  if (o?.rodzaj !== 'ustawienia' || s.trwa) return;
  if (!zdanie || !!okno.querySelector('[data-akcja=synchronizuj]') === s.wygasla) rysujOkno(); else zdanie.textContent = opisStanu(s, zegar());
}
// Na ekranie Dziś tylko to, co wymaga ruchu: wygasłe logowanie albo długa przerwa.
function klopotSynchro() {
  const s = synchro.status();
  return s.polaczona && (s.wygasla || (s.blad && s.ostatnio && zegar() - s.ostatnio > DWA_DNI)) ? s : null;
}
async function polaczUrzadzenia() {
  if (!gotoweLaczenie(o)) return;
  const a = sprawdzAdres(o.adres), k = sprawdzKlucz(o.klucz), okienko = o;
  o.blad = a.blad || k.blad || '';
  if (o.blad) { rysujOkno(); return; }
  o.trwa = true;
  rysujOkno();
  const kod = await synchro.polacz({ adres: a.adres, klucz: k.klucz, email: o.email.trim(), haslo: o.haslo });
  okienko.trwa = false;
  if (o === okienko) {
    if (kod) { o.blad = opisBledu(kod); rysujOkno(); return; }
    schowajOkno();
  }
  rysuj();
  if (!kod) powiedz('Połączone. Wpisy będą takie same na obu urządzeniach.');
}

const postepTeraz = () => modelPostepu({ dane, stan, teraz: zegar(), widok: wPostepie });
function rysuj() {
  document.documentElement.dataset.motyw = stan.ustawienia.motyw;
  if (!dane) {
    korzen.innerHTML = ekranStartowy(Object.keys(stan.dni).length > 0);
    korzen.querySelector('[data-gora]').append(gora.svg);
    gora.ustaw(0, true);
    return null;
  }
  const m = { ...modelDzis({ dane, stan, teraz: zegar(), klucz }), synchro: klopotSynchro() };
  const zakladka = {
    jedzenie: () => ekranJedzenie(modelJedzenia({ dane, stan, teraz: zegar(), klucz, widok: wJedzeniu }), m.tydzien, otwarte),
    wyglad: () => ekranWyglad({ ...modelWygladu({ dane, stan, teraz: zegar(), klucz, widok: wWygladzie, zdjecia }), pasek: m.tydzien }),
    kasa: () => ekranKasa(modelKasy({ dane, stan, teraz: zegar(), widok: wKasie }), otwarte),
    postep: () => {
      const p = postepTeraz();
      if (p.raport?.gotowy && !stan.raporty[p.raport.pon]?.obejrzany) { obejrzyjRaport(stan, p.raport.pon); zapisz(); }
      return ekranPostep(p, otwarte);
    },
  }[ekran];
  const fokus = document.activeElement?.closest?.('[data-akcja],[id]');
  const znacznik = fokus && korzen.contains(fokus) ? (fokus.id ? `#${fokus.id}` : `[data-akcja="${fokus.dataset.akcja}"]${['id', 'k', 'pole', 'v'].filter((a) => fokus.dataset[a]).map((a) => `[data-${a}="${CSS.escape(fokus.dataset[a])}"]`).join('')}`) : null;
  const pisane = korzen.querySelector('#w-sloik')?.value;
  const byly = new Map([...korzen.querySelectorAll('[data-blok]')].map((e) => [e.dataset.blok, e.getBoundingClientRect()]));
  if (zakladka) {
    const przewiniete = korzen.querySelector('[data-przewin]')?.scrollTop;
    schowajDymek();
    korzen.innerHTML = zakladka();
    odRazu = true;
    if (pisane && korzen.querySelector('#w-sloik')) korzen.querySelector('#w-sloik').value = pisane;
    if (przewiniete && korzen.querySelector('[data-przewin]')) korzen.querySelector('[data-przewin]').scrollTop = przewiniete;
    if (znacznik) korzen.querySelector(znacznik)?.focus({ preventScroll: true });
    return m;
  }
  korzen.innerHTML = ekranDzis(m, otwarte);
  korzen.querySelector('[data-gora]').append(gora.svg);
  if (pisane) korzen.querySelector('#w-sloik').value = pisane;
  gora.ustaw(m.procent, odRazu);
  if (!odRazu && !spokojnie()) {
    for (const e of korzen.querySelectorAll('[data-blok]')) {
      const a = byly.get(e.dataset.blok), b = e.getBoundingClientRect();
      if (a && Math.abs(a.left - b.left) > 1 && Math.abs(a.top - b.top) < 1) e.animate([{ transform: `translateX(${a.left - b.left}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
  }
  odRazu = false;
  if (znacznik) korzen.querySelector(znacznik)?.focus({ preventScroll: true });
  return m;
}

/* Okna */
function rysujOkno() {
  const fokus = okno.contains(document.activeElement) ? document.activeElement : null;
  const { akcja, id, v } = fokus?.dataset || {}, przewiniecie = okno.scrollTop;
  okno.className = o.rodzaj;
  okno.innerHTML = {
    opoznienie: () => oknoOpoznienia({ os: zadaniaDnia(dane, stan, klucz).plan.os, minuta: minutaDnia(zegar()), ile: o.ile }),
    trening: () => oknoTreningu(o),
    sprawdzian: () => oknoSprawdzianu(o),
    zamiana: () => oknoZamiany(o),
    skladnik: () => oknoMikro(o),
    kosmetyk: () => oknoKosmetyku(polka(dane, stan).lista.find((k) => k.id === o.id)),
    rekord: () => oknoRekordu({ ...o, ...rekordy(dane, stan).find((r) => r.nazwa === o.nazwa) }),
    kwota: () => oknoKwoty(o),
    zamykanie: () => oknoZamykania({ ...o, proba: przymierz(dane, stan, o.klucz, wybrane()) }),
    wynik: () => oknoWyniku({ ...o, droga: droga(metry(dane, stan)), seria: seria(dane, stan, zegar()), propozycje: propozycje(dane, stan, zegar()).filter((p) => !p.fakt.startsWith('szczyt-')) }),
    szczyt: () => oknoSzczytu({ ...stan.szczyty[o.id], szczyt: SZCZYTY.find((s) => s.id === o.id), nastepny: SZCZYTY[SZCZYTY.findIndex((s) => s.id === o.id) + 1], wSloiku: !propozycje(dane, stan, zegar()).some((p) => p.fakt === `szczyt-${o.id}`) }),
    ciezko: () => oknoCiezko({ wygrana: o.wygrana, ile: stan.sloik.length, ratunek: ratunek(dane) }),
    sloik: () => oknoSloika(stan),
    potkniecie: () => oknoPotkniecia(o),
    ustawienia: () => oknoUstawien({ motyw: stan.ustawienia.motyw, wstep: !stan.ustawienia.pominPierwszeDni, pora: naGodzine(poraZamkniecia(dane)), komunikat: o.komunikat || '', synchro: czescUstawien(synchro.status(), zegar()), razem: synchro.status().polaczona }),
    laczenie: () => oknoLaczenia(o),
    pytanie: () => oknoPytania(o),
  }[o.rodzaj]();
  const miejsce = okno.querySelector('[data-gora]');
  if (miejsce) miejsce.append(o.gora.svg);
  if (!okno.open) okno.showModal();
  okno.scrollTop = przewiniecie;
  if (akcja) okno.querySelector(`[data-akcja="${akcja}"]${id ? `[data-id="${CSS.escape(id)}"]` : ''}${v ? `[data-v="${v}"]` : ''}`)?.focus({ preventScroll: true });
}
const otworz = (nowe) => { clearInterval(odliczanie); o = nowe; okno.scrollTop = 0; rysujOkno(); };
const wybrane = () => o.zadania.filter((z) => z.zrobione).map((z) => z.id);

// Sprawdza godziny z okna treningu na planie wybranego dnia.
function probaTreningu() {
  const g = o.od && o.do ? { od: naMinuty(o.od), do: naMinuty(o.do) } : null;
  if (!g) return null;
  if (o.os.length) return wstawTrening(dane, o.os, g);
  return g.do > g.od ? {} : { problem: 'Koniec musi być później niż początek.' };
}
function dodajTrening(godziny) {
  const d = dzienDoZmiany(stan, klucz);
  d.treningKlub = true;
  if (godziny) d.trening = godziny;
  delete d.wynik;
  schowajOkno();
  zmien();
  powiedz('Trening dodany. Plan i rutyna wieczorna zmienione.');
}

// Po wyborze przedmiotu okno samo podpowiada dni, w które jest ta lekcja.
function ustawTerminy() {
  const p = o.przedmiot === INNY ? o.inny.trim() : o.przedmiot, bylZLekcji = o.terminy.some((t) => t.klucz === o.data);
  o.terminy = p ? nastepneLekcje(dane, o.dzis, p, 4) : [];
  if (bylZLekcji && !o.terminy.some((t) => t.klucz === o.data)) o.data = '';
  rysujOkno();
}

function zamienNa(id) {
  zamienPosilek(dane, stan, klucz, o.pora, id);
  schowajOkno();
  zmien();
  powiedz(id === undefined ? 'Wrócił posiłek z planu.' : id ? 'Zmienione na ten dzień.' : 'Dobrze, bez tego posiłku.');
}

function pokazSzczyt() {
  const id = SZCZYTY.map((s) => s.id).find((x) => stan.szczyty[x] && !stan.szczyty[x].obejrzany);
  if (!id) return false;
  const g = nowaGora();
  otworz({ rodzaj: 'szczyt', id, gora: g });
  g.ustaw(75, true);
  g.ustaw(100);
  return true;
}
function odliczaj() {
  const koniec = Date.now() + 5 * 60000;
  odliczanie = setInterval(() => {
    const s = Math.max(0, Math.ceil((koniec - Date.now()) / 1000));
    okno.querySelector('[role=timer]').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    okno.querySelector('.odliczanie .pelne').setAttribute('stroke-dasharray', `${s / 3} 100`);
    if (s) return;
    clearInterval(odliczanie);
    okno.querySelector('.po-czasie').textContent = 'Pięć minut minęło, a Ty dalej się trzymasz.';
  }, 250);
}

// Sprzątamy od razu, a zdarzenie „close” obsługuje tylko zamknięcie klawiszem Esc.
function schowajOkno() {
  if (okno.open) okno.close();
  if (!o) return;
  clearInterval(odliczanie);
  document.body.append(napis);
  const bylo = o;
  o = null;
  if (bylo.rodzaj === 'pytanie') naTak = null;
  if (bylo.rodzaj === 'szczyt') { stan.szczyty[bylo.id].obejrzany = true; zmien(); }
  if (bylo.rodzaj === 'wynik' || bylo.rodzaj === 'szczyt') pokazSzczyt();
}
okno.addEventListener('close', () => { if (!okno.open) schowajOkno(); });

/* Zdjęcia */
async function odswiezZdjecia() {
  try { zdjecia = await wczytajZdjecia(); } catch { zdjecia = []; powiedz('Ta przeglądarka nie pozwala zapisać zdjęć.'); }
  if (ekran === 'wyglad' && wWygladzie.zakladka === 'zdjecia') rysuj();
}
async function noweZdjecie(plik) {
  if (!plik) return;
  try { await dodajZdjecie(plik, kluczDnia(zegar())); } catch { powiedz('Nie udało się wczytać tego zdjęcia.'); return; }
  navigator.storage?.persist?.();
  Object.assign(wWygladzie, { lewe: null, prawe: null });
  await odswiezZdjecia();
  powiedz('Zdjęcie zapisane na tym urządzeniu.');
}
// Linia podziału idzie za palcem po zdjęciu albo za suwakiem pod nim.
function przesunSuwak(figura, procent) {
  wWygladzie.suwak = Math.round(Math.max(0, Math.min(100, procent)));
  figura.style.setProperty('--x', `${wWygladzie.suwak}%`);
  figura.querySelector('[data-suwak-pole]').value = wWygladzie.suwak;
}
const zaPalcem = (e, kadr) => { const r = kadr.getBoundingClientRect(); przesunSuwak(kadr.closest('[data-suwak]'), 100 * (e.clientX - r.left) / r.width); };
document.addEventListener('pointerdown', (e) => {
  const kadr = e.target.closest?.('[data-suwak] .kadr');
  if (!kadr) return;
  kadr.setPointerCapture(e.pointerId);
  zaPalcem(e, kadr);
});
document.addEventListener('pointermove', (e) => {
  const kadr = e.target.closest?.('[data-suwak] .kadr');
  if (kadr?.hasPointerCapture(e.pointerId)) zaPalcem(e, kadr);
});

/* Trening w domu: ostatnio stuknięta seria jest do poprawienia */
function poprawSerie(wartosc) {
  const { nazwa, i } = wWygladzie.seria;
  ustawSerie(dane, stan, klucz, biezacaSesja().id, nazwa, i, wartosc);
  zapisz();
}
const biezacaSesja = () => modelWygladu({ dane, stan, teraz: zegar(), klucz, widok: wWygladzie }).trening.sesja;

/* Pliki */
async function wgraj(plik) {
  const blad = (t) => { const e = (okno.open ? okno : korzen).querySelector('.blad'); if (e) e.textContent = t; };
  if (!plik) return;
  const w = wczytajPlik(await plik.text(), kluczDnia(zegar()));
  if (w.rodzaj === 'blad') { blad(w.bledy.slice(0, 3).join(' ')); return; }
  const gotowe = (t) => {
    if (dane) { domknijMinione(dane, stan, zegar()); dolaczWydatki(stan, dane); }
    if (!zapisz()) return;
    odRazu = true;
    schowajOkno();
    rysuj();
    scrollTo(0, 0);
    powiedz(t);
  };
  if (w.rodzaj === 'dane') {
    try { zapiszDane(localStorage, w.dane); } catch { blad('Plik nie mieści się w pamięci urządzenia.'); return; }
    dane = w.dane;
    navigator.storage?.persist?.();
    gotowe('Plan wgrany.');
  } else if (w.rodzaj === 'stara-kopia') {
    dolaczStare(stan, w.stan);
    gotowe('Wpisy ze starej wersji dołączone.');
    if (!dane) korzen.querySelector('.blad').textContent = 'Wpisy są już dołączone. Teraz wybierz jeszcze plik dane.json.';
  } else {
    const podmien = () => {
      if (w.dane) { zapiszDane(localStorage, w.dane); dane = w.dane; }
      stan = w.stan;
      gotowe('Kopia wczytana.');
    };
    if (!Object.keys(stan.dni).length) { podmien(); return; }
    naTak = podmien;
    otworz({ rodzaj: 'pytanie', tytul: 'Wczytać kopię?', tekst: `Kopia zastąpi obecne wpisy na tym urządzeniu. Jest w niej ${Object.keys(w.stan.dni).length} zapisanych dni, a tutaj ${Object.keys(stan.dni).length}.${synchro.status().polaczona ? ' To samo stanie się na drugim urządzeniu.' : ''}`, tak: 'Wczytaj kopię' });
  }
}
async function zapiszKopie() {
  const nazwa = `moj-plan-${kluczDnia(zegar())}.kopia.json`;
  const plik = new File([eksportuj(stan, dane)], nazwa, { type: 'application/json' });
  // Na telefonie najpewniejsze jest okno udostępniania, bo stamtąd plik trafia do Plików.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [plik] })) {
    try { await navigator.share({ files: [plik] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(plik);
  a.download = nazwa;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  powiedz('Kopia zapisana w pobranych plikach.');
}

async function skopiuj(tekst) {
  try { await navigator.clipboard.writeText(tekst); return true; } catch { /* Starsza przeglądarka albo brak zgody: próbujemy zaznaczeniem. */ }
  const t = document.createElement('textarea');
  t.value = tekst;
  t.className = 'plik';
  document.body.append(t);
  t.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { t.remove(); }
}

const zapiszOdpowiedzTygodnia = (tekst) => { const { pon, pytanie } = postepTeraz().raport; zapiszOdpowiedz(stan, pon, pytanie, tekst); };
const wrzucFakt = (id) => {
  const p = propozycje(dane, stan, zegar()).find((x) => x.fakt === id);
  if (p) wrzuc(stan, p.tekst, p.data, p.fakt);
};

const akcje = {
  zrob: (b) => {
    const przed = modelDzis({ dane, stan, teraz: zegar(), klucz }).procent;
    przelacz(stan, klucz, b.dataset.id);
    const m = zmien();
    if (m.procent === 100 && przed < 100) powiedz('Szczyt dnia. Flaga stoi.');
  },
  dzien: (b) => { klucz = b.dataset.k; odRazu = true; Object.assign(wWygladzie, { sesja: null, seria: null }); rysuj(); },
  minimum: () => { const d = dzienDoZmiany(stan, klucz); d.tylkoMinimum = !d.tylkoMinimum; delete d.wynik; zmien(); },
  skala: (b) => { const { pole, v } = b.dataset; zapiszWpis(stan, klucz, pole, stan.dni[klucz]?.wpisy?.[pole] === +v ? '' : v); zmien(); },
  widokPostepu: (b) => { wPostepie.zakladka = b.dataset.v; rysuj(); scrollTo(0, 0); },
  zakres: (b) => { wPostepie.zakres = +b.dataset.v; rysuj(); },
  rok: (b) => { wPostepie.rok = Math.max(0, wPostepie.rok + +b.dataset.v); rysuj(); },
  tydzienRaportu: (b) => { wPostepie.tydzien = b.dataset.v; rysuj(); },
  raport: (b) => { Object.assign(wPostepie, { zakladka: 'raport', tydzien: b.dataset.v }); akcje.ekran({ dataset: { id: 'postep' } }); },
  dlaClaude: (b) => { const w = stan.ustawienia.dlaClaude; w[b.dataset.v] = !w[b.dataset.v]; zmien(); },
  kopiujDlaClaude: async () => powiedz((await skopiuj(postepTeraz().tekst)) ? 'Skopiowane. Wklej to w rozmowie z Claude.' : 'Nie udało się skopiować. Zaznacz tekst palcem i skopiuj.'),
  potkniecie: () => {
    const l = pelnyLicznik(dane, stan, zegar()), t = zegar(), dzis = kluczDnia(t);
    otworz({ rodzaj: 'potkniecie', data: dzis, godzina: naGodzine(minutaDnia(t)).padStart(5, '0'), dzis, od: l.od.slice(0, 10), rekord: l.rekord, suma: l.suma });
  },
  zapiszPotkniecie: () => {
    if (!zapiszPotkniecie(dane, stan, `${o.data}T${o.godzina}`, zegar())) { powiedz('Ta chwila jest w przyszłości albo sprzed początku licznika.'); return; }
    schowajOkno();
    zmien();
    powiedz('Zapisane. Liczysz dalej od teraz.');
  },
  usunPotkniecie: (b) => {
    const { id } = b.dataset;
    naTak = () => { usunPotkniecie(stan, id); schowajOkno(); zmien(); powiedz('Usunięte. Licznik przeliczony.'); };
    otworz({ rodzaj: 'pytanie', tytul: 'Usunąć ten wpis?', tekst: `Potknięcie z ${krotkaData(id.slice(0, 10))} zniknie, a licznik policzy się od nowa.`, tak: 'Usuń' });
  },
  ekran: (b) => {
    if (b.dataset.id === ekran) { scrollTo({ top: 0, behavior: spokojnie() ? 'auto' : 'smooth' }); return; }
    ekran = b.dataset.id;
    if (ekran === 'wyglad' && wWygladzie.zakladka === 'zdjecia') odswiezZdjecia();
    rysuj();
    scrollTo(0, 0);
    korzen.querySelector('.menu [aria-current]').focus({ preventScroll: true });
  },
  // Z wykresów prosto do pól na wagę, sen i nastrój, zawsze w dzisiejszym dniu.
  doWpisow: () => {
    ekran = 'dzis';
    klucz = kluczDnia(zegar());
    odRazu = true;
    rysuj();
    const karta = korzen.querySelector('[data-szybkie]');
    karta.scrollIntoView({ block: 'center' });
    karta.focus({ preventScroll: true });
  },

  opoznienie: () => otworz({ rodzaj: 'opoznienie', ile: null }),
  ile: (b) => { o.ile = +b.dataset.v; rysujOkno(); },
  przesun: () => { (dzienDoZmiany(stan, klucz).opoznienia ||= []).push({ teraz: minutaDnia(zegar()), ile: o.ile }); schowajOkno(); zmien(); powiedz('Plan przesunięty. Możesz to cofnąć.'); },
  cofnij: () => { stan.dni[klucz].opoznienia.pop(); zmien(); powiedz('Wrócił poprzedni plan.'); },

  trening: () => {
    const wKlubie = czyTreningKlub(dane, klucz), d = stan.dni[klucz] || (wKlubie ? dzienDoZmiany(stan, klucz) : {});
    if (typeof d.treningKlub === 'boolean') { delete d.treningKlub; delete d.trening; powiedz('Wrócił zwykły plan.'); }
    else if (wKlubie) { d.treningKlub = false; powiedz('Bez treningu. Plan i rutyna wieczorna zmienione.'); }
    else {
      const g = godzinyTreningu(dane, dzienTygodnia(klucz)), godz = (m) => (g ? naGodzine(m).padStart(5, '0') : '');
      o = { od: godz(g?.od), do: godz(g?.do), os: planDnia(dane, klucz).os };
      otworz({ rodzaj: 'trening', ...o, proba: probaTreningu() });
      return;
    }
    delete d.wynik;
    zmien();
  },
  dodajTrening: () => dodajTrening({ od: naMinuty(o.od), do: naMinuty(o.do) }),
  treningBezGodziny: () => dodajTrening(null),

  sprawdzian: (b) => {
    const s = (stan.sprawdziany || []).find((x) => x.id === b.dataset.id), lista = przedmioty(dane), znany = !s || lista.includes(s.przedmiot);
    otworz({ rodzaj: 'sprawdzian', id: s?.id || '', typ: s?.rodzaj || 'sprawdzian', przedmiot: s ? (znany ? s.przedmiot : INNY) : '', inny: znany ? '' : s.przedmiot, data: s?.data || '', temat: s?.temat || '', przedmioty: lista, inne: innePrzedmioty(dane), dzis: kluczDnia(zegar()), terminy: s ? nastepneLekcje(dane, kluczDnia(zegar()), s.przedmiot, 4) : [] });
  },
  rodzajSprawdzianu: (b) => { o.typ = b.dataset.v; rysujOkno(); },
  przedmiot: (b) => { o.przedmiot = b.dataset.v; ustawTerminy(); if (o.przedmiot === INNY && !o.inne.length) okno.querySelector('#w-sp-inny').focus(); },
  innyPrzedmiot: (b) => { o.inny = b.dataset.v; ustawTerminy(); },
  terminLekcji: (b) => { o.data = b.dataset.v; rysujOkno(); },
  zapiszSprawdzian: () => {
    if (o.data < o.dzis) { powiedz('Ta data już minęła.'); return; }
    if (!zapiszSprawdzian(stan, { id: o.id, data: o.data, rodzaj: o.typ, przedmiot: o.przedmiot === INNY ? o.inny : o.przedmiot, temat: o.temat })) { powiedz('Wpisz przedmiot i datę.'); return; }
    schowajOkno();
    zmien();
    powiedz('Zapisane. Nauka w planie jest ustawiona.');
  },
  usunSprawdzian: () => { usunSprawdzian(stan, o.id); schowajOkno(); zmien(); powiedz('Usunięte.'); },

  widokJedzenia: (b) => { wJedzeniu.zakladka = b.dataset.v; wJedzeniu.edycja = false; rysuj(); scrollTo(0, 0); },
  trybMikro: (b) => { wJedzeniu.mikro = b.dataset.v; rysuj(); },
  listaZakupow: (b) => { wJedzeniu.lista = b.dataset.v; rysuj(); },
  edycjaZakupow: () => { wJedzeniu.edycja = !wJedzeniu.edycja; rysuj(); },
  zjedzone: (b) => {
    const wszystko = b.dataset.id === 'wszystko', byly = stan.dni[klucz]?.zrobione?.jedzenie;
    const komplet = ustawZjedzone(dane, stan, klucz, b.dataset.id, wszystko ? true : undefined);
    zmien();
    if (komplet && !byly) powiedz('Wszystko zjedzone. Na Dziś jest już odhaczone.');
  },
  zamien: (b) => {
    const pora = b.dataset.id, teraz = posilkiDnia(dane, klucz, stan.dni[klucz]).find((p) => p.pora === pora), zPlanu = dane.jadlospis[dzienTygodnia(klucz)][pora] || null;
    const lista = Object.entries(dane.posilki).map(([id, p]) => ({ id, nazwa: p.nazwa, suma: sumaPosilku(dane, id) })).map((p) => ({ ...p, roznica: teraz ? Math.round(p.suma.kcal - teraz.suma.kcal) : null }));
    // Na górze to, co w jadłospisie bywa o tej porze.
    const oTejPorze = new Set(Object.values(dane.jadlospis).map((d) => d[pora]));
    lista.sort((x, y) => oTejPorze.has(y.id) - oTejPorze.has(x.id));
    otworz({ rodzaj: 'zamiana', pora, nazwaPory: PORY.find(([id]) => id === pora)[1], posilki: lista, wybrany: teraz?.id || null, zPlanu, nazwaZPlanu: dane.posilki[zPlanu]?.nazwa, zmieniony: !!stan.dni[klucz]?.zamiany && pora in stan.dni[klucz].zamiany });
  },
  wybierzPosilek: (b) => zamienNa(b.dataset.id),
  bezPosilku: () => zamienNa(null),
  wrocDoPlanu: () => zamienNa(undefined),
  mikro: (b) => {
    const swieto = !kluczeMikro(dane, klucz, 'tydzien').includes(klucz), tryb = swieto ? 'tydzien' : wJedzeniu.mikro, dni = kluczeMikro(dane, klucz, tryb), { id } = b.dataset;
    const s = mikroskladniki(dane, wartosciMikro(dane, stan, klucz, tryb)).find((x) => x.id === id);
    otworz({ rodzaj: 'skladnik', s, okres: tryb === 'dzien' ? 'Ten jeden dzień' : `Średnio na dzień, z ${dni.length} dni`, zrodla: zrodlaSkladnika(dane, dni, id, stan.dni), podniesie: s.typ === 'min' && s.stan !== 'dobrze' ? coPodniesie(dane, id) : [], braki: bezWartosci(dane, id), dawka: id === 'witD' ? stan.ustawienia.dawkaD3 : null });
  },
  kupione: (b) => { przelaczKupione(stan, b.dataset.id, kluczDnia(zegar())); zmien(); },
  odznaczListe: (b) => { odznaczListe(dane, stan, b.dataset.id); zmien(); powiedz('Lista odznaczona.'); },

  widokWygladu: (b) => {
    Object.assign(wWygladzie, { zakladka: b.dataset.v, seria: null, sesja: null });
    if (b.dataset.v === 'zdjecia') odswiezZdjecia();
    rysuj();
    scrollTo(0, 0);
  },
  skora: (b) => {
    const { v } = b.dataset;
    odpowiedzOSkorze(stan, kluczDnia(zegar()), v);
    zmien();
    powiedz({ tak: 'Od teraz preparat co drugi trening.', nie: 'Świetnie. Zapytam za tydzień.', wroc: 'Znowu po każdym treningu.' }[v]);
  },
  kosmetyk: (b) => otworz({ rodzaj: 'kosmetyk', id: b.dataset.id }),
  kosmetykStan: (b) => {
    const { v } = b.dataset;
    oznaczKosmetyk(stan, o.id, v, kluczDnia(zegar()));
    if (v === 'konczySie') { zmien(); rysujOkno(); return; }
    schowajOkno();
    zmien();
    powiedz(v === 'kupione' ? 'Jest na półce.' : 'Przeniesione do kupienia.');
  },
  sesja: (b) => { Object.assign(wWygladzie, { sesja: b.dataset.v, seria: null }); rysuj(); },
  seria: (b) => {
    const nazwa = b.dataset.id, i = +b.dataset.v, e = wWygladzie.seria, sesja = biezacaSesja();
    const zrobiona = sesja.cwiczenia.find((c) => c.nazwa === nazwa).serie[i] != null;
    // Pierwsze stuknięcie zalicza serię, następne pozwala ją poprawić, a jeszcze jedno cofa.
    const cofa = zrobiona && e?.nazwa === nazwa && e.i === i;
    let komplet = false;
    if (!zrobiona || cofa) { komplet = przelaczSerie(dane, stan, klucz, sesja.id, nazwa, i); }
    wWygladzie.seria = cofa ? null : { nazwa, i };
    wWygladzie.sesja = sesja.id;
    zmien();
    if (komplet && !zrobiona && !sesja.komplet) powiedz('Cały trening zrobiony. Na Dziś jest już odhaczony.');
    const pole = korzen.querySelector('#w-powt');
    if (pole && !pole.value) pole.focus({ preventScroll: true });
  },
  powtorzenia: (b) => {
    const { nazwa, i } = wWygladzie.seria, c = biezacaSesja().cwiczenia.find((x) => x.nazwa === nazwa), byla = c.serie[i];
    poprawSerie(typeof byla === 'number' ? Math.max(1, byla + +b.dataset.v) : c.zakres.od ?? 1);
    rysuj();
  },
  cofnijSerie: () => {
    const { nazwa, i } = wWygladzie.seria;
    przelaczSerie(dane, stan, klucz, biezacaSesja().id, nazwa, i);
    wWygladzie.seria = null;
    zmien();
  },
  rekord: (b) => otworz({ rodzaj: 'rekord', nazwa: b.dataset.id, wartosc: '', data: kluczDnia(zegar()), dzis: kluczDnia(zegar()) }),
  zapiszRekord: () => {
    const w = dodajWynik(dane, stan, o);
    if (!w) { powiedz('Wpisz samą liczbę, np. 12,34'); return; }
    schowajOkno();
    zmien();
    powiedz(w.rekord ? 'Nowy rekord! Możesz go wrzucić do słoika.' : 'Wynik zapisany.');
  },
  usunWynik: (b) => { usunWynik(stan, b.dataset.id); zmien(); rysujOkno(); },
  wybierzZdjecie: (b) => {
    const { id } = b.dataset, w = wWygladzie, [l, p] = [w.lewe || zdjecia[0].id, w.prawe || zdjecia.at(-1).id];
    if (id === l || id === p) return;
    // Podmieniamy zawsze to starsze stuknięcie, a zdjęcia układają się według daty.
    const nowe = [w.strona === 'lewe' ? p : l, id].sort((x, y) => zdjecia.findIndex((z) => z.id === x) - zdjecia.findIndex((z) => z.id === y));
    Object.assign(w, { lewe: nowe[0], prawe: nowe[1], strona: nowe[0] === id ? 'prawe' : 'lewe' });
    rysuj();
  },
  usunZdjecie: (b) => {
    const { id } = b.dataset, z = zdjecia.find((x) => x.id === id);
    naTak = async () => { schowajOkno(); await usunZdjecie(id); Object.assign(wWygladzie, { lewe: null, prawe: null }); await odswiezZdjecia(); powiedz('Zdjęcie usunięte.'); };
    otworz({ rodzaj: 'pytanie', tytul: 'Usunąć zdjęcie?', tekst: `Zdjęcie z ${krotkaData(z.data)} zniknie z aplikacji na stałe.`, tak: 'Usuń' });
  },

  widokKasy: (b) => { Object.assign(wKasie, { zakladka: b.dataset.v, edycja: false }); rysuj(); scrollTo(0, 0); },
  typWpisu: (b) => { wKasie.typ = b.dataset.v; rysuj(); },
  dodajKwote: (b) => {
    if (!kwota(wKasie.kwota)) { powiedz(wKasie.kwota.trim() ? 'Wpisz samą liczbę, np. 12,50' : 'Najpierw wpisz kwotę.'); korzen.querySelector('#w-kwota').focus(); return; }
    const w = zapiszWpisKasy(stan, { typ: wKasie.typ, kategoria: b.dataset.id, kwota: wKasie.kwota, data: kluczDnia(zegar()) });
    Object.assign(wKasie, { kwota: '', typ: 'wydatek' });
    zmien();
    powiedz(`${w.typ === 'zarobek' ? 'Zarobek' : w.kategoria}: ${zlotych(w.kwota)}. Zostało ${zlotych(kasa(dane, stan).zostalo)}.`);
  },
  edycjaBudzetow: () => { wKasie.edycja = !wKasie.edycja; rysuj(); },
  calaHistoria: () => { wKasie.historia = !wKasie.historia; rysuj(); },
  kwota: (b) => {
    const w = stan.pieniadze.wpisy.find((x) => x.id === b.dataset.id), lista = w.typ === 'zarobek' ? ZAROBKI : kasa(dane, stan).budzety.map((x) => x.nazwa);
    otworz({ rodzaj: 'kwota', ...w, kwota: pokazLiczbe(w.kwota, 2), co: w.co || '', dzis: kluczDnia(zegar()), kategorie: [...new Set([...lista, w.kategoria])] });
  },
  upolowane: (b) => {
    const x = polowanie(dane, stan).lista.find((p) => p.nazwa === b.dataset.id);
    if (x.wpis) { akcje.kwota({ dataset: { id: x.wpis.id } }); return; }
    const { budzety } = kasa(dane, stan), dzis = kluczDnia(zegar());
    otworz({ rodzaj: 'kwota', typ: 'wydatek', kwota: '', co: x.nazwa, vinted: x.nazwa, kategoria: (budzetNaUbrania(budzety) || budzety[0])?.nazwa || 'Inne', data: dzis, dzis, kategorie: budzety.map((k) => k.nazwa) });
    okno.querySelector('#w-kw-kwota').focus();
  },
  kategoriaKwoty: (b) => { o.kategoria = b.dataset.v; rysujOkno(); },
  zapiszKwote: () => {
    if (!zapiszWpisKasy(stan, o)) { powiedz('Wpisz samą liczbę, np. 12,50'); return; }
    schowajOkno();
    zmien();
    powiedz(`Zapisane. Zostało ${zlotych(kasa(dane, stan).zostalo)}.`);
  },
  usunKwote: () => {
    const { id, co, kategoria } = o;
    naTak = () => { usunWpisKasy(stan, id); schowajOkno(); zmien(); powiedz('Wpis usunięty.'); };
    otworz({ rodzaj: 'pytanie', tytul: 'Usunąć wpis?', tekst: `${co || kategoria}, ${o.kwota} zł. Kwota wróci do reszty pieniędzy.`, tak: 'Usuń' });
  },
  etap: (b) => { const zrobiony = przelaczEtap(stan, b.dataset.v, b.dataset.id, kluczDnia(zegar())); zmien(); if (zrobiony) powiedz('Etap ukończony. Możesz go wrzucić do słoika na Dziś.'); },
  sprawa: (b) => { przelaczSprawe(stan, b.dataset.id, kluczDnia(zegar())); zmien(); },
  usunSprawe: (b) => { usunSprawe(stan, b.dataset.id); zmien(); powiedz('Usunięte.'); },

  zamykanie: (b) => { const k = b.dataset.k; otworz({ rodzaj: 'zamykanie', klucz: k, dzis: kluczDnia(zegar()), zadania: zgadnij(dane, stan, k), wstep: zadaniaDnia(dane, stan, k).faza.pierwszeDni, tekst: '' }); },
  popraw: (b) => {
    const z = o.zadania.find((x) => x.id === b.dataset.id);
    z.zrobione = !z.zrobione;
    // Rutyna wieczorna zawiera zęby.
    if (z.id === 'wieczor') for (const x of o.zadania) if (x.id === 'zeby') x.zrobione = z.zrobione;
    rysujOkno();
  },
  zatwierdz: () => {
    const k = o.klucz, przed = modelDzis({ dane, stan, teraz: zegar(), klucz: k }).procent;
    wrzuc(stan, o.tekst, k);
    const wynik = zamknijDzien(dane, stan, k, wybrane());
    const g = nowaGora();
    zmien();
    otworz({ rodzaj: 'wynik', klucz: k, wynik, gora: g });
    g.ustaw(przed, true);
    g.ustaw(wynik.procent);
  },
  fakt: (b) => { wrzucFakt(b.dataset.id); zmien(); if (o) rysujOkno(); powiedz('Wrzucone do słoika.'); },
  pomin: (b) => { pomin(stan, b.dataset.id); zmien(); if (o) rysujOkno(); },

  ciezko: () => { otworz({ rodzaj: 'ciezko', wygrana: wylosuj(stan) }); odliczaj(); },
  inna: () => {
    o.wygrana = wylosuj(stan, o.wygrana?.id);
    okno.querySelector('.wygrana blockquote').textContent = o.wygrana.tekst;
    okno.querySelector('.wygrana small').textContent = krotkaData(o.wygrana.data);
  },
  sloik: () => otworz({ rodzaj: 'sloik' }),
  wyjmij: (b) => { wyjmij(stan, b.dataset.id); zmien(); if (stan.sloik.length) rysujOkno(); else schowajOkno(); },

  ustawienia: () => otworz({ rodzaj: 'ustawienia' }),
  motyw: (b) => { stan.ustawienia.motyw = b.dataset.v; zmien(); rysujOkno(); },
  wstep: () => { stan.ustawienia.pominPierwszeDni = !stan.ustawienia.pominPierwszeDni; zmien(); rysujOkno(); },
  laczenie: () => {
    const k = synchro.konto(), ponownie = !!k && !k.token;
    otworz({ rodzaj: 'laczenie', ponownie, adres: k?.adres || '', klucz: k?.klucz || '', email: k?.email || '', haslo: '', blad: '', trwa: false });
    // Pobieramy zawczasu, bo Safari pozwala kopiować tylko od razu po stuknięciu.
    fetch('baza/tabela.sql').then((r) => (r.ok ? r.text() : '')).then((t) => { przepis = t; }).catch(() => {});
  },
  kopiujPrzepis: async () => powiedz(przepis && await skopiuj(przepis) ? 'Przepis skopiowany. Wklej go w SQL Editor.' : 'Nie udało się skopiować. Sprawdź internet i spróbuj jeszcze raz.'),
  kopiujPolaczenie: async () => powiedz(await skopiuj(opisPolaczenia(synchro.konto())) ? 'Skopiowane, bez hasła. Wklej na telefonie w polu z adresem.' : 'Nie udało się skopiować.'),
  synchronizuj: async () => { const kod = await synchro.synchronizuj(); powiedz(kod ? opisBledu(kod) : 'Wszystko aktualne.'); },
  rozlacz: async () => { await synchro.rozlacz(); if (o?.rodzaj === 'ustawienia') rysujOkno(); rysuj(); powiedz('Rozłączone. Wpisy zostają na tym urządzeniu.'); },
  kopia: zapiszKopie,
  schowaj: () => schowajOkno(),
  tak: () => naTak?.(),
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-akcja]');
  if (b) akcje[b.dataset.akcja]?.(b);
  // Zamykanie stuknięciem obok zgubiłoby poprawki, więc tam działa tylko krzyżyk.
  else if (e.target === okno && !['zamykanie', 'sprawdzian', 'rekord', 'kwota', 'potkniecie', 'laczenie'].includes(o?.rodzaj)) schowajOkno();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'w-trudne') o.tekst = e.target.value;
  const { czas, wpis } = e.target.dataset;
  if (wpis) {
    o[wpis] = e.target.value;
    // Połączenie skopiowane z drugiego urządzenia wypełnia oba pola naraz.
    if (o.rodzaj === 'laczenie' && ['adres', 'klucz'].includes(wpis)) {
      const { adres, klucz } = rozpoznaj(e.target.value);
      if (adres && klucz) { Object.assign(o, { adres, klucz }); rysujOkno(); okno.querySelector('#w-lacz-email').focus(); return; }
    }
    okno.querySelector('[data-zapis]').disabled = !{ sprawdzian: gotowySprawdzian, rekord: gotowyRekord, kwota: gotowaKwota, potkniecie: gotowePotkniecie, laczenie: gotoweLaczenie }[o.rodzaj](o);
  }
  if ('kwota' in e.target.dataset) wKasie.kwota = e.target.value;
  if ('suwakPole' in e.target.dataset) przesunSuwak(e.target.closest('[data-suwak]'), +e.target.value);
  if (!czas) return;
  o[czas] = e.target.value;
  o.proba = probaTreningu();
  okno.querySelector('.podglad').innerHTML = podgladTreningu(o);
  okno.querySelector('[data-akcja=dodajTrening]').disabled = !o.proba || !!o.proba.problem;
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.dataset.formularz === 'laczenie') { polaczUrzadzenia(); return; }
  const pole = e.target.elements.tekst;
  if (e.target.dataset.formularz === 'sprawa') {
    if (!dodajSprawe(stan, pole.value)) return;
    zmien();
    return;
  }
  if (e.target.dataset.formularz === 'raport') {
    zapiszOdpowiedzTygodnia(pole.value);
    zmien();
    powiedz('Zapisane w raporcie.');
    return;
  }
  if (e.target.dataset.formularz !== 'sloik') return;
  // W Postępie nie widać wybranego dnia, więc wpis dostaje dzisiejszą datę.
  const dzis = kluczDnia(zegar());
  if (!wrzuc(stan, pole.value, ekran === 'postep' || klucz > dzis ? dzis : klucz)) return;
  pole.value = '';
  zmien();
  powiedz('Wrzucone do słoika.');
});
document.addEventListener('change', (e) => {
  const { pole, zakup, czego } = e.target.dataset;
  if ('odpowiedz' in e.target.dataset) {
    // Podmieniamy sam podgląd, żeby nie zabrać przycisku spod palca.
    zapiszOdpowiedzTygodnia(e.target.value);
    zapisz();
    korzen.querySelector('#tekst-claude').textContent = postepTeraz().tekst;
    return;
  }
  if (zakup) {
    if (!poprawZakup(dane, stan, zakup, czego, e.target.value)) powiedz('Wpisz samą liczbę, np. 7,99');
    zapisz();
    // Przerysowanie zabrałoby fokus z następnego pola, więc zmieniamy tylko to pole i sumy.
    const z = zakupy(dane, stan, kluczDnia(zegar()));
    for (const l of z.listy) korzen.querySelector(`[data-suma="${l.id}"]`).innerHTML = sumaListy(l);
    e.target.value = pokazLiczbe(z.listy.flatMap((l) => l.lista).find((x) => x.id === zakup)[czego], 3).replace('–', '');
    return;
  }
  const { kg, budzet } = e.target.dataset;
  if (kg) {
    const n = ustawCiezar(dane, stan, klucz, biezacaSesja().id, kg, e.target.value);
    if (n == null && e.target.value.trim()) powiedz('Wpisz samą liczbę, np. 7,5');
    e.target.value = pokazLiczbe(stanSesji(dane, stan, klucz, biezacaSesja().id).cwiczenia.find((c) => c.nazwa === kg).kg, 2).replace('–', '');
    zapisz();
    return;
  }
  if ('powt' in e.target.dataset) {
    poprawSerie(e.target.value);
    // Przerysowanie po stuknięciu w następny przycisk, żeby go nie zgubić.
    const { nazwa, i } = wWygladzie.seria, x = biezacaSesja().cwiczenia.find((c) => c.nazwa === nazwa).serie[i];
    e.target.value = typeof x === 'number' ? x : '';
    const kafel = korzen.querySelector('.seria.wybrana');
    if (typeof x === 'number') kafel.innerHTML = `<b>${x}</b>`;
    return;
  }
  if (budzet) {
    const nazwa = budzet === '*start' ? null : budzet;
    if (!ustawBudzet(stan, nazwa, e.target.value)) powiedz('Wpisz samą liczbę, np. 150');
    zapisz();
    const k = kasa(dane, stan);
    e.target.value = pokazLiczbe(nazwa === null ? k.start : k.budzety.find((x) => x.nazwa === nazwa).limit, 2);
    return;
  }
  if ('dawka' in e.target.dataset) { stan.ustawienia.dawkaD3 = e.target.value.trim(); zapisz(); return; }
  if (pole) {
    const v = zapiszWpis(stan, klucz, pole, e.target.value);
    if (pole !== 'dziennik') {
      if (v == null && e.target.value.trim()) powiedz('Wpisz samą liczbę, np. 7,5');
      e.target.value = v == null ? '' : pokazLiczbe(v, 2);
    }
    zapisz();
  } else if (e.target.type === 'file') {
    if ('zdjecie' in e.target.dataset) noweZdjecie(e.target.files[0]); else wgraj(e.target.files[0]);
    e.target.value = '';
  }
});
document.addEventListener('toggle', (e) => {
  const id = e.target.dataset?.szczegoly;
  if (id) otwarte[e.target.open ? 'add' : 'delete'](id);
}, true);

// Zegar i północ. W trakcie pisania ekranu nie ruszamy.
function odswiez() {
  if (!dane || document.hidden) return;
  const dzis = kluczDnia(zegar());
  if (dzis !== dzisiaj) {
    if (klucz === dzisiaj) { klucz = dzis; odRazu = true; }
    dzisiaj = dzis;
  }
  if (domknijMinione(dane, stan, zegar())) zapisz();
  if (!pisze()) rysuj();
  if (!okno.open) pokazSzczyt();
}
setInterval(odswiez, 30000);
document.addEventListener('visibilitychange', () => { odswiez(); if (document.hidden) synchro.wypchnij(); else synchro.synchronizuj(); });
setInterval(() => { if (!document.hidden) synchro.synchronizuj(); }, CO_ILE);
addEventListener('online', synchro.synchronizuj);
// Druga karta coś zapisała: bierzemy nowszy zapis, żeby go nie nadpisać.
addEventListener('storage', (e) => { if (e.key === KLUCZ_STANU || e.key === null) { ({ dane, stan } = wczytaj(localStorage)); if (!okno.open) rysuj(); } });

if (dane) {
  const domkniete = domknijMinione(dane, stan, zegar());
  if (dolaczWydatki(stan, dane).dodane || domkniete) zapisz();
  navigator.storage?.persist?.();
}
rysuj();
if (dane) pokazSzczyt();
synchro.synchronizuj();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
