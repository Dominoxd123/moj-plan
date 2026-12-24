# Mój plan

Osobista aplikacja (PWA) do planu dnia, jedzenia, treningu, wyglądu, nauki i pieniędzy. Jeden użytkownik, po polsku, iPhone i MacBook. Działa na GitHub Pages z gałęzi `main`.

## Zanim zaczniesz
Przeczytaj w tej kolejności:
1. `_prywatne/SPEC.md`: co budujemy i w jakich etapach
2. `_prywatne/O-MNIE.md`: kim jest użytkownik i jak z nim pracować
3. `_prywatne/dane.json`: jedyne źródło prawdy o jedzeniu, treningach, kosmetykach i planie tygodnia

Folder `_prywatne/` jest w `.gitignore`. Jeśli go nie ma, zapytaj użytkownika, nie zgaduj danych.

## Zasady, których nie łamiesz
- **Repozytorium jest publiczne.** Żadnych danych osobowych w kodzie, testach, komentarzach, commitach ani zrzutach: imienia, zdrowia, nikotyny, jadłospisu, godzin i miejsc, pieniędzy. Aplikacja startuje pusta, a dane wchodzą przez import `dane.json` na urządzeniu. Przed każdym commitem sprawdź `git status` i `git diff --staged`.
- **Nie zgub jego danych.** Stara wersja zapisuje w `localStorage` pod kluczem `mojplan-v1` na tym samym adresie. Nowa wersja czyta ten klucz, przenosi dane i nigdy go nie kasuje.
- **Nie zmyślaj liczb.** Makro, mikro, ceny i dawki tylko z `dane.json`. Czego nie ma, zostaje puste i jest oznaczone w interfejsie jako „do uzupełnienia”.
- **Nie dawaj dawek suplementów ani leków.** Pole na witaminę D3 jest puste, aż użytkownik wpisze to, co ustali z lekarzem.
- **Bez wymyślonych porad zdrowotnych.** Teksty o skórze, jedzeniu i odstawieniu nikotyny bierz z danych.

## Technika
- Czysty HTML, CSS i JavaScript (moduły ES), bez kroku budowania: wypchnięcie na `main` to wdrożenie. Bez frameworków i bez zależności z CDN.
- Logika bez DOM w `js/silnik/`, testy w `test/` uruchamiane przez `node --test`. Widoki w `js/widoki/`.
- Zapis: `localStorage` na ustawienia i wpisy, IndexedDB na zdjęcia. Wołaj `navigator.storage.persist()`.
- `sw.js`: najpierw sieć, potem pamięć. Podbij wersję pamięci przy każdej zmianie plików.
- iOS: liczby to `type="text" inputmode="decimal"` i akceptują przecinek. Czcionka w polach co najmniej 16 px. Uwzględnij `safe-area-inset-*`. Dolny pasek nigdy nie zasłania treści.
- Daty w czasie lokalnym (Europe/Warsaw), klucz dnia `RRRR-MM-DD`. Nigdy `toISOString()` do wyznaczania dnia.

## Jak pracujesz
- Jeden etap naraz. Na końcu etapu: testy, zrzuty 390×844 i 1440×900, sam je obejrzyj, popraw, potem commit z opisem po polsku.
- Po każdym etapie zatrzymaj się i pokaż użytkownikowi, co ma sprawdzić (najwyżej 3 punkty). Czekaj na odpowiedź.
- Wypychanie na GitHub robi użytkownik w GitHub Desktop, chyba że `git push` działa od razu. Nie proś go o tokeny ani hasła w rozmowie.
- Pisz prosto, po polsku, krótko. Użytkownik nie programuje.
