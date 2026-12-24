// Zmyślone dane do testów. Nie opisują żadnej prawdziwej osoby.
const blok = (od, doo, typ, co, obszar) => ({ od, do: doo, typ, co, ...(obszar && { obszar }) });

const zwykly = () => [
  blok('7:00', '7:20', 'rutyna', 'Pobudka'),
  blok('7:20', '7:40', 'posilek', 'Śniadanie'),
  blok('7:40', '8:20', 'elastyczne', 'Robot', 'robot'),
  blok('8:20', '9:20', 'elastyczne', 'Trading', 'trading'),
  blok('9:20', '9:40', 'zapas', 'Oddech'),
  blok('9:40', '10:00', 'dojazd', 'Rower'),
  blok('10:00', '14:00', 'stale', 'Zajęcia', 'szkola'),
  blok('14:00', '14:30', 'dojazd', 'Rower'),
  blok('14:30', '15:00', 'posilek', 'Obiad'),
  blok('15:00', '16:00', 'elastyczne', 'Nauka szkolna', 'szkola'),
  blok('16:00', '17:00', 'stale', 'Trening: pływanie', 'trening'),
  blok('17:00', '18:00', 'wolne', 'Czas wolny'),
  blok('18:00', '18:30', 'rutyna', 'Prysznic', 'wyglad'),
  blok('18:30', '20:30', 'wolne', 'Czas wolny'),
  blok('20:30', '21:00', 'rutyna', 'Zęby, czytanie', 'glowa'),
];
const luzny = () => [
  blok('8:00', '8:30', 'rutyna', 'Pobudka'),
  blok('8:30', '9:00', 'posilek', 'Śniadanie'),
  blok('9:00', '10:00', 'elastyczne', 'Trening w domu: B (gdy pada)', 'trening'),
  blok('10:00', '12:00', 'wolne', 'Czas wolny'),
  blok('12:00', '12:30', 'rutyna', 'Zęby, czytanie', 'glowa'),
];
const kalendarz = (wieczor) => ({ wlosyRano: 'grzebień', wlosyWieczor: wieczor, dodatkowo: [] });

