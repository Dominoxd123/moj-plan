// Preparat na dni treningu: kiedy obowiązuje i czy skóra potrzebuje przerwy co drugi trening.
import { dodajDni, ileDni } from './daty.js';
import { czyTreningKlub } from './plan.js';
import { dzienZeStanu } from './stan.js';

const CO_ILE_PYTAC = 7;

// W danych preparat poznajemy po dacie startu.
export const preparat = (dane) => Object.values(dane.rutyny.twarzWieczor || {}).find((v) => v && typeof v === 'object' && v.start) || null;
export const czyPreparat = (dane, k, dzien) => czyTreningKlub(dane, k, dzien) && k >= (preparat(dane)?.start || '');

const odpowiedzi = (stan, k) => (stan?.skora || []).filter((o) => o.data <= k).sort((a, b) => (a.data < b.data ? -1 : 1));

// Od odpowiedzi „tak” co drugi trening, aż człowiek sam wróci do każdego.
export function stanSkory(stan, k) {
  let od = null, znowu = false;
  for (const o of odpowiedzi(stan, k)) {
    if (o.odp === 'tak') { znowu = !!od; od ||= o.data; }
    else if (o.odp === 'nie') znowu = false;
    else { od = null; znowu = false; }
  }
  return { coDrugi: !!od, od, znowu };
}

export function pytanieOSkore(dane, stan, k) {
  const start = preparat(dane)?.start;
  if (!start) return false;
  const ostatnia = odpowiedzi(stan, k).filter((o) => o.odp !== 'wroc').at(-1);
  return ileDni(ostatnia?.data || start, k) >= CO_ILE_PYTAC;
}
export function odpowiedzOSkorze(stan, k, odp) {
  stan.skora = [...stan.skora.filter((o) => o.data !== k), { data: k, odp }];
}

// Pierwszy trening po „tak” jest bez preparatu, następny z nim i tak na zmianę.
export function przerwaOdPreparatu(dane, stan, k) {
  const { coDrugi, od } = stanSkory(stan, k);
  if (!coDrugi || !czyPreparat(dane, k, dzienZeStanu(stan, k))) return false;
  let n = 0;
  for (let d = od; d < k; d = dodajDni(d, 1)) if (czyPreparat(dane, d, dzienZeStanu(stan, d))) n++;
  return n % 2 === 0;
}
