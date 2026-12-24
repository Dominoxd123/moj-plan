// Daty zawsze w czasie lokalnym. Klucz dnia: RRRR-MM-DD. Nigdy toISOString().
export const DNI = ['ndz', 'pon', 'wt', 'sr', 'czw', 'pt', 'sob'];
export const DNI_PELNE = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
export const DNI_KROTKIE = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'];
export const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

const dwie = (n) => String(n).padStart(2, '0');

export const kluczDnia = (d) => `${d.getFullYear()}-${dwie(d.getMonth() + 1)}-${dwie(d.getDate())}`;

export function zKlucza(k) {
  const [r, m, d] = k.split('-').map(Number);
  return new Date(r, m - 1, d);
}

export function dodajDni(k, n) {
  const d = zKlucza(k);
  d.setDate(d.getDate() + n);
  return kluczDnia(d);
}

// Różnica w dniach kalendarzowych, odporna na zmianę czasu.
export function ileDni(od, doo) {
  const [a, b] = [od, doo].map((k) => {
    const [r, m, d] = k.split('-').map(Number);
    return Date.UTC(r, m - 1, d);
  });
  return Math.round((b - a) / 86400000);
}

export const dzienTygodnia = (k) => DNI[zKlucza(k).getDay()];
export const poniedzialek = (k) => dodajDni(k, -((zKlucza(k).getDay() + 6) % 7));
export const tydzien = (k) => Array.from({ length: 7 }, (_, i) => dodajDni(poniedzialek(k), i));

export function opisDaty(k) {
  const d = zKlucza(k);
  return `${DNI_PELNE[d.getDay()]}, ${d.getDate()} ${MIESIACE[d.getMonth()]}`;
}

// „5:30” -> 330 i z powrotem
export function naMinuty(g) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(g);
  if (!m || +m[1] > 24 || +m[2] > 59) throw new Error(`Zła godzina: ${g}`);
  return +m[1] * 60 + +m[2];
}
export const naGodzine = (min) => `${Math.floor(min / 60)}:${dwie(min % 60)}`;
export const minutaDnia = (d) => d.getHours() * 60 + d.getMinutes();

export function ileCzasu(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}
