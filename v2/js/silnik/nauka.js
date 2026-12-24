// Nauka szkolna: plan lekcji, przedmiot na każdy dzień i bloki zarezerwowane przed sprawdzianami.
import { DNI, dodajDni, dzienTygodnia, naMinuty, zKlucza } from './daty.js';
import { planDnia } from './plan.js';

export const RODZAJE = { sprawdzian: { nazwa: 'Sprawdzian', bloki: 3 }, kartkowka: { nazwa: 'Kartkówka', bloki: 1 } };
const ILE_WCZESNIEJ = 7;
const ILE_NAPRZOD = 30;
const KIEDY = ['w niedzielę', 'w poniedziałek', 'we wtorek', 'w środę', 'w czwartek', 'w piątek', 'w sobotę'];

const blokNauki = (b) => b.typ === 'elastyczne' && b.obszar === 'szkola';
const mala = (t) => t[0].toLowerCase() + t.slice(1);
const jestNauka = (dane, k) => { const p = planDnia(dane, k); return !p.tylkoMinimum && p.os.some(blokNauki); };

export const przedmioty = (dane) => dane.nauka?.szkola?.przedmioty || [];
export const mowDzien = (k) => KIEDY[zKlucza(k).getDay()];

// Lekcje danego dnia z planu lekcji. W przerwie, w dni wolne i bez planu w danych jest pusto.
export function lekcjeDnia(dane, k) {
  const lekcje = dane.nauka?.szkola?.lekcje?.[dzienTygodnia(k)];
  if (!lekcje?.length) return [];
  const p = planDnia(dane, k);
  return p.rodzaj === 'szkola' && !p.tylkoMinimum ? lekcje.map((l) => ({ ...l, odMin: naMinuty(l.od), doMin: naMinuty(l.do) })) : [];
}

const ILE_SZUKAC = 60;
export function nastepneLekcje(dane, od, przedmiot, ile = 1) {
  const wynik = [];
  for (let i = 1; i <= ILE_SZUKAC && wynik.length < ile; i++) {
    const k = dodajDni(od, i), l = lekcjeDnia(dane, k).find((x) => x.przedmiot === przedmiot);
    if (l) wynik.push({ klucz: k, od: l.od });
  }
  return wynik;
}
export function nastepnyDzienLekcji(dane, od) {
  for (let i = 1; i <= ILE_SZUKAC; i++) if (lekcjeDnia(dane, dodajDni(od, i)).length) return dodajDni(od, i);
  return null;
}

// Pozostałe przedmioty z planu lekcji, z których może być sprawdzian.
export function innePrzedmioty(dane) {
  const s = dane.nauka?.szkola || {}, pomin = [...(s.przedmioty || []), ...(s.bezSprawdzianow || [])];
  return [...new Set(Object.values(s.lekcje || {}).flat().map((l) => l.przedmiot))].filter((p) => !pomin.includes(p)).sort((a, b) => a.localeCompare(b, 'pl'));
}

// Rozdziela przedmioty na dni z nauką tak, żeby każdy wypadł jak najbliżej przed swoją lekcją,
// a żaden się nie powtórzył, dopóki reszta czeka.
const pamiec = new WeakMap();
export function tydzienNauki(dane) {
  const s = dane.nauka?.szkola;
  if (!s?.lekcje || !s.przedmioty?.length) return s?.tydzien || {};
  if (pamiec.has(s)) return pamiec.get(s);
  const dni = [...DNI.slice(1), DNI[0]].filter((d) => dane.tydzienSzkolny.dni[d].some(blokNauki));
  const zaIle = (d, p) => { for (let i = 1; i <= 7; i++) if (s.lekcje[DNI[(DNI.indexOf(d) + i) % 7]]?.some((l) => l.przedmiot === p)) return i; return 8; };
  let najlepszy = { koszt: Infinity, wybor: [] };
  const szukaj = (i, wolne, wybor, koszt) => {
    if (koszt >= najlepszy.koszt) return;
    if (i === dni.length) { najlepszy = { koszt, wybor }; return; }
    const pula = wolne.length ? wolne : s.przedmioty;
    for (const p of pula) szukaj(i + 1, pula.filter((x) => x !== p), [...wybor, p], koszt + zaIle(dni[i], p) ** 2);
  };
  szukaj(0, s.przedmioty, [], 0);
  const wynik = Object.fromEntries(dni.map((d, i) => [d, najlepszy.wybor[i]]));
  pamiec.set(s, wynik);
  return wynik;
}

