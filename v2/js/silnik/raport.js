// Raport tygodnia: co wyszło, co zmienić, porównanie z poprzednim tygodniem i tekst do skopiowania.
import { DNI_PELNE, MIESIACE, dodajDni, ileDni, kluczDnia, minutaDnia, poniedzialek, zKlucza } from './daty.js';
import { odmiana, pokazLiczbe } from './liczby.js';
import { pelne, sredniaZ, tydzienDni } from './historia.js';
import { SZCZYTY, licznikDni, licznikZDanych, nazwaLicznika } from './postep.js';
import { rekordy } from './cwiczenia.js';
import { sciezki, sprawy } from './cele.js';

export const PORA_RAPORTU = 17 * 60;
const NAZWY = { trening: 'Trening w klubie', treningDom: 'Trening w domu', nauka: 'Nauka szkolna', przeglad: 'Przegląd tygodnia', korepetycje: 'Korepetycje' };
const PYTANIA = ['Co w tym tygodniu dało Ci najwięcej?', 'Z czego możesz zrezygnować, żeby było lżej?', 'Co chcesz powtórzyć w przyszłym tygodniu?', 'Kiedy w tym tygodniu było najspokojniej?'];

export const czyGotowy = (pon, teraz) => {
  const dzis = kluczDnia(teraz), koniec = dodajDni(pon, 6);
  return dzis > koniec || (dzis === koniec && minutaDnia(teraz) >= PORA_RAPORTU);
};
const maDni = (h, pon) => tydzienDni(h, pon).some((d) => d.jest);
export const tygodnieZDanymi = (h) => [...new Set(h.klucze.map(poniedzialek))];

// Najpierw ostatni gotowy raport, a gdy go jeszcze nie ma, to bieżący tydzień „na razie”.
export function domyslnyTydzien(h, teraz) {
  const ten = poniedzialek(h.dzis), gotowy = czyGotowy(ten, teraz) ? ten : dodajDni(ten, -7);
  return maDni(h, gotowy) ? gotowy : ten;
}
// Zaproszenie na ekranie Dziś: od niedzieli 17:00 do końca poniedziałku, dopóki raport nie był otwarty.
export function raportCzeka(stan, h, teraz) {
  const dzien = zKlucza(h.dzis).getDay(), ten = poniedzialek(h.dzis), pon = dzien === 0 ? ten : dodajDni(ten, -7);
  return dzien <= 1 && czyGotowy(pon, teraz) && maDni(h, pon) && !stan.raporty[pon]?.obejrzany ? pon : null;
}

