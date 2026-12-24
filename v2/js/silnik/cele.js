// Cele jako ścieżki z etapami oraz lista spraw do załatwienia.
const wielka = (t) => t.replace(/^./, (l) => l.toUpperCase());

const nazwij = (id) => (id === 'ksiazki' ? 'Książki' : wielka(id));

function etapy(v) {
  const lista = Array.isArray(v) ? v : v.etapy;
  return lista.map((e) => (typeof e === 'string' ? { nazwa: e } : { nazwa: e.nazwa || e.tytul, opis: e.autor || (e.tygodnie ? `tydzień ${e.tygodnie}` : ''), koniec: e.koniec, stan: e.stan }));
}

const toSciezka = (id, v, cele) => !!v?.etapy || (Array.isArray(v) && (cele.some((c) => c.id === id) || v.every((x) => x?.tytul)));
// Krótkie listy, które nie są ścieżką: rzeczy robione na co dzień.
export const naCoDzien = (dane) => Object.entries(dane.nauka || {})
  .filter(([id, v]) => Array.isArray(v) && !toSciezka(id, v, dane.cele || []) && v.every((x) => typeof x === 'string'))
  .map(([id, lista]) => ({ id, nazwa: nazwij(id), lista }));

// Ścieżką jest to, co ma etapy, oraz listy, które są celem albo zbiorem książek.
export function sciezki(dane, stan) {
  const nauka = dane.nauka || {}, cele = dane.cele || [];
  return Object.entries(nauka)
    .filter(([id, v]) => toSciezka(id, v, cele))
    .map(([id, v]) => {
      const cel = cele.find((c) => c.id === id), zrobione = stan.sciezki[id] || {};
      const lista = etapy(v).map((e) => ({ ...e, zrobione: zrobione[e.nazwa] || null }));
      return {
        id, skrot: nazwij(id), nazwa: cel?.nazwa || nazwij(id), termin: cel?.termin || '', tygodniowoH: cel?.tygodniowoH || null,
        kolejno: !!v.etapy, stan: v.stan || '', zasada: v.zasada || '', rynki: v.rynki || [], budzet: v.budzetStart ?? null,
        etapy: lista, ile: lista.filter((e) => e.zrobione).length, aktualny: lista.findIndex((e) => !e.zrobione),
      };
    });
}
export function przelaczEtap(stan, id, nazwa, k) {
  const s = stan.sciezki[id] ||= {};
  if (s[nazwa]) delete s[nazwa]; else s[nazwa] = k;
  return !!s[nazwa];
}

export function sprawy(dane, stan) {
  const { zrobione, wlasne } = stan.sprawy;
  const lista = [...(dane.doZalatwienia || []).map((tekst) => ({ id: tekst, tekst, wlasna: false })), ...wlasne.map((s) => ({ ...s, wlasna: true }))]
    .map((s) => ({ ...s, zrobione: zrobione[s.id] || null }));
  return { otwarte: lista.filter((s) => !s.zrobione), zalatwione: lista.filter((s) => s.zrobione).sort((a, b) => (a.zrobione < b.zrobione ? 1 : -1)), razem: lista.length };
}
export function przelaczSprawe(stan, id, k) {
  const z = stan.sprawy.zrobione;
  if (z[id]) delete z[id]; else z[id] = k;
  return !!z[id];
}
export function dodajSprawe(stan, tekst) {
  const t = String(tekst || '').trim();
  if (!t) return null;
  const s = { id: `w${Date.now().toString(36)}${stan.sprawy.wlasne.length}`, tekst: t };
  stan.sprawy.wlasne.push(s);
  return s;
}
export function usunSprawe(stan, id) {
  stan.sprawy.wlasne = stan.sprawy.wlasne.filter((s) => s.id !== id);
  delete stan.sprawy.zrobione[id];
}
