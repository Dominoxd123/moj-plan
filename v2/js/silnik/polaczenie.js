// Adres bazy i klucz publiczny: rozpoznawanie, sprawdzanie i przenoszenie na drugie urządzenie.
const SUPABASE = /^[a-z0-9-]+\.supabase\.co$/, LOKALNY = /^(localhost|127\.0\.0\.1)$/;
const TAJNY = 'To jest klucz tajny. Nie wklejaj go nigdzie. Potrzebny jest publiczny, zaczyna się od sb_publishable_.';

// Starsze klucze to zaszyfrowany podpisem opis z rolą w środku.
function rola(klucz) {
  try { return JSON.parse(atob(klucz.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { return null; }
}

export function sprawdzAdres(tekst) {
  let t = String(tekst || '').trim();
  const panel = /supabase\.com\/dashboard\/project\/([a-z0-9]{12,})/.exec(t);
  if (panel) t = `https://${panel[1]}.supabase.co`;
  if (t && !/^https?:\/\//i.test(t)) t = `https://${t}`;
  try {
    const u = new URL(t);
    if ((u.protocol === 'https:' && SUPABASE.test(u.hostname)) || LOKALNY.test(u.hostname)) return { adres: u.origin };
  } catch { /* niżej */ }
  return { blad: 'Adres wygląda tak: https://abcdefgh.supabase.co. Skopiuj go z Supabase, przycisk Connect.' };
}
export function sprawdzKlucz(tekst) {
  const k = String(tekst || '').trim();
  if (/^sb_secret_/.test(k) || rola(k) === 'service_role') return { blad: TAJNY };
  if (/^sb_publishable_[\w-]+$/.test(k) || rola(k) === 'anon') return { klucz: k };
  return { blad: 'To nie wygląda na klucz publiczny. Zaczyna się od sb_publishable_.' };
}

// Z wklejonego tekstu wybiera adres i klucz, nawet gdy jest w nim coś jeszcze.
export function rozpoznaj(tekst) {
  const t = String(tekst || '');
  return {
    adres: /https?:\/\/(?:[a-z0-9-]+\.supabase\.co|(?:localhost|127\.0\.0\.1)(?::\d+)?)/i.exec(t)?.[0] || null,
    klucz: /sb_(?:publishable|secret)_[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/.exec(t)?.[0] || null,
  };
}
export const opisPolaczenia = ({ adres, klucz }) => `Adres: ${adres}\nKlucz publiczny: ${klucz}`;
