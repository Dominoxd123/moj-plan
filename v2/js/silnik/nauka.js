// Nauka szkolna: przedmiot na każdy dzień i bloki zarezerwowane przed sprawdzianami.
import { dodajDni, dzienTygodnia, zKlucza } from './daty.js';
import { planDnia } from './plan.js';

export const RODZAJE = { sprawdzian: { nazwa: 'Sprawdzian', bloki: 3 }, kartkowka: { nazwa: 'Kartkówka', bloki: 1 } };
const ILE_WCZESNIEJ = 7;
const ILE_NAPRZOD = 30;
const KIEDY = ['w niedzielę', 'w poniedziałek', 'we wtorek', 'w środę', 'w czwartek', 'w piątek', 'w sobotę'];

const blokNauki = (b) => b.typ === 'elastyczne' && b.obszar === 'szkola';
const mala = (t) => t[0].toLowerCase() + t.slice(1);
const jestNauka = (dane, k) => { const p = planDnia(dane, k); return !p.tylkoMinimum && p.os.some(blokNauki); };

export const przedmioty = (dane) => dane.nauka?.szkola?.przedmioty || [];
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
  const zwykly = dane.nauka?.szkola?.tydzien?.[dzienTygodnia(k)];
  if (!s && !zwykly) return os;
  const opis = s && `${mala(s.przedmiot)}. ${RODZAJE[s.rodzaj].nazwa} ${KIEDY[zKlucza(s.data).getDay()]}${s.temat ? `: ${s.temat}` : ''}`;
  return os.map((b) => (blokNauki(b) ? { ...b, co: `${b.co}: ${opis || mala(zwykly)}` } : b));
}
