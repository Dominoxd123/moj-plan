// Udaje bazę w testach: logowanie, sesje i tabelę „wpisy” z tymi samymi zasadami co baza/tabela.sql.
export const KLUCZ = 'sb_publishable_test', ADRES = 'http://localhost:9999';

// Prawdziwa baza oddaje obiekty z polami w innej kolejności.
const jsonb = (v) => (Array.isArray(v) ? v.map(jsonb) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map((k) => [k, jsonb(v[k])])) : v);

export function udawanaChmura({ konta = { 'ja@test.test': { id: 'u1', haslo: 'dobre' } }, teraz = () => Date.now() } = {}) {
  const u = { tabela: true, siec: true, status: null, wiersze: new Map(), dziennik: [], tokeny: new Map(), odswiezenia: new Map() };
  let nr = 0, mikro = 0;
  const chwila = () => { mikro = Math.max(mikro + 1, teraz() * 1000); return mikro; };
  const napis = (m) => `${new Date(Math.floor(m / 1000)).toISOString().slice(0, 19)}.${String(m % 1e6).padStart(6, '0').replace(/0+$/, '') || '0'}+00:00`;
  const naMikro = (t) => { const [, sek, ulamek = ''] = /^([^.Z+]+)(?:\.(\d+))?/.exec(t.length < 11 ? `${t}T00:00:00` : t); return Date.parse(`${sek}Z`) * 1000 + +ulamek.padEnd(6, '0'); };
  const sesja = (id, email) => {
    const token = `t${++nr}`, odswiez = `o${nr}`;
    u.tokeny.set(token, id);
    u.odswiezenia.set(odswiez, { id, email });
    return { status: 200, dane: { access_token: token, refresh_token: odswiez, token_type: 'bearer', expires_in: 3600, user: { id, email } } };
  };
  u.wygasTokeny = () => u.tokeny.clear();
  u.wygasSesje = () => { u.tokeny.clear(); u.odswiezenia.clear(); };
  u.obsluz = (metoda, adres, naglowki, cialo) => {
    const url = new URL(adres), n = (k) => naglowki[k] ?? naglowki[k.toLowerCase()];
    u.dziennik.push(`${metoda} ${url.pathname}`);
    if (u.status) return { status: u.status, dane: { message: 'awaria' } };
    if (n('apikey') !== KLUCZ) return { status: 401, dane: { message: 'Invalid API key' } };
    if (url.pathname === '/auth/v1/token') {
      if (url.searchParams.get('grant_type') === 'password') {
        const k = konta[cialo.email];
        return k?.haslo === cialo.password ? sesja(k.id, cialo.email) : { status: 400, dane: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' } };
      }
      const s = u.odswiezenia.get(cialo.refresh_token);
      if (!s) return { status: 400, dane: { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' } };
      u.odswiezenia.delete(cialo.refresh_token);
      return sesja(s.id, s.email);
    }
    const kto = u.tokeny.get((n('Authorization') || '').replace('Bearer ', ''));
    if (!kto) return { status: 401, dane: { code: 'PGRST301', message: 'JWT expired' } };
    if (url.pathname === '/auth/v1/logout') return { status: 204, dane: null };
    if (!u.tabela) return { status: 404, dane: { code: 'PGRST205', message: "Could not find the table 'public.wpisy' in the schema cache" } };
    if (metoda === 'GET') {
      const od = url.searchParams.get('zapisano')?.replace('gte.', ''), ile = +url.searchParams.get('limit');
      const w = [...u.wiersze.values()].filter((x) => x.uzytkownik === kto && (!od || x.mikro >= naMikro(od))).sort((a, b) => a.mikro - b.mikro).slice(0, ile);
      return { status: 200, dane: structuredClone(w.map(({ sciezka, wartosc, usuniete, czas, mikro: m }) => ({ sciezka, wartosc, usuniete, czas, zapisano: napis(m) }))) };
    }
    if (cialo.some((w) => w.uzytkownik !== kto)) return { status: 403, dane: { code: '42501', message: 'new row violates row-level security policy' } };
    for (const w of cialo) {
      const id = `${kto} ${w.sciezka}`;
      if (!u.wiersze.has(id) || w.czas > u.wiersze.get(id).czas) u.wiersze.set(id, { ...structuredClone(w), wartosc: jsonb(w.wartosc), mikro: chwila() });
    }
    return { status: 201, dane: null };
  };
  u.fetch = async (adres, { method, headers, body }) => {
    await null;
    if (!u.siec) throw new TypeError('Failed to fetch');
    const { status, dane } = u.obsluz(method, adres, headers, body ? JSON.parse(body) : null);
    return { ok: status < 300, status, text: async () => (dane == null ? '' : JSON.stringify(dane)) };
  };
  return u;
}
