// Pilnuje, żeby wpisy z tego urządzenia trafiły do bazy, a wpisy z drugiego tutaj.
// Bez sieci wszystko działa jak zwykle, a zmiany czekają na wysłanie.
import { doWyslania, noweZegary, pierwszyRaz, przyjmij, rozloz, usunPowtorki, wyslano, zanotuj } from './silnik/scalanie.js';
import { uzupelnijStan } from './silnik/stan.js';
import { BladChmury, nowaChmura } from './chmura.js';

export const KLUCZ_KONTA = 'mojplan-v2-konto', KLUCZ_ZEGAROW = 'mojplan-v2-zegary';
// Gdy zmieni się sposób zapisu, podbij: aplikacja pobierze wtedy wszystko od nowa.
const FORMAT = 1;
// Wracamy o minutę, żeby nie zgubić wierszy zapisanych w tej samej chwili z drugiego urządzenia.
const ZAKLADKA = 60000, PACZKA = 500;

export function nowaSynchronizacja({ magazyn, kluczStanu, podajStan, poZmianie = () => {}, naStatus = () => {}, teraz = () => Date.now(), siec, blokada = globalThis.navigator?.locks }) {
  const czytaj = (k) => { try { return JSON.parse(magazyn.getItem(k)); } catch { return null; } };
  const zapisane = () => { const s = czytaj(kluczStanu); return s?.dni ? uzupelnijStan(s) : null; };
  // Do bazy idzie to, co zapisane, bo druga karta mogła zapisać coś, czego ta jeszcze nie widzi.
  const biezacy = () => zapisane() || podajStan();
  const konto = () => czytaj(KLUCZ_KONTA);
  const zapiszKonto = (k) => (k ? magazyn.setItem(KLUCZ_KONTA, JSON.stringify(k)) : magazyn.removeItem(KLUCZ_KONTA));
  const zapiszZegary = (z) => magazyn.setItem(KLUCZ_ZEGAROW, JSON.stringify(z));
  const chmura = nowaChmura({ pobierz: siec, teraz, czytajKonto: konto, zapiszKonto });
  let trwa = false, blad = null, znowu = false;

  // Zegary czytamy zawsze świeżo, bo mogła je zmienić druga karta.
  function zegary(stan, uzytkownik) {
    const z = czytaj(KLUCZ_ZEGAROW);
    if (!z && !uzytkownik) return null;
    if (uzytkownik && z?.uzytkownik !== uzytkownik) return { ...pierwszyRaz(uzytkownik, stan), format: FORMAT };
    // Zapis zniknął albo jest nieczytelny: niczego nie kasujemy w bazie, tylko pobieramy wszystko jeszcze raz.
    if (!zapisane()) return { ...pierwszyRaz(z.uzytkownik, stan), format: FORMAT };
    return z.format === FORMAT ? z : { ...z, kursor: 0, format: FORMAT };
  }

  // Jedyne miejsce, w którym zapisujemy stan. Zwraca, czy jest coś do wysłania.
  function zapisz(stan) {
    const z = zegary(stan), przed = z && zapisane();
    magazyn.setItem(kluczStanu, JSON.stringify(stan));
    if (!z) return false;
    const ile = przed ? zanotuj(z, rozloz(przed), rozloz(stan), teraz()) : 1;
    if (ile) zapiszZegary(z);
    return ile > 0 && !!konto()?.token;
  }

  async function pobierz() {
    const { uzytkownik } = konto(), kursor = zegary(biezacy(), uzytkownik).kursor;
    const wiersze = await chmura.pobierzOd(kursor ? new Date(Date.parse(kursor) - ZAKLADKA).toISOString() : null);
    // Od tego miejsca bez przerw: w trakcie pobierania mogły dojść nowe wpisy.
    const stan = biezacy(), z = zegary(stan, uzytkownik);
    let nowe = przyjmij(stan, z, wiersze);
    if (!z.polaczono) {
      const przed = rozloz(stan);
      if (usunPowtorki(stan)) { zanotuj(z, przed, rozloz(stan), teraz()); nowe = true; }
      z.polaczono = true;
    }
    if (wiersze.length) z.kursor = wiersze.at(-1).zapisano;
    // Świeże urządzenie nie ma jeszcze żadnego zapisu, a bez niego nie wiadomo, co się potem zmieniło.
    if (nowe || !zapisane()) { try { magazyn.setItem(kluczStanu, JSON.stringify(stan)); } catch { throw new BladChmury('pamiec'); } }
    zapiszZegary(z);
    if (nowe) poZmianie(stan);
  }
  async function wyslij(wTle = false) {
    for (let i = 0; i < 200; i++) {
      const stan = biezacy(), z = zegary(stan), paczka = z ? doWyslania(stan, z).slice(0, PACZKA) : [];
      if (!paczka.length) return;
      await chmura.wyslij(paczka, wTle);
      const po = zegary(biezacy());
      wyslano(po, paczka);
      zapiszZegary(po);
    }
  }
  const zBlokada = (f) => (blokada ? blokada.request('mojplan-synchronizacja', f) : f());

  // Najpierw pobiera, potem wysyła. Zwraca kod błędu albo null.
  async function synchronizuj() {
    if (!konto()?.token) return konto() ? 'sesja' : null;
    if (trwa) { znowu = true; return null; }
    trwa = true;
    naStatus();
    try {
      do {
        znowu = false;
        await zBlokada(async () => { if (konto()?.token) { await pobierz(); await wyslij(); } });
      } while (znowu);
      blad = null;
      const z = zegary(biezacy());
      if (z) zapiszZegary({ ...z, ostatnio: teraz() });
    } catch (e) {
      blad = e.kod || 'inny';
      if (!e.kod) console.error(e);
    } finally { trwa = false; naStatus(); }
    return blad;
  }

  return {
    zapisz, synchronizuj, konto,
    // Gdy aplikacja znika z ekranu, nie ma czasu na pobieranie. Baza i tak nie da nadpisać nowszego wpisu.
    async wypchnij() {
      const z = czytaj(KLUCZ_ZEGAROW);
      if (trwa || !konto()?.token || !z?.polaczono || !Object.keys(z.czeka).length) return;
      trwa = true;
      try { await zBlokada(() => wyslij(true)); } catch { /* wyśle się po powrocie */ } finally { trwa = false; }
    },
    async polacz(dane) {
      const bylo = konto();
      try {
        await chmura.zaloguj(dane);
        await chmura.pobierzOd('9999-01-01');
      } catch (e) {
        zapiszKonto(bylo);
        return e.kod || 'inny';
      }
      blad = null;
      return synchronizuj();
    },
    async rozlacz() { blad = null; await chmura.wyloguj(); naStatus(); },
    status() {
      const k = konto(), z = czytaj(KLUCZ_ZEGAROW);
      if (!k) return { polaczona: false };
      return { polaczona: true, email: k.email, wygasla: !k.token, trwa, blad: k.token ? blad : 'sesja', ostatnio: z?.ostatnio || null, czeka: Object.keys(z?.czeka || {}).length };
    },
  };
}
