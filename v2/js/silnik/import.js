import { DNI } from './daty.js';
import { bledyOsi, planDnia } from './plan.js';
import { przeniesStare } from './migracja.js';
import { uzupelnijStan } from './stan.js';

const WYMAGANE = ['produkty', 'posilki', 'jadlospis', 'normyMikro', 'rutyny', 'treningi', 'tydzienSzkolny', 'przerwa', 'bloki', 'minimumDnia', 'pierwszeDni'];

// Zwraca listę błędów po ludzku. Pusta lista: dane są dobre.
export function sprawdzDane(dane) {
  const bledy = [];
  if (!dane || typeof dane !== 'object') return ['To nie jest plik z danymi.'];
  for (const k of WYMAGANE) if (!dane[k]) bledy.push(`Brakuje części: ${k}`);
  if (bledy.length > 2) return ['To nie jest plik z planem. Wybierz dane.json.'];
  if (bledy.length) return bledy;
  for (const [id, p] of Object.entries(dane.posilki)) {
    for (const s of p.skladniki) if (!dane.produkty[s.produkt]) bledy.push(`Posiłek ${id}: nie ma produktu „${s.produkt}”`);
  }
  for (const d of DNI) {
    for (const id of Object.values(dane.jadlospis[d] || {})) if (id && !dane.posilki[id]) bledy.push(`Jadłospis ${d}: nie ma posiłku „${id}”`);
    if (!dane.jadlospis[d]) bledy.push(`Jadłospis: brakuje dnia ${d}`);
    if (!dane.tydzienSzkolny.dni[d]) bledy.push(`Plan tygodnia: brakuje dnia ${d}`);
  }
  if (bledy.length) return bledy;
  const po = new Date(2030, 0, 7);
  for (let i = 0; i < 7; i++) {
    const k = `2030-01-${String(po.getDate() + i).padStart(2, '0')}`;
    for (const b of bledyOsi(planDnia(dane, k).os)) bledy.push(`Plan tygodnia (${DNI[(i + 1) % 7]}): ${b}`);
  }
  return bledy;
}

// Rozpoznaje plik: dane, kopia nowej wersji albo kopia starej wersji.
export function wczytajPlik(tekst, dzis) {
  let v;
  try { v = JSON.parse(tekst); } catch { return { rodzaj: 'blad', bledy: ['Tego pliku nie da się odczytać.'] }; }
  if (v?.rodzaj === 'kopia-v2' && v.stan?.dni) return { rodzaj: 'kopia', stan: uzupelnijStan(v.stan), dane: v.dane || null };
  if (v?.days) return { rodzaj: 'stara-kopia', stan: przeniesStare(v, dzis) };
  let bledy;
  try { bledy = sprawdzDane(v); } catch (e) { bledy = [e.message]; }
  return bledy.length ? { rodzaj: 'blad', bledy } : { rodzaj: 'dane', dane: v };
}

export const eksportuj = (stan, dane) => JSON.stringify({ rodzaj: 'kopia-v2', stan, dane });