export function opisTygodnia(pon) {
  const a = zKlucza(pon), b = zKlucza(dodajDni(pon, 6)), m = (d) => MIESIACE[d.getMonth()];
  return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${m(b)}` : `${a.getDate()} ${m(a)} – ${b.getDate()} ${m(b)}`;
}

// Ile razy każda rzecz była w planie i ile razy się udała.
function rzeczy(dni) {
  const mapa = new Map();
  for (const d of dni) {
    for (const z of d.zadania) {
      if (z.blok) continue;
      const r = mapa.get(z.id) || { id: z.id, nazwa: NAZWY[z.id] || z.nazwa.replace(/\s*\(.*?\)/g, ''), razem: 0, zrobione: 0 };
      r.razem++;
      if (z.zrobione) r.zrobione++;
      mapa.set(z.id, r);
    }
  }
  return [...mapa.values()];
}
const suma = (dni, pole) => dni.reduce((s, d) => s + (d[pole] || 0), 0);
const ileTreningow = (dni) => dni.reduce((s, d) => s + !!d.zrobione?.trening + !!d.zrobione?.treningDom, 0);
const cele = (dane) => (dane.cele || []).filter((c) => c.tygodniowoH && ['trading', 'robot'].includes(c.id));

function liczby(dane, dni, przed) {
  const [z, zp] = [pelne(dni), pelne(przed)], sa = przed.some((d) => d.jest), wtedy = (v) => (sa ? v : null);
  return [
    { id: 'procent', nazwa: 'Wykonanie planu', teraz: sredniaZ(z, 'procent'), przed: sredniaZ(zp, 'procent'), jednostka: '%', miejsca: 0 },
    { id: 'metry', nazwa: 'Metry na szlaku', teraz: suma(dni, 'metry'), przed: wtedy(suma(przed, 'metry')), jednostka: ' m', miejsca: 0, sumowane: true },
    { id: 'sen', nazwa: 'Sen', teraz: sredniaZ(dni, 'sen'), przed: sredniaZ(przed, 'sen'), jednostka: ' h', miejsca: 1 },
    { id: 'waga', nazwa: 'Waga', teraz: sredniaZ(dni, 'waga'), przed: sredniaZ(przed, 'waga'), jednostka: ' kg', miejsca: 1, prywatne: 'waga' },
    { id: 'energia', nazwa: 'Energia', teraz: sredniaZ(dni, 'energia'), przed: sredniaZ(przed, 'energia'), jednostka: ' na 5', miejsca: 1 },
    { id: 'nastroj', nazwa: 'Nastrój', teraz: sredniaZ(dni, 'nastroj'), przed: sredniaZ(przed, 'nastroj'), jednostka: ' na 5', miejsca: 1 },
    { id: 'treningi', nazwa: 'Treningi', teraz: ileTreningow(dni), przed: wtedy(ileTreningow(przed)), jednostka: '', miejsca: 0, sumowane: true },
    ...cele(dane).map((c) => ({ id: c.id, nazwa: c.id === 'robot' ? 'Robot' : c.nazwa, teraz: suma(dni, c.id), przed: wtedy(suma(przed, c.id)), jednostka: ' h', miejsca: 1, cel: c.tygodniowoH, sumowane: true })),
  ].filter((x) => (x.sumowane ? x.teraz || x.przed : x.teraz != null))
    .map((x) => {
      const m = 10 ** x.miejsca, r = (v) => Math.round(v * m) / m;
      return { ...x, zmiana: x.przed == null ? null : Math.round((r(x.teraz) - r(x.przed)) * m) / m };
    });
}
export const pisz = (x, v = x.teraz) => `${pokazLiczbe(v, x.miejsca)}${x.jednostka}`;

function coWyszlo(dane, stan, r) {
  const { pon, koniec, dni, zamkniete, teraz } = r, lista = [], wTym = (k) => !!k && k >= pon && k <= koniec;
  const dodaj = (sila, tekst, prywatne = null) => lista.push({ sila, tekst, prywatne });
  for (const s of SZCZYTY) if (wTym(stan.szczyty[s.id]?.data)) dodaj(100, `Zdobyty szczyt: ${s.nazwa}, ${s.metry} m`);
  for (const x of rekordy(dane, stan)) if (x.poprawa && wTym(x.najlepszy?.data)) dodaj(95, `Rekord, ${x.nazwa.replace(/\s*max$/i, '')}: ${pokazLiczbe(x.najlepszy.wartosc, x.miejsca)} ${x.jednostka}`);
  for (const s of sciezki(dane, stan)) for (const e of s.etapy) if (wTym(e.zrobione)) dodaj(90, s.id === 'ksiazki' ? `Książka przeczytana: ${e.nazwa}` : `Etap ukończony: ${e.nazwa}`);
  const l = r.licznik;
  if (l && !l.wTygodniu && l.dni >= 1) dodaj(85, `${l.nazwa}: ${l.dni}${r.gotowy && l.dni >= 7 ? ', cały tydzień czysty' : ''}`, 'licznik');
  const zaliczone = zamkniete.filter((d) => d.zaliczony).length, pelnych = zamkniete.filter((d) => d.procent === 100).length, ile = zamkniete.length;
  if (ile >= 3 && zaliczone === ile) dodaj(80, `Każdy dzień zaliczony: ${ile} z ${ile}`);
  else if (zaliczone >= 3) dodaj(45, `Zaliczone dni: ${zaliczone} z ${ile}`);
  if (pelnych) dodaj(75, `Pełne dni na 100%: ${pelnych}`);
  for (const x of teraz) if (x.cel && x.teraz >= x.cel) dodaj(72, `${x.nazwa}: ${pisz(x)} przy celu ${x.cel} h`);
  const p = teraz.find((x) => x.id === 'procent'), sen = teraz.find((x) => x.id === 'sen');
  if (p?.zmiana >= 3) dodaj(70, `Wykonanie planu w górę: z ${pisz(p, p.przed)} na ${pisz(p)}`);
  if (sen && r.celSnu && sen.teraz >= r.celSnu) dodaj(65, `Sen: średnio ${pisz(sen)} przy celu ${r.celSnu} h`);
  const dobre = r.rzeczy.filter((x) => x.razem >= 3 && x.zrobione / x.razem >= 0.8).sort((a, b) => b.zrobione / b.razem - a.zrobione / a.razem || b.razem - a.razem).slice(0, 2);
  for (const x of dobre) dodaj(40 + 20 * (x.zrobione / x.razem), `${x.nazwa}: ${x.zrobione} z ${x.razem} dni`);
  const zalatwione = sprawy(dane, stan).zalatwione.filter((s) => wTym(s.zrobione)).length, wygrane = stan.sloik.filter((w) => wTym(w.data)).length;
  if (zalatwione) dodaj(38, `Załatwione sprawy: ${zalatwione}`);
  const naj = [...zamkniete].sort((a, b) => b.procent - a.procent)[0];
  if (ile >= 2 && naj.procent >= 50) dodaj(35, `Najlepszy dzień: ${DNI_PELNE[zKlucza(naj.klucz).getDay()]}, ${naj.procent}%`);
  if (wygrane) dodaj(30, `Do słoika: ${wygrane} ${odmiana(wygrane, 'wygrana', 'wygrane', 'wygranych')}`);
  if (dni.length && !lista.length && suma(dni, 'metry')) dodaj(10, `Na szlaku: +${suma(dni, 'metry')} m`);
  return lista.sort((a, b) => b.sila - a.sila).slice(0, 3);
}

function doZmiany(r) {
  const sen = r.teraz.find((x) => x.id === 'sen'), brak = sen && r.celSnu ? r.celSnu - sen.teraz : 0;
  const zSnu = { id: 'sen', nazwa: 'Sen', tekst: `Sen: średnio ${sen && pisz(sen)}, a cel to ${r.celSnu} h.`, pytanie: 'Co w tym tygodniu najczęściej zabierało Ci sen?' };
  if (r.dni.filter((d) => d.sen != null).length >= 3 && brak >= 1) return zSnu;
  const x = r.rzeczy.filter((z) => z.razem >= 3 && z.zrobione / z.razem < 0.7).sort((a, b) => a.zrobione / a.razem - b.zrobione / b.razem || b.razem - a.razem)[0];
  if (!x) return brak >= 0.5 && r.dni.filter((d) => d.sen != null).length >= 3 ? zSnu : null;
  // Następny krok ma być mały: dwa dni więcej niż teraz, a nie od razu komplet.
  const cel = Math.min(x.razem, x.zrobione + 2);
  return { id: x.id, nazwa: x.nazwa, tekst: `${x.nazwa}: ${x.zrobione} z ${x.razem} dni. W przyszłym tygodniu wystarczy ${cel}.`, pytanie: `„${x.nazwa}”: co najczęściej przeszkadzało?` };
}

export function raport(dane, stan, h, pon, chwila) {
  const dni = tydzienDni(h, pon).filter((d) => d.jest), przed = tydzienDni(h, dodajDni(pon, -7)), koniec = dodajDni(pon, 6);
  const zamkniete = pelne(dni), l = licznikZDanych(dane), celSnu = dane.cele?.find((c) => c.id === 'sen')?.godziny || null;
  const r = { pon, koniec, opis: opisTygodnia(pon), gotowy: czyGotowy(pon, chwila), dni, zamkniete, celSnu, teraz: liczby(dane, dni, przed), jestPoprzedni: przed.some((d) => d.jest), rzeczy: rzeczy(zamkniete) };
  // Licznik liczymy na koniec tego tygodnia, a nie na dziś.
  const kres = new Date(Math.min(chwila, new Date(zKlucza(dodajDni(koniec, 1)) - 60000)));
  if (l && l.koniec.slice(0, 10) <= koniec) {
    const n = licznikDni(l.koniec, stan.potkniecia, kres);
    r.licznik = { nazwa: nazwaLicznika(dane), dni: n.dni, rekord: n.rekord, wTygodniu: stan.potkniecia.filter((p) => p.slice(0, 10) >= pon && p.slice(0, 10) <= koniec).length };
  }
  r.wyszlo = coWyszlo(dane, stan, r);
  r.zmiana = doZmiany(r);
  const zapisany = stan.raporty[pon];
  r.pytanie = zapisany?.odpowiedz ? zapisany.pytanie : r.zmiana?.pytanie || PYTANIA[Math.abs(Math.floor(ileDni('2024-01-01', pon) / 7)) % PYTANIA.length];
  r.odpowiedz = zapisany?.odpowiedz || '';
  r.zdania = dni.filter((d) => d.dziennik).map((d) => ({ klucz: d.klucz, tekst: d.dziennik }));
  return r;
}
export function zapiszOdpowiedz(stan, pon, pytanie, tekst) {
  const r = stan.raporty[pon] ||= {}, t = String(tekst || '').trim();
  if (t) Object.assign(r, { pytanie, odpowiedz: t }); else { delete r.pytanie; delete r.odpowiedz; }
}
export const obejrzyjRaport = (stan, pon) => { (stan.raporty[pon] ||= {}).obejrzany = true; };

// Zwykły tekst do wklejenia. Licznik, waga i własne zdania wchodzą tylko wtedy, gdy są zaznaczone.
export function tekstDlaClaude(r, w, wybor) {
  const wolno = (x) => !x.prywatne || wybor[x.prywatne], rok = r.koniec.slice(0, 4), linie = [];
  const czesc = (tytul, lista) => { if (lista.length) linie.push('', tytul, ...lista.map((x) => `- ${x}`)); };
  const krotko = (k) => { const d = zKlucza(k); return `${DNI_PELNE[d.getDay()]} ${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`; };
  linie.push(`Mój tydzień: ${r.opis} ${rok}. To podsumowanie z mojej aplikacji z planem dnia.`);
  linie.push(`${r.gotowy ? '' : 'Tydzień jeszcze trwa. '}Dni z wpisami: ${r.dni.length}. Procent mówi, ile z planu dnia odhaczyłem.`);
  czesc(`Liczby${r.jestPoprzedni ? ' (w nawiasie poprzedni tydzień)' : ''}:`, r.teraz.filter(wolno).map((x) => `${x.nazwa}: ${pisz(x)}${x.cel ? `, cel ${x.cel} h` : x.id === 'sen' && r.celSnu ? `, cel ${r.celSnu} h` : ''}${x.przed == null ? '' : ` (${pisz(x, x.przed)})`}`));
  if (wybor.licznik && r.licznik) czesc(`${r.licznik.nazwa}:`, [`teraz ${r.licznik.dni}, rekord ${r.licznik.rekord}, potknięcia w tym tygodniu: ${r.licznik.wTygodniu}`]);
  czesc('Dzień po dniu:', r.dni.map((d) => `${krotko(d.klucz)}: ${[`${d.procent}%${d.trwa ? ' na razie' : ''}`, d.sen != null && `sen ${pokazLiczbe(d.sen, 2)} h`, d.energia != null && `energia ${d.energia}/5`, d.nastroj != null && `nastrój ${d.nastroj}/5`, wybor.waga && d.waga != null && `waga ${pokazLiczbe(d.waga, 1)} kg`].filter(Boolean).join(', ')}`));
  czesc('Co wyszło:', r.wyszlo.filter(wolno).map((x) => x.tekst));
  czesc('Do zmiany:', r.zmiana ? [r.zmiana.tekst] : []);
  if (wybor.zdania) {
    czesc('Moje zdania o dniach:', r.zdania.map((z) => `${krotko(z.klucz)}: ${z.tekst}`));
    czesc(r.pytanie, r.odpowiedz ? [r.odpowiedz] : []);
  }
  czesc(`Zależności z ${w.dni} dni (tak było w te dni, to nie musi być przyczyna):`, w.lista.map((x) => `${x.zdanie} Dni: ${x.grupy.map((g) => g.ile).join(' i ')}.`));
  linie.push('', 'Co poprawić w przyszłym tygodniu? Podaj najwyżej 3 konkretne rzeczy, krótko i po polsku.');
  return linie.join('\n');
}
