// Wszystko, co zakładka Wygląd ma do pokazania, bez HTML.
import { DNI, DNI_PELNE, dodajDni, dzienTygodnia, kluczDnia, minutaDnia, opisDaty } from '../silnik/daty.js';
import { dniTreningow, idTreningu, nastepnaSesja, nastepneZdjecie, rekordy, sesjaDnia, sesje, stanSesji } from '../silnik/cwiczenia.js';
import { polka } from '../silnik/kosmetyki.js';
import { czyTreningKlub } from '../silnik/plan.js';
import { rutynaRano, rutynaWieczor, tydzienRutyn, wCiaguDnia } from '../silnik/rutyny.js';
import { preparat, pytanieOSkore, stanSkory } from '../silnik/skora.js';
import { dzienZeStanu } from '../silnik/stan.js';

const nazwaDnia = (dt) => DNI_PELNE[DNI.indexOf(dt)];
const OKRES = 28;

function trening(dane, stan, klucz, dzis, widok) {
  const dzien = dzienZeStanu(stan, klucz), planowana = sesjaDnia(dane, stan, klucz);
  const nastepna = nastepnaSesja(dane, stan, planowana ? dodajDni(klucz, 1) : klucz);
  const lista = sesje(dane), wybrana = widok.sesja || planowana || nastepna?.id || lista[0]?.id, t = dane.treningi, id = idTreningu(dane, stan, klucz);
  const dni = dniTreningow(stan, dodajDni(dzis, 1 - OKRES), dzis);
  return {
    sesje: lista.map((s) => [s.id, s.nazwa]), wybrana, planowana, klub: czyTreningKlub(dane, klucz, dzien),
    nastepna: nastepna && { ...nastepna, nazwa: lista.find((s) => s.id === nastepna.id).nazwa, data: opisDaty(nastepna.klucz) },
    sesja: wybrana ? stanSesji(dane, stan, klucz, wybrana) : null, id, zrobiony: !!dzien.zrobione?.[id], ile: dni.length, ostatni: dni.at(-1) || null, okres: OKRES,
    kiedy: (s) => `${nazwaDnia(s.dzien)}${s.wPrzerwie && s.wPrzerwie !== s.dzien ? `, w przerwie ${nazwaDnia(s.wPrzerwie)}` : ''}`,
    rozgrzewka: t.rozgrzewka || '', progresja: t.progresja || '', edytowana: widok.seria,
    rekordy: rekordy(dane, stan), mobilnosc: t.mobilnosc || null, nordic: t.nordic || null,
    klubDni: Object.entries(t.klub?.dni || {}).map(([dt, co]) => ({ dzien: nazwaDnia(dt), co, dzis: dt === dzienTygodnia(klucz) })), klubOpis: t.klub || {},
  };
}

export function modelWygladu({ dane, stan, teraz, klucz, widok, zdjecia }) {
  const dzis = kluczDnia(teraz), dzien = dzienZeStanu(stan, klucz), z = widok.zakladka;
  const wspolne = { klucz, dzis, czyDzis: klucz === dzis, przyszly: klucz > dzis, data: opisDaty(klucz), zakladka: z };
  if (z === 'trening') return { ...wspolne, trening: trening(dane, stan, klucz, dzis, widok) };
  if (z === 'polka') return { ...wspolne, polka: polka(dane, stan) };
  if (z === 'zdjecia') {
    const ids = (zdjecia || []).map((x) => x.id), wybor = (id, domyslny) => zdjecia?.find((x) => x.id === id) || zdjecia?.at(domyslny) || null;
    return {
      ...wspolne, zdjecia, opis: dane.treningi.zdjecie || '', kiedy: nastepneZdjecie(dane, (zdjecia || []).map((x) => x.data), dzis),
      lewe: wybor(widok.lewe, 0), prawe: wybor(widok.prawe, -1), strona: widok.strona, suwak: widok.suwak, ile: ids.length,
    };
  }
  const skora = stanSkory(stan, klucz), p = preparat(dane);
  return {
    ...wspolne, rano: rutynaRano(dane, klucz), wieczor: rutynaWieczor(dane, klucz, dzien, stan), zrobione: dzien.zrobione || {},
    wieczorNajpierw: klucz === dzis && minutaDnia(teraz) >= 14 * 60,
    pytanie: klucz === dzis && pytanieOSkore(dane, stan, dzis), skora, stop: p?.stop || '', nigdy: p?.nigdy || '',
    wCiaguDnia: wCiaguDnia(dane, stan, klucz), tydzien: tydzienRutyn(dane, stan, klucz),
  };
}
