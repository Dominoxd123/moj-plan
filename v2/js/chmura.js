// Rozmowa z bazą Supabase: logowanie i tabela „wpisy”. Zwykłe zapytania, bez dodatkowych bibliotek.
// Błąd ma pole „kod”, a na zdanie dla człowieka zamienia go opisBledu.
const NA_ZAPAS = 60000, CZEKAJ = 15000;

export class BladChmury extends Error {
  constructor(kod, szczegoly = '') { super(`${kod} ${szczegoly}`.trim()); this.kod = kod; }
}
export const opisBledu = (kod) => ({
  siec: 'Nie mogę połączyć się z bazą. Sprawdź internet. Jeśli działa, zobacz w Supabase, czy projekt nie jest wstrzymany.',
  haslo: 'Zły e-mail albo hasło.',
  niepotwierdzone: 'To konto czeka na potwierdzenie. W Supabase usuń je i dodaj jeszcze raz z zaznaczonym Auto Confirm User.',
  klucz: 'Klucz nie pasuje do tego adresu. Skopiuj oba jeszcze raz z Supabase, przycisk Connect.',
  tabela: 'W bazie nie ma jeszcze tabeli. Skopiuj przepis na bazę, wklej go w Supabase w SQL Editor i kliknij Run.',
  uprawnienia: 'Baza nie pozwala zapisać. Uruchom w Supabase jeszcze raz przepis na bazę.',
  sesja: 'Zaloguj się jeszcze raz. Wpisy czekają na tym urządzeniu.',
  wstrzymany: 'Projekt w Supabase jest wstrzymany. Wejdź na supabase.com i kliknij Resume project.',
  limit: 'Za dużo prób naraz. Spróbuj za kilka minut.',
  pamiec: 'Brakuje miejsca w pamięci urządzenia.',
}[kod] || 'Baza chwilowo nie odpowiada. Spróbuję ponownie.');

