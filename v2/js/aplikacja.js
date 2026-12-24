// Łączy silnik z ekranem: czyta i zapisuje dane, obsługuje stuknięcia i okna.
import { dzienTygodnia, kluczDnia, minutaDnia, naGodzine, naMinuty } from './silnik/daty.js';
import { dzienDoZmiany, przelacz, zapiszWpis } from './silnik/stan.js';
import { zadaniaDnia } from './silnik/zadania.js';
import { czyTreningKlub, planDnia } from './silnik/plan.js';
import { godzinyTreningu, wstawTrening } from './silnik/trening.js';
import { przedmioty, usunSprawdzian, zapiszSprawdzian } from './silnik/nauka.js';
import { SZCZYTY, domknijMinione, droga, metry, seria, zamknijDzien } from './silnik/postep.js';
import { poraZamkniecia, przymierz, zgadnij } from './silnik/zamykanie.js';
import { pomin, propozycje, ratunek, wrzuc, wyjmij, wylosuj } from './silnik/sloik.js';
import { eksportuj, wczytajPlik } from './silnik/import.js';
import { dolaczStare } from './silnik/migracja.js';
import { pokazLiczbe } from './silnik/liczby.js';
import { KLUCZ_STANU, wczytaj, zapiszDane, zapiszStan } from './magazyn.js';
import { modelDzis } from './widoki/dzis-model.js';
import { ekranDzis, ekranStartowy, ekranWkrotce } from './widoki/dzis.js';
import { nowaGora } from './widoki/gora.js';
import { INNY, gotowySprawdzian, krotkaData, oknoCiezko, oknoOpoznienia, oknoPytania, oknoSloika, oknoSprawdzianu, oknoSzczytu, oknoTreningu, oknoUstawien, oknoWyniku, oknoZamykania, podgladTreningu } from './widoki/okna.js';

const korzen = document.getElementById('aplikacja'), okno = document.getElementById('okno'), napis = document.getElementById('komunikat');
const gora = nowaGora();
const otwarte = new Set();
const zegar = () => new Date();
let { dane, stan } = wczytaj(localStorage);
let ekran = 'dzis', klucz = kluczDnia(zegar()), dzisiaj = klucz, odRazu = true, toast, odliczanie, naTak;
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
  try { zapiszStan(localStorage, stan); return true; } catch { powiedz('Nie udało się zapisać. Zwolnij miejsce w urządzeniu.'); return false; }
}
const zmien = () => { zapisz(); return rysuj(); };

