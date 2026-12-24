// Synchronizacja: część Ustawień i okno łączenia urządzeń. Sam HTML.
import { esc, ikona } from './wspolne.js';
import { odmiana } from '../silnik/liczby.js';
import { kluczDnia } from '../silnik/daty.js';
import { opisBledu } from '../chmura.js';

const krzyzyk = `<button class="okragly" type="button" data-akcja="schowaj" aria-label="Zamknij okno">${ikona('zamknij')}</button>`;

export function kiedyOstatnio(ms, teraz) {
  if (!ms) return 'jeszcze nie';
  const d = new Date(ms), minut = Math.floor((teraz - d) / 60000), godzina = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (minut < 1) return 'przed chwilą';
  return kluczDnia(d) === kluczDnia(teraz) ? `dziś o ${godzina}` : `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')} o ${godzina}`;
}
// Jedno zdanie o tym, czy wszystko doszło.
export function opisStanu(s, teraz) {
  const czeka = s.czeka ? ` ${s.czeka} ${odmiana(s.czeka, 'zmiana czeka', 'zmiany czekają', 'zmian czeka')} na wysłanie.` : '';
  if (s.wygasla) return `${opisBledu('sesja')}`;
  if (s.blad) return `${opisBledu(s.blad)}${czeka} Ostatnio: ${kiedyOstatnio(s.ostatnio, teraz)}.`;
  if (!s.ostatnio) return 'Łączę wpisy…';
  return `Ostatnio: ${kiedyOstatnio(s.ostatnio, teraz)}.${czeka || ' Wszystko wysłane.'}`;
}
export const czescUstawien = (s, teraz) => (!s.polaczona
  ? `<section><h3>Telefon i laptop razem</h3><p class="podpis">Wpis z telefonu zobaczysz na laptopie i odwrotnie. Potrzebna jest darmowa baza w internecie.</p>
    <div class="przyciski"><button class="przycisk" type="button" data-akcja="laczenie">Połącz urządzenia</button></div></section>`
  : `<section><h3>Telefon i laptop razem</h3><p>Zalogowano jako <b class="lamane">${esc(s.email)}</b></p><p class="podpis" data-stan-synchro role="status">${esc(opisStanu(s, teraz))}</p>
    <div class="przyciski">${s.wygasla ? '<button class="przycisk glowny" type="button" data-akcja="laczenie">Zaloguj się</button>' : '<button class="przycisk" type="button" data-akcja="synchronizuj">Odśwież teraz</button><button class="przycisk" type="button" data-akcja="kopiujPolaczenie">Skopiuj połączenie</button>'}<button class="przycisk cichy" type="button" data-akcja="rozlacz">Rozłącz</button></div></section>`);

export const gotoweLaczenie = (o) => !!(o.adres.trim() && o.klucz.trim() && /\S@\S/.test(o.email) && o.haslo) && !o.trwa;
const pole = (o, id, nazwa, atrybuty) => `<label class="pole"><span>${nazwa}</span><span class="wejscie"><input id="w-lacz-${id}" data-wpis="${id}" value="${esc(o[id])}" autocapitalize="none" autocorrect="off" spellcheck="false" ${atrybuty}></span></label>`;
const krok = (t) => `<li>${t}</li>`;

export const oknoLaczenia = (o) => `<header><div><h2>${o.ponownie ? 'Zaloguj się ponownie' : 'Połącz telefon z laptopem'}</h2></div>${krzyzyk}</header>
  ${o.ponownie ? '<p>Wpisy są bezpieczne na tym urządzeniu. Po zalogowaniu wyślą się same.</p>' : `<p>Wpisy trafią do Twojej własnej bazy w usłudze Supabase, w internecie. Zdjęcia i plik z planem zostają na urządzeniu.</p>
  <details class="kroki"><summary><span><b>Pierwszy raz? Załóż bazę</b><small>Robisz to raz, na laptopie.</small></span>${ikona('strzalka')}</summary><ol>
    ${krok('Na <b>supabase.com</b> załóż darmowe konto i utwórz projekt. Zaznaczone „Enable Data API” zostaw.')}
    ${krok('Skopiuj przepis, wklej go w <b>SQL Editor</b> i kliknij <b>Run</b>.<br><button class="przycisk" type="button" data-akcja="kopiujPrzepis">Skopiuj przepis na bazę</button>')}
    ${krok('W <b>Authentication → Users</b> kliknij <b>Add user → Create new user</b>. Wpisz e-mail i nowe hasło. To nimi zalogujesz się poniżej.')}
    ${krok('W <b>Authentication</b>, w ustawieniach logowania, wyłącz <b>Allow new users to sign up</b> i zapisz. Nikt inny nie założy wtedy konta.')}
    ${krok('Kliknij <b>Connect</b> u góry i skopiuj adres projektu oraz klucz <b>Publishable key</b>.')}
  </ol></details>`}
  <form class="laczenie-pola" data-formularz="laczenie">
    ${o.ponownie ? '' : `${pole(o, 'adres', 'Adres projektu', 'type="text" inputmode="url" autocomplete="off" placeholder="https://….supabase.co"')}${pole(o, 'klucz', 'Klucz publiczny', 'type="text" autocomplete="off" placeholder="sb_publishable_…"')}<p class="podpis">Drugie urządzenie? Wklej tu całe skopiowane połączenie, a pola wypełnią się same.</p>`}
    ${pole(o, 'email', 'E-mail', 'type="email" autocomplete="username"')}${pole(o, 'haslo', 'Hasło', 'type="password" autocomplete="current-password"')}
    <p class="blad" role="alert">${esc(o.blad)}</p>
    <div class="stopka"><button class="przycisk cichy" type="button" data-akcja="schowaj">Nie teraz</button><button class="przycisk glowny" type="submit" data-zapis ${gotoweLaczenie(o) ? '' : 'disabled'}>${o.trwa ? 'Łączę…' : o.ponownie ? 'Zaloguj się' : 'Połącz'}</button></div>
  </form>`;