export function nowaChmura({ pobierz: siec = (...a) => fetch(...a), teraz = () => Date.now(), czytajKonto, zapiszKonto }) {
  async function zapytaj(konto, sciezka, { metoda = 'GET', cialo, zToken = true, naglowki = {}, wTle = false } = {}) {
    const tresc = cialo === undefined ? undefined : JSON.stringify(cialo);
    let odp;
    try {
      odp = await siec(konto.adres + sciezka, {
        method: metoda, body: tresc, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        // Przy zamykaniu aplikacji system pozwala dokończyć tylko małe zapytania.
        ...(wTle && (tresc?.length || 0) < 50000 && { keepalive: true }),
        ...(globalThis.AbortSignal?.timeout && { signal: AbortSignal.timeout(CZEKAJ) }),
        headers: { apikey: konto.klucz, ...(zToken && { Authorization: `Bearer ${konto.token}` }), ...(tresc && { 'Content-Type': 'application/json' }), ...naglowki },
      });
    } catch (e) { throw new BladChmury('siec', e.message); }
    const tekst = await odp.text().catch(() => '');
    let dane = null;
    try { dane = tekst ? JSON.parse(tekst) : null; } catch { /* strona błędu zamiast odpowiedzi */ }
    return { ok: odp.ok, status: odp.status, dane };
  }
  function rozpoznajBlad({ status, dane }) {
    const kod = dane?.error_code || dane?.code || dane?.error || '', opis = `${dane?.msg || dane?.message || dane?.error_description || ''}`;
    const nowy = (x) => new BladChmury(x, `${status} ${kod}`);
    if (status === 540) return nowy('wstrzymany');
    if (status === 429) return nowy('limit');
    if (status >= 500) return nowy('serwer');
    if (/api key/i.test(opis)) return nowy('klucz');
    if (kod === 'email_not_confirmed') return nowy('niepotwierdzone');
    if (kod === 'invalid_credentials' || kod === 'invalid_grant') return nowy('haslo');
    if (kod === 'PGRST205' || kod === '42P01') return nowy('tabela');
    if (kod === '42501') return nowy('uprawnienia');
    if (status === 401) return nowy('sesja');
    return nowy('inny');
  }
  const zOdpowiedzi = (konto, d) => ({
    adres: konto.adres, klucz: konto.klucz, email: d.user?.email || konto.email, uzytkownik: d.user?.id || konto.uzytkownik,
    token: d.access_token, odswiez: d.refresh_token, wazny: teraz() + (d.expires_in || 3600) * 1000,
  });

  // Klucz do odświeżania jest jednorazowy, więc nowy zapisujemy od razu.
  async function odswiezSesje(konto) {
    const odp = await zapytaj(konto, '/auth/v1/token?grant_type=refresh_token', { metoda: 'POST', cialo: { refresh_token: konto.odswiez }, zToken: false });
    if (odp.ok) { const nowe = zOdpowiedzi(konto, odp.dane); zapiszKonto(nowe); return nowe; }
    const blad = rozpoznajBlad(odp);
    if (['serwer', 'limit', 'wstrzymany', 'klucz'].includes(blad.kod)) throw blad;
    const { token, odswiez, wazny, ...reszta } = konto;
    zapiszKonto(reszta);
    throw new BladChmury('sesja', blad.message);
  }
  async function zSesja(sciezka, opcje) {
    let konto = czytajKonto();
    if (!konto?.token) throw new BladChmury('sesja');
    if (konto.wazny - teraz() < NA_ZAPAS) konto = await odswiezSesje(konto);
    let odp = await zapytaj(konto, sciezka, opcje);
    if (odp.status === 401 && rozpoznajBlad(odp).kod === 'sesja') { konto = await odswiezSesje(konto); odp = await zapytaj(konto, sciezka, opcje); }
    if (!odp.ok) throw rozpoznajBlad(odp);
    return odp.dane;
  }

  const POLA = 'sciezka,wartosc,usuniete,czas,zapisano', STRONA = 500;
  return {
    async zaloguj({ adres, klucz, email, haslo }) {
      const konto = { adres, klucz, email };
      const odp = await zapytaj(konto, '/auth/v1/token?grant_type=password', { metoda: 'POST', cialo: { email, password: haslo }, zToken: false });
      if (!odp.ok) throw odp.status === 401 ? new BladChmury('klucz') : rozpoznajBlad(odp);
      if (!odp.dane?.access_token) throw new BladChmury('inny');
      zapiszKonto(zOdpowiedzi(konto, odp.dane));
    },
    async wyloguj() {
      const konto = czytajKonto();
      zapiszKonto(null);
      if (konto?.token) await zapytaj(konto, '/auth/v1/logout?scope=local', { metoda: 'POST' }).catch(() => {});
    },
    // Wszystkie wiersze zapisane od podanej chwili, od najstarszego. Następna strona zaczyna się od ostatniego wiersza.
    async pobierzOd(od) {
      const wynik = new Map();
      for (;;) {
        const strona = await zSesja(`/rest/v1/wpisy?select=${POLA}&order=zapisano.asc,sciezka.asc&limit=${STRONA}${od ? `&zapisano=gte.${encodeURIComponent(od)}` : ''}`);
        for (const w of strona) { wynik.delete(w.sciezka); wynik.set(w.sciezka, w); }
        const ostatni = strona.at(-1)?.zapisano;
        if (strona.length < STRONA || ostatni === od) return [...wynik.values()];
        od = ostatni;
      }
    },
    async wyslij(wiersze, wTle = false) {
      const { uzytkownik } = czytajKonto() || {};
      await zSesja('/rest/v1/wpisy?on_conflict=uzytkownik,sciezka', {
        metoda: 'POST', wTle, cialo: wiersze.map((w) => ({ uzytkownik, ...w })), naglowki: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      });
    },
  };
}