function rysuj() {
  document.documentElement.dataset.motyw = stan.ustawienia.motyw;
  if (!dane) {
    korzen.innerHTML = ekranStartowy(Object.keys(stan.dni).length > 0);
    korzen.querySelector('[data-gora]').append(gora.svg);
    gora.ustaw(0, true);
    return null;
  }
  const m = modelDzis({ dane, stan, teraz: zegar(), klucz });
  if (ekran !== 'dzis') {
    korzen.innerHTML = ekranWkrotce(ekran);
    korzen.querySelector('[data-gora]').append(gora.svg);
    gora.ustaw(m.procent, true);
    odRazu = true;
    return m;
  }
  const fokus = document.activeElement?.closest?.('[data-akcja],[id]');
  const znacznik = fokus && korzen.contains(fokus) ? (fokus.id ? `#${fokus.id}` : `[data-akcja="${fokus.dataset.akcja}"]${['id', 'k', 'pole', 'v'].filter((a) => fokus.dataset[a]).map((a) => `[data-${a}="${CSS.escape(fokus.dataset[a])}"]`).join('')}`) : null;
  const pisane = korzen.querySelector('#w-sloik')?.value;
  const byly = new Map([...korzen.querySelectorAll('[data-blok]')].map((e) => [e.dataset.blok, e.getBoundingClientRect()]));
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
    zamykanie: () => oknoZamykania({ ...o, proba: przymierz(dane, stan, o.klucz, wybrane()) }),
    wynik: () => oknoWyniku({ ...o, droga: droga(metry(dane, stan)), seria: seria(dane, stan, zegar()), propozycje: propozycje(dane, stan, zegar()).filter((p) => !p.fakt.startsWith('szczyt-')) }),
    szczyt: () => oknoSzczytu({ ...stan.szczyty[o.id], szczyt: SZCZYTY.find((s) => s.id === o.id), nastepny: SZCZYTY[SZCZYTY.findIndex((s) => s.id === o.id) + 1], wSloiku: !propozycje(dane, stan, zegar()).some((p) => p.fakt === `szczyt-${o.id}`) }),
    ciezko: () => oknoCiezko({ wygrana: o.wygrana, ile: stan.sloik.length, ratunek: ratunek(dane) }),
    sloik: () => oknoSloika(stan),
    ustawienia: () => oknoUstawien({ motyw: stan.ustawienia.motyw, wstep: !stan.ustawienia.pominPierwszeDni, pora: naGodzine(poraZamkniecia(dane)), komunikat: o.komunikat || '' }),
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

/* Pliki */
async function wgraj(plik) {
  const blad = (t) => { const e = (okno.open ? okno : korzen).querySelector('.blad'); if (e) e.textContent = t; };
  if (!plik) return;
  const w = wczytajPlik(await plik.text(), kluczDnia(zegar()));
  if (w.rodzaj === 'blad') { blad(w.bledy.slice(0, 3).join(' ')); return; }
  const gotowe = (t) => {
    if (dane) domknijMinione(dane, stan, zegar());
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
    otworz({ rodzaj: 'pytanie', tytul: 'Wczytać kopię?', tekst: `Kopia zastąpi obecne wpisy na tym urządzeniu. Jest w niej ${Object.keys(w.stan.dni).length} zapisanych dni, a tutaj ${Object.keys(stan.dni).length}.`, tak: 'Wczytaj kopię' });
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
  dzien: (b) => { klucz = b.dataset.k; odRazu = true; rysuj(); },
  minimum: () => { const d = dzienDoZmiany(stan, klucz); d.tylkoMinimum = !d.tylkoMinimum; delete d.wynik; zmien(); },
  skala: (b) => { const { pole, v } = b.dataset; zapiszWpis(stan, klucz, pole, stan.dni[klucz]?.wpisy?.[pole] === +v ? '' : v); zmien(); },
  ekran: (b) => {
    if (b.dataset.id === ekran) { scrollTo({ top: 0, behavior: spokojnie() ? 'auto' : 'smooth' }); return; }
    ekran = b.dataset.id;
    rysuj();
    scrollTo(0, 0);
    korzen.querySelector('.menu [aria-current]').focus({ preventScroll: true });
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
    otworz({ rodzaj: 'sprawdzian', id: s?.id || '', typ: s?.rodzaj || 'sprawdzian', przedmiot: s ? (znany ? s.przedmiot : INNY) : '', inny: znany ? '' : s.przedmiot, data: s?.data || '', temat: s?.temat || '', przedmioty: lista, dzis: kluczDnia(zegar()) });
  },
  rodzajSprawdzianu: (b) => { o.typ = b.dataset.v; rysujOkno(); },
  przedmiot: (b) => { o.przedmiot = b.dataset.v; rysujOkno(); if (o.przedmiot === INNY) okno.querySelector('#w-sp-inny').focus(); },
  zapiszSprawdzian: () => {
    if (o.data < o.dzis) { powiedz('Ta data już minęła.'); return; }
    if (!zapiszSprawdzian(stan, { id: o.id, data: o.data, rodzaj: o.typ, przedmiot: o.przedmiot === INNY ? o.inny : o.przedmiot, temat: o.temat })) { powiedz('Wpisz przedmiot i datę.'); return; }
    schowajOkno();
    zmien();
    powiedz('Zapisane. Nauka w planie jest ustawiona.');
  },
  usunSprawdzian: () => { usunSprawdzian(stan, o.id); schowajOkno(); zmien(); powiedz('Usunięte.'); },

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
  kopia: zapiszKopie,
  schowaj: () => schowajOkno(),
  tak: () => naTak?.(),
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-akcja]');
  if (b) akcje[b.dataset.akcja]?.(b);
  // Zamykanie stuknięciem obok zgubiłoby poprawki, więc tam działa tylko krzyżyk.
  else if (e.target === okno && !['zamykanie', 'sprawdzian'].includes(o?.rodzaj)) schowajOkno();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'w-trudne') o.tekst = e.target.value;
  const { czas, wpis } = e.target.dataset;
  if (wpis) {
    o[wpis] = e.target.value;
    okno.querySelector('[data-akcja=zapiszSprawdzian]').disabled = !gotowySprawdzian(o);
  }
  if (!czas) return;
  o[czas] = e.target.value;
  o.proba = probaTreningu();
  okno.querySelector('.podglad').innerHTML = podgladTreningu(o);
  okno.querySelector('[data-akcja=dodajTrening]').disabled = !o.proba || !!o.proba.problem;
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.dataset.formularz !== 'sloik') return;
  const pole = e.target.elements.tekst;
  if (!wrzuc(stan, pole.value, klucz > kluczDnia(zegar()) ? kluczDnia(zegar()) : klucz)) return;
  pole.value = '';
  zmien();
  powiedz('Wrzucone do słoika.');
});
document.addEventListener('change', (e) => {
  const { pole } = e.target.dataset;
  if (pole) {
    const v = zapiszWpis(stan, klucz, pole, e.target.value);
    if (pole !== 'dziennik') {
      if (v == null && e.target.value.trim()) powiedz('Wpisz samą liczbę, np. 7,5');
      e.target.value = v == null ? '' : pokazLiczbe(v, 2);
    }
    zapisz();
  } else if (e.target.type === 'file') {
    wgraj(e.target.files[0]);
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
  const dzis = kluczDnia(zegar()), pisze = document.activeElement?.matches?.('input:not([type=file])');
  if (dzis !== dzisiaj) {
    if (klucz === dzisiaj) { klucz = dzis; odRazu = true; }
    dzisiaj = dzis;
  }
  if (domknijMinione(dane, stan, zegar())) zapisz();
  if (!pisze) rysuj();
  if (!okno.open) pokazSzczyt();
}
setInterval(odswiez, 30000);
document.addEventListener('visibilitychange', odswiez);
// Druga karta coś zapisała: bierzemy nowszy zapis, żeby go nie nadpisać.
addEventListener('storage', (e) => { if (e.key === KLUCZ_STANU || e.key === null) { ({ dane, stan } = wczytaj(localStorage)); if (!okno.open) rysuj(); } });

if (dane) {
  if (domknijMinione(dane, stan, zegar())) zapisz();
  navigator.storage?.persist?.();
}
rysuj();
if (dane) pokazSzczyt();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
