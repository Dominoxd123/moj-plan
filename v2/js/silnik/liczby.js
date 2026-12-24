// „71,3” i „71.3” to ta sama liczba. Puste albo bez sensu: null.
export function parsujLiczbe(tekst, miejsca = 2) {
  if (tekst == null) return null;
  const t = String(tekst).replace(/\s/g, '').replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const m = 10 ** miejsca;
  return Math.round(parseFloat(t) * m) / m;
}

export function pokazLiczbe(n, miejsca = 1) {
  if (n == null || Number.isNaN(n)) return '–';
  const m = 10 ** miejsca;
  return String(Math.round(n * m) / m).replace('.', ',');
}

// odmiana(5, 'dzień', 'dni', 'dni')
export function odmiana(n, jeden, kilka, wiele) {
  if (n === 1) return jeden;
  const j = n % 10, d = n % 100;
  return j >= 2 && j <= 4 && !(d >= 12 && d <= 14) ? kilka : wiele;
}