// „chemia. Lekcja jutro o 10:00. Weź zeszyt”
function opisZwykly(dane, k) {
  const p = tydzienNauki(dane)[dzienTygodnia(k)];
  if (!p) return null;
  const [l] = nastepneLekcje(dane, k, p), dopisek = dane.nauka.szkola.dopiski?.[p];
  const kiedy = l && l.klucz <= dodajDni(k, 6) && `Lekcja ${l.klucz === dodajDni(k, 1) ? 'jutro' : mowDzien(l.klucz)} o ${l.od}`;
  return [mala(p), kiedy, dopisek].filter(Boolean).join('. ');
}
export const nadchodzace = (stan, dzis) => (stan.sprawdziany || []).filter((s) => s.data >= dzis)
  .sort((a, b) => a.data.localeCompare(b.data) || RODZAJE[b.rodzaj].bloki - RODZAJE[a.rodzaj].bloki);

// Kropka i dwukropek dzielą tytuł od dopisku, więc w nazwie przedmiotu ich nie ma.
const czysty = (t) => String(t || '').replace(/[.:]/g, ' ').replace(/\s+/g, ' ').trim();

export function zapiszSprawdzian(stan, { id, data, przedmiot, rodzaj, temat }) {
  const nazwa = czysty(przedmiot);
  if (!nazwa || !/^\d{4}-\d{2}-\d{2}$/.test(data || '') || !RODZAJE[rodzaj]) return null;
  const lista = (stan.sprawdziany ||= []);
  const s = { id: id || `s${1 + Math.max(0, ...lista.map((x) => +x.id.slice(1)))}`, data, przedmiot: nazwa, rodzaj, temat: String(temat || '').trim() };
  const i = lista.findIndex((x) => x.id === s.id);
  if (i < 0) lista.push(s); else lista[i] = s;
  return s;
}
export const usunSprawdzian = (stan, id) => { stan.sprawdziany = (stan.sprawdziany || []).filter((s) => s.id !== id); };

// Który dzień nauki należy do którego sprawdzianu. Najpierw każdy dostaje ostatni wolny blok
// przed terminem, potem sprawdziany dobierają wcześniejsze. Reszta zostaje na zwykłe przedmioty.
export function przydzial(dane, stan, od) {
  const lista = nadchodzace(stan, dodajDni(od, 1)).filter((s) => s.data <= dodajDni(od, ILE_NAPRZOD));
  const dni = new Map();
  for (let runda = 0; runda < RODZAJE.sprawdzian.bloki; runda++) {
    for (const s of lista) {
      if (runda >= RODZAJE[s.rodzaj].bloki) continue;
      for (let i = 1; i <= ILE_WCZESNIEJ; i++) {
        const k = dodajDni(s.data, -i);
        if (k < od) break;
        if (!dni.has(k) && jestNauka(dane, k)) { dni.set(k, s); break; }
      }
    }
  }
  return dni;
}

// Wpisuje przedmiot w bloki nauki danego dnia.
export function zNauka(dane, stan, os, k) {
  if (!os.some(blokNauki)) return os;
  const s = stan.sprawdziany?.length ? przydzial(dane, stan, k).get(k) : null;
  const opis = s ? `${mala(s.przedmiot)}. ${RODZAJE[s.rodzaj].nazwa} ${KIEDY[zKlucza(s.data).getDay()]}${s.temat ? `: ${s.temat}` : ''}` : opisZwykly(dane, k);
  if (!opis) return os;
  return os.map((b) => (blokNauki(b) ? { ...b, co: `${b.co}: ${opis}` } : b));
}
