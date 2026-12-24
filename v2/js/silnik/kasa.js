// Pieniądze: ile zostało, budżety, wpisy i lista rzeczy do upolowania.
import { parsujLiczbe } from './liczby.js';

const gr = (n) => Math.round(n * 100);
const suma = (lista) => lista.reduce((s, w) => s + gr(w.kwota), 0) / 100;
export const ZAROBKI = ['Praca', 'Vinted', 'Prezent', 'Inne'];

export function kasa(dane, stan) {
  const p = stan.pieniadze, zDanych = dane.pieniadze || {};
  const wydatki = p.wpisy.filter((w) => w.typ === 'wydatek'), zarobki = p.wpisy.filter((w) => w.typ === 'zarobek');
  const start = p.start ?? zDanych.start ?? 0, wydane = suma(wydatki), zarobione = suma(zarobki), limity = { ...zDanych.budzety, ...p.budzety };
  const budzety = [...new Set([...Object.keys(limity), ...wydatki.map((w) => w.kategoria || 'Inne')])].map((nazwa) => {
    const limit = limity[nazwa] || 0, poszlo = suma(wydatki.filter((w) => (w.kategoria || 'Inne') === nazwa));
    return { nazwa, limit, wydane: poszlo, zostalo: (gr(limit) - gr(poszlo)) / 100, procent: limit ? Math.round(100 * poszlo / limit) : null };
  });
  const razemBudzety = budzety.reduce((s, b) => s + b.limit, 0);
  return {
    start, wydane, zarobione, zostalo: (gr(start) + gr(zarobione) - gr(wydane)) / 100, budzety, razemBudzety,
    // O ile budżety są większe niż pieniądze, które są albo były do wydania.
    ponad: Math.max(0, (gr(razemBudzety) - gr(start) - gr(zarobione)) / 100),
    historia: p.wpisy.map((w, i) => ({ ...w, i })).sort((a, b) => (a.data === b.data ? b.i - a.i : a.data < b.data ? 1 : -1)),
  };
}

export const kwota = (tekst) => { const n = parsujLiczbe(tekst, 2); return n != null && n > 0 && n < 1e6 ? n : null; };

export function zapiszWpisKasy(stan, { id, typ, kategoria, co = '', kwota: ile, data, vinted }) {
  const n = kwota(ile), { wpisy } = stan.pieniadze;
  if (n == null || !kategoria || !data) return null;
  const nowy = { id: id || `k${Date.now().toString(36)}${wpisy.length}`, data, typ, kategoria, co: co.trim(), kwota: n, ...(vinted && { vinted }) };
  const i = wpisy.findIndex((w) => w.id === id);
  if (i >= 0) wpisy[i] = nowy; else wpisy.push(nowy);
  return nowy;
}
export const usunWpisKasy = (stan, id) => { stan.pieniadze.wpisy = stan.pieniadze.wpisy.filter((w) => w.id !== id); };

// Puste pole wraca do kwoty z danych.
export function ustawBudzet(stan, nazwa, tekst) {
  const n = parsujLiczbe(tekst, 2), pusto = !String(tekst).trim(), p = stan.pieniadze;
  if (!pusto && (n == null || n < 0)) return false;
  if (nazwa === null) { p.start = pusto ? null : n; return true; }
  p.budzety = { ...p.budzety };
  if (pusto) delete p.budzety[nazwa]; else p.budzety[nazwa] = n;
  if (!Object.keys(p.budzety).length) p.budzety = null;
  return true;
}

// „Lampa 40–80 zł” -> nazwa i widełki. Kupione jest to, co ma swój wydatek.
export function polowanie(dane, stan) {
  const lista = (dane.pieniadze?.vinted || []).map((tekst) => {
    const m = /^(.+?)\s+(\d+)(?:\s*[–-]\s*(\d+))?\s*zł/.exec(tekst), nazwa = m ? m[1] : tekst;
    return { nazwa, od: m ? +m[2] : null, do: m ? +(m[3] || m[2]) : null, wpis: stan.pieniadze.wpisy.find((w) => w.vinted === nazwa) || null };
  });
  const zostalo = lista.filter((x) => !x.wpis);
  return { lista, od: zostalo.reduce((s, x) => s + (x.od || 0), 0), do: zostalo.reduce((s, x) => s + (x.do || 0), 0), ile: zostalo.length };
}
