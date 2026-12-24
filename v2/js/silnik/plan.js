import { dzienTygodnia, naMinuty } from './daty.js';

export const STALE_TYPY = ['stale', 'dojazd'];

const godziny = (tekst) => {
  const m = /(\d{1,2}:\d{2})/.exec(tekst);
  return m ? naMinuty(m[1]) : null;
};

// „klub 11:00” -> „Trening w klubie”, „dom: A” -> „Trening w domu: A”
const nazwaStalego = (wpis) => wpis.replace(/\s*\d{1,2}:\d{2}/, '')
  .replace(/^klub/i, 'Trening w klubie').replace(/^dom/i, 'Trening w domu').replace(/^./, (l) => l.toUpperCase());

// Klucz „2030-01-01” to dzień, a „2030-05/06” to zakres miesięcy.
function dzienSpecjalny(dane, k) {
  const s = dane.dniSpecjalne || {};
  if (s[k]) return { opis: s[k], zakres: false };
  for (const klucz in s) {
    const m = /^(\d{4})-(\d{2})\/(\d{2})$/.exec(klucz);
    if (m && k.slice(0, 7) >= `${m[1]}-${m[2]}` && k.slice(0, 7) <= `${m[1]}-${m[3]}`) return { opis: s[klucz], zakres: true };
  }
  return null;
}

// rodzaj: „szkola” (oś dnia), „przerwa” (stałe punkty i lista bloków), „nieznany” (godzin jeszcze nie ma)
export function planDnia(dane, k) {
  const dt = dzienTygodnia(k);
  const specjalny = dzienSpecjalny(dane, k);
  const baza = {
    klucz: k, dzien: dt,
    uwaga: specjalny?.opis || null,
    tylkoMinimum: /tylko minimum/i.test(specjalny?.opis || ''),
    os: [], stale: [], bloki: [],
  };
  if (specjalny?.zakres) return { ...baza, rodzaj: 'nieznany' };

  if (k >= dane.przerwa.od && k <= dane.przerwa.do) {
    // W dniu specjalnym liczy się jego opis, a nie zwykły rozkład przerwy.
    const wpis = dane.przerwa.stale[dt];
    const stale = specjalny
      ? (/trening/i.test(specjalny.opis) ? [{ co: 'Trening', od: null, obszar: 'trening' }] : [])
      : [{
        co: nazwaStalego(wpis),
        od: godziny(wpis),
        obszar: /przegląd/i.test(wpis) ? 'glowa' : 'trening',
      }];
    return { ...baza, rodzaj: 'przerwa', stale, bloki: baza.tylkoMinimum ? [] : dane.bloki, cel: 4, najwyzej: 6 };
  }

  const os = dane.tydzienSzkolny.dni[dt].map((b, i) => {
    const od = naMinuty(b.od), koniec = naMinuty(b.do);
    return { id: `${dt}-${i}`, od, do: koniec, odPlan: od, dlPlan: koniec - od, typ: b.typ, co: b.co, obszar: b.obszar || null };
  });
  return { ...baza, rodzaj: 'szkola', os };
}

export function bledyOsi(os) {
  const bledy = [];
  os.forEach((b, i) => {
    if (b.do <= b.od) bledy.push(`${b.co}: kończy się przed początkiem`);
    if (i && b.od > os[i - 1].do) bledy.push(`dziura przed: ${b.co}`);
    if (i && b.od < os[i - 1].do) bledy.push(`nakładka: ${b.co}`);
  });
  return bledy;
}

export function terazINastepne(os, minuta) {
  const i = os.findIndex((b) => minuta >= b.od && minuta < b.do);
  const teraz = i >= 0 ? os[i] : null;
  const nastepne = os.find((b) => b.od > minuta) || null;
  const dojazd = os.find((b) => b.typ === 'dojazd' && b.od > minuta) || null;
  return {
    teraz, nastepne, dojazd,
    zostalo: teraz ? teraz.do - minuta : null,
    doNastepnego: nastepne ? nastepne.od - minuta : null,
    doWyjscia: dojazd ? dojazd.od - minuta : null,
  };
}

// Czy tego dnia jest trening w klubie. Ręczny wpis (dodatkowy trening) ma pierwszeństwo.
export function czyTreningKlub(dane, k, dzien = {}) {
  if (typeof dzien.treningKlub === 'boolean') return dzien.treningKlub;
  const s = dzienSpecjalny(dane, k);
  if (s && !s.zakres) return /klub/i.test(s.opis);
  const dt = dzienTygodnia(k);
  if (k >= dane.przerwa.od && k <= dane.przerwa.do) return /klub/i.test(dane.przerwa.stale[dt]);
  return dt in dane.treningi.klub.dni;
}