export const przyklad = () => ({
  cele: [{ id: 'cukierki', nazwa: 'Dni bez cukierków' }, { id: 'malowanie', nazwa: 'Malowanie', tygodniowoH: 2 }, { id: 'prawo', nazwa: 'Prawo jazdy', termin: 'wiosna 2030' }, { id: 'sen', nazwa: 'Sen', godziny: 9 }, { id: 'trading', nazwa: 'Trading', tygodniowoH: 2 }, { id: 'sport', nazwa: 'Sport', mierz: ['200 m', 'przysiady max'] }],
  profil: { rekordy: { '200 m': 40.5 } },
  kosmetyki: [
    { id: 'krem', nazwa: 'Krem Z', mam: true, do: 'twarz' }, { id: 'pasta', nazwa: 'Pasta Y', mam: true, do: 'zęby', kupione: '2030-01-02' },
    { id: 'olejek', nazwa: 'Olejek', mam: false, cena: '10 zł' }, { id: 'puder', nazwa: 'Puder', mam: true, do: 'odstawiony' },
  ],
  produkty: {
    Chleb: { kcal: 200, bialko: 10, wegle: 40, tluszcz: 2, mikro: { blonnik: 5, sod: 400 } },
    Ser: { kcal: 300, bialko: 20, wegle: 0, tluszcz: 25, mikro: { wapn: 700, sod: 800 } },
    Zupa: { kcal: 50, bialko: 2, wegle: 8, tluszcz: 1, mikro: { blonnik: 1 } },
  },
  posilki: {
    kanapka: { nazwa: 'Kanapka', skladniki: [{ produkt: 'Chleb', g: 100 }, { produkt: 'Ser', g: 50 }] },
    zupa: { nazwa: 'Zupa', skladniki: [{ produkt: 'Zupa', g: 400 }] },
  },
  jadlospis: Object.fromEntries(['pon', 'wt', 'sr', 'czw', 'pt', 'sob', 'ndz'].map((d) => [d, { sniadanie: 'kanapka', drugieSniadanie: null, obiad: 'zupa', przekaska: null, kolacja: 'kanapka' }])),
  normyMikro: [
    { id: 'blonnik', nazwa: 'Błonnik', jednostka: 'g', norma: 14, typ: 'min' },
    { id: 'wapn', nazwa: 'Wapń', jednostka: 'mg', norma: 1000, typ: 'min' },
    { id: 'sod', nazwa: 'Sód', jednostka: 'mg', norma: 1500, typ: 'max' },
  ],
  rutyny: {
    zebyRano: { kroki: ['Pasta, 2 min'] },
    wlosyMycie: { szampon: ['wt', 'pt', 'ndz'], maska: ['ndz'], kroki: ['Szampon na skórę, w dni szamponu', 'Odżywka 1 min albo w niedzielę maska 4 min', 'Spłukać'] },
    zebyPlyn: 'Płyn po obiedzie.',
    wlosyTrening: 'Czepek.',
    kolejnoscRano: ['Pasta', 'Włosy według dnia'],
    kolejnoscWieczor: ['Prysznic i włosy według dnia', 'Twarz: po treningu żel X, bez treningu woda', 'Krem'],
    twarzWieczor: { zel: { start: '2030-01-08' } },
    wlosyStylizacja: { zwykla: { dni: ['pon', 'wt'], min: 5, kroki: ['Zmocz', 'Uczesz'] } },
    kalendarzTygodnia: {
      pon: kalendarz('woda'), wt: kalendarz('szampon'), sr: kalendarz('woda'), czw: kalendarz('woda'),
      pt: kalendarz('szampon'), sob: kalendarz('woda'), ndz: kalendarz('szampon i maska'),
    },
  },
  nauka: {
    malowanie: { etapy: [{ nazwa: 'Kreska', tygodnie: '1–2', koniec: 'Dziesięć szkiców' }, { nazwa: 'Kolor', tygodnie: '3–4', koniec: 'Jeden obraz' }], stan: 'Etap 1', zasada: 'Bez pośpiechu.' },
    ksiazki: [{ tytul: 'Książka P', autor: 'Autor', stan: 'w trakcie' }],
    prawo: ['Znaki', 'Jazda'],
    nawyki: ['Szklanka wody'],
    szkola: { przedmioty: ['Chemia', 'Historia', 'Muzyka'], tydzien: { pon: 'Chemia', wt: 'Historia. Weź atlas', sr: 'Muzyka' } },
  },
  treningi: { klub: { dni: { pon: 'pływanie', wt: 'pływanie' }, godziny: '16:00–17:00', sobota: 'czasem, 9:30–10:30, wtedy bez treningu w domu' },
    sesjaA: { nazwa: 'Brzuch', dzien: 'sr', wPrzerwie: 'czw', cwiczenia: [['Brzuszki', '2 × 10–12', ''], ['Uginanie z gumą', '2 × 8–10', 'Powoli']] },
    sesjaB: { nazwa: 'B', dzien: 'sob', wPrzerwie: 'sob', cwiczenia: [['Uginanie z gumą', '3 × 8–10', ''], ['Drążek', '2 × max minus 1', ''], ['Podpór', '1 × 20 s na stronę', 'Opcjonalnie']] },
    progresja: 'Góra zakresu we wszystkich seriach: +1 kg na hantel albo +2 powtórzenia. Bez bólu.',
    zdjecie: 'Co 3 tygodnie, przy oknie.',
  },
  tydzienSzkolny: {
    dni: { pon: zwykly(), wt: zwykly(), sr: zwykly(), czw: zwykly(), pt: zwykly(), sob: luzny(), ndz: luzny() },
    dodatkiBezGodziny: ['Jedno nowe słowo'],
  },
  przerwa: {
    od: '2030-02-01', do: '2030-02-14',
    stale: { pon: 'klub 11:00', wt: 'klub 11:00', sr: 'klub 11:00', czw: 'dom: A', pt: 'klub 11:00', sob: 'dom: B', ndz: 'przegląd tygodnia 12:00' },
  },
  dniSpecjalne: { '2030-02-05': 'Wyjazd: tylko minimum.', '2030-02-06': 'Rano trening w klubie.', '2030-02-08': 'Trening z kartki, a bez niej sesja Brzuch.', '2030-05/06': 'Godziny jeszcze nieznane.' },
  kuchnia: {
    gotowanie: [{ dzien: 'ndz', od: '17:00', do: '18:00', co: 'Zupa na trzy dni.' }],
    rozmrazanie: { pon: 'zupa na wtorek', wt: 'chleb na środę' },
    zasady: ['Zupa w lodówce najwyżej 3 dni.'],
    bezLiczenia: { od: '2030-02-06', do: '2030-02-07', opis: 'Bez liczenia.' },
  },
  zakupy: {
    budzetTygodniowy: 30,
    lista: [
      { id: 'chleb', kiedy: 'sobota', produkt: 'Chleb', opis: '1 bochenek', ilosc: 1, cena: 5 },
      { id: 'ser', kiedy: 'sobota', produkt: 'Ser', opis: '2 opakowania', ilosc: 2, cena: 7.5 },
      { id: 'chleb2', kiedy: 'sroda', produkt: 'Chleb', opis: '1 bochenek', ilosc: 1, cena: 5 },
      { id: 'sol', kiedy: 'zapasy', produkt: 'Sól', opis: '', ilosc: 0.25, cena: 4 },
    ],
  },
  bloki: [
    { id: 'b-trad', nazwa: 'A', min: 60 }, { id: 'b-robot', nazwa: 'B', min: 60 }, { id: 'b-matma', nazwa: 'C', min: 30 },
    { id: 'b-czyt', nazwa: 'D', min: 30 }, { id: 'b-mowa', nazwa: 'E', min: 15 },
  ],
  minimumDnia: ['Sen o czasie', 'Jedzenie według planu', 'Oczy', 'Zęby'],
  pierwszeDni: { rzeczy: ['Rutyna wieczorna', 'Łóżko o czasie', 'Jeden blok nauki'] },
  cukierki: { koniec: '2030-01-01T12:00', cenaOpakowania: 7, opakowanTygodniowo: 3, zasady: ['Przycisk: 5 minut odliczania, woda, spacer.', 'Pomoc: zadzwoń do kogoś.'] },
  doZalatwienia: ['Klucze', 'Bilet'],
  pieniadze: { start: 200, budzety: { Hobby: 150, Książki: 80 }, vinted: ['Lampa 40–80 zł', 'Kapelusz'], wydane: [{ data: '2030-01-05', co: 'Piłka', kwota: 19.99, kategoria: 'Inne' }, { data: '2030-01-05', co: 'Kubek', kwota: 8, kategoria: 'Inne' }] },
});
