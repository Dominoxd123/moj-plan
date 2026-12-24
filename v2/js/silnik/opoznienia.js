import { STALE_TYPY } from './plan.js';

// Co wypada najpierw, gdy brakuje czasu. Nauka szkolna na samym końcu.
// Zanim wypadnie coś innego niż robot i trading, oddaje połowę czas wolny.
const KOLEJNOSC = ['robot', 'trading', null, 'glowa', 'trening', 'dom', 'nauka', 'szkola'];
const PRZED_WOLNYM = ['robot', 'trading'];
const POSILEK_MAKS = 30;
const do5 = (n) => Math.ceil(n / 5) * 5;
const nieruchomy = (b) => STALE_TYPY.includes(b.typ) || b.typ === 'opoznienie';

// Zabiera „ile” minut z odcinka według zasad: zapas, skrócenie elastycznych,
// wypadanie elastycznych i czas wolny do połowy, na końcu krótsza rutyna.
// Zwraca, ilu minut nie udało się znaleźć.
export function zabierz(lista, ile, { ostroznie = false } = {}) {
  let brak = ile;
  const skroc = (b, minimum) => {
    const x = Math.min(brak, Math.max(0, b.dl - minimum));
    b.dl -= x;
    brak -= x;
  };
  const elastyczne = lista.filter((b) => b.typ === 'elastyczne')
    .sort((a, b) => KOLEJNOSC.indexOf(a.obszar) - KOLEJNOSC.indexOf(b.obszar));

  for (const b of lista) if (b.typ === 'zapas') skroc(b, 0);
  for (const b of elastyczne) skroc(b, Math.min(b.dl, Math.max(15, do5(b.dlPlan / 2))));
  const skrocWolne = () => {
    for (const b of lista) if (b.typ === 'wolne') skroc(b, Math.min(b.dl, do5(b.dlPlan / 2)));
  };
  const usun = (b) => {
    if (!brak) return;
    const zysk = b.dl;
    b.dl = 0;
    b.wypada = true;
    brak -= zysk;
    if (brak >= 0) return;
    // Wypadł dłuższy blok, niż było trzeba: oddaj minuty tym, które skróciliśmy, od najważniejszych.
    let nadmiar = -brak;
    brak = 0;
    const doOddania = [...elastyczne].reverse().concat(lista.filter((x) => x.typ === 'wolne'), lista.filter((x) => x.typ === 'zapas'));
    for (const x of doOddania) {
      if (x.wypada) continue;
      const y = Math.min(nadmiar, x.dl0 - x.dl);
      x.dl += y;
      nadmiar -= y;
    }
    if (nadmiar) Object.assign(b, { dl: nadmiar, zastepczy: true });
  };
  if (ostroznie) {
    skrocWolne();
    return brak;
  }
  elastyczne.filter((b) => PRZED_WOLNYM.includes(b.obszar)).forEach(usun);
  skrocWolne();
  elastyczne.filter((b) => !PRZED_WOLNYM.includes(b.obszar)).forEach(usun);
  for (const b of lista) if (b.typ === 'rutyna') skroc(b, Math.min(b.dl, Math.max(10, do5(b.dlPlan * 0.6))));
  return brak;
}

// Spóźnienie o „ile” minut o godzinie „teraz”: robisz to, co w planie było „ile” minut temu.
// Stałe punkty, dojazdy i pora snu zostają. Oryginał nie jest zmieniany.
export function opoznij(os, { teraz, ile }) {
  const bezZmian = { os, zmiany: [], brakuje: 0, przyjete: 0 };
  if (!os.length) return bezZmian;
  const wskaznik = Math.max(os[0].od, teraz - ile);
  let p = os.findIndex((b) => wskaznik < b.do);
  if (p < 0) return bezZmian;
  while (p < os.length && nieruchomy(os[p])) p++;
  if (p === os.length) return bezZmian;
  let q = p;
  while (q < os.length && !STALE_TYPY.includes(os[q].typ)) q++;

  const odcinek = os.slice(p, q).map((b) => ({ ...b, dl: b.do - b.od, dl0: b.do - b.od }));

  // Posiłek nie powinien uciec o więcej niż pół godziny. Jeśli da się to uratować, skracamy to, co przed nim.
  let zabrane = 0;
  odcinek.forEach((b, i) => {
    if (b.typ !== 'posilek') return;
    const przesuniecie = b.od + ile - zabrane - b.odPlan;
    const trzeba = przesuniecie - POSILEK_MAKS;
    if (trzeba <= 0) return;
    const proba = odcinek.slice(0, i).map((x) => ({ ...x }));
    if (zabierz(proba, trzeba, { ostroznie: true }) === 0) {
      proba.forEach((x, j) => { odcinek[j] = x; });
      zabrane += trzeba;
    }
  });
  const brakuje = zabierz(odcinek, ile - zabrane);
  const przyjete = ile - brakuje;

  const nowe = [];
  let t = os[p].od;
  if (przyjete) {
    nowe.push({ id: `op-${t}-${os.length}`, od: t, do: t + przyjete, odPlan: t, dlPlan: przyjete, typ: 'opoznienie', co: 'Opóźnienie', obszar: null });
    t += przyjete;
  }
  const zmiany = [];
  for (const { dl, dl0, wypada, zastepczy, ...b } of odcinek) {
    const stare = { od: b.od, do: b.do };
    if (wypada) zmiany.push({ id: b.id, co: b.co, rodzaj: 'wypada', stare, nowe: null });
    if (dl === 0) {
      if (!wypada) zmiany.push({ id: b.id, co: b.co, rodzaj: 'znika', stare, nowe: null });
      continue;
    }
    const blok = zastepczy
      ? { ...b, id: `${b.id}-z`, typ: 'zapas', co: 'Oddech', obszar: null, od: t, do: t + dl, odPlan: t, dlPlan: dl }
      : { ...b, od: t, do: t + dl };
    t += dl;
    nowe.push(blok);
    if (zastepczy) continue;
    const rodzaj = dl < dl0 ? 'krocej' : blok.od !== stare.od ? 'pozniej' : null;
    if (rodzaj) {
      zmiany.push({
        id: b.id, co: b.co, rodzaj, stare, nowe: { od: blok.od, do: blok.do },
        poznyPosilek: b.typ === 'posilek' && blok.od - b.odPlan > POSILEK_MAKS,
      });
    }
  }
  return { os: [...os.slice(0, p), ...nowe, ...os.slice(q)], zmiany, brakuje, przyjete, przed: os[q] || null };
}

// Dzień pamięta listę opóźnień, więc „cofnij” to zdjęcie ostatniego z listy.
export const zOpoznieniami = (os, opoznienia = []) => opoznienia.reduce((o, x) => opoznij(o, x).os, os);
