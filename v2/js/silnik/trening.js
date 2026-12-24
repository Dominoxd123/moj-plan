// Zmiana treningu jednego dnia: trening w klubie odpada albo dochodzi dodatkowy.
import { naMinuty } from './daty.js';
import { zabierz } from './opoznienia.js';
import { STALE_TYPY, czyTreningKlub } from './plan.js';

const NAZWA = 'Dodatkowy trening';
const NAJKROTSZY = 15;
const jestTrening = (b) => b.typ === 'stale' && b.obszar === 'trening';
const dl = (b) => b.do - b.od;
const przerwa = (id, od, doo) => {
  const wolne = doo - od >= 30;
  return { id, od, do: doo, odPlan: od, dlPlan: doo - od, typ: wolne ? 'wolne' : 'zapas', co: wolne ? 'Czas wolny' : 'Oddech', obszar: null };
};

// Wypada trening razem z dojazdami. Jeśli wcześniej jest szkoła, powrót do domu wypada zaraz po niej,
// a reszta to czas wolny. Z treningu bywa bliżej niż ze szkoły, stąd poprawka na drogę.
export function bezTreningu(os, doDrogi = 0) {
  const t = os.findIndex(jestTrening);
  if (t < 0) return os;
  let a = os[t - 1]?.typ === 'dojazd' ? t - 1 : t;
  const b = os[t + 1]?.typ === 'dojazd' ? t + 1 : t;
  const pozaDomem = os[a - 1]?.typ === 'stale';
  if (!pozaDomem && os[a - 1]?.typ === 'zapas' && /trening/i.test(os[a - 1].co)) a--;
  let od = os[a].od;
  const koniec = os[b].do, nowe = [];
  if (pozaDomem && b > t) {
    const ile = Math.min(koniec - od, Math.max(5, dl(os[b]) + doDrogi));
    nowe.push({ ...os[b], od, do: od + ile, odPlan: od, dlPlan: ile });
    od += ile;
  }
  if (od < koniec) nowe.push(przerwa(`${os[t].id}-wolne`, od, koniec));
  return [...os.slice(0, a), ...nowe, ...os.slice(b + 1)];
}

// Ile trwa dojazd na trening i z powrotem, według zwykłych dni w planie.
function dojazdy(dane) {
  const tam = [], powrot = [], min = (b) => naMinuty(b.do) - naMinuty(b.od);
  for (const os of Object.values(dane.tydzienSzkolny.dni)) {
    const t = os.findIndex(jestTrening);
    if (t < 0) continue;
    if (os[t - 1]?.typ === 'dojazd') tam.push(min(os[t - 1]));
    if (os[t + 1]?.typ === 'dojazd') powrot.push(min(os[t + 1]));
  }
  return { tam: tam.length ? Math.min(...tam) : 0, powrot: powrot.length ? Math.min(...powrot) : 0 };
}

// O ile dłużej wraca się ze szkoły niż z treningu, według dni, w których po szkole jest od razu dom.
export function roznicaDrogi(dane, obszar) {
  const { powrot } = dojazdy(dane), drogi = [];
  for (const os of Object.values(dane.tydzienSzkolny.dni)) {
    const i = os.findLastIndex((b) => b.typ === 'stale' && b.obszar === obszar);
    if (i >= 0 && os[i + 1]?.typ === 'dojazd' && !(os[i + 2] && jestTrening(os[i + 2]))) drogi.push(naMinuty(os[i + 1].do) - naMinuty(os[i + 1].od));
  }
  return powrot && drogi.length ? Math.min(...drogi) - powrot : 0;
}

// Podpowiedź godzin z danych: sobota ma własne, reszta dni zwykłe godziny klubu.
export function godzinyTreningu(dane, dt) {
  const { klub } = dane.treningi, tekst = (dt === 'sob' && klub.sobota) || klub.godziny || '';
  const m = /(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/.exec(tekst);
  return m ? { od: naMinuty(m[1]), do: naMinuty(m[2]) } : null;
}

// Wstawia trening z dojazdami. Stałych punktów nie rusza, a posiłki i rutyny, które wypadły
// na czas treningu, przechodzą zaraz po nim. Zwraca { os } albo { problem }.
export function zDodatkowym(os, { od, do: doo }, { tam, powrot }) {
  if (!(doo > od)) return { problem: 'Koniec musi być później niż początek.' };
  const start = od - tam, koniec = doo + powrot;
  if (start < os[0].od || koniec > os.at(-1).do) return { problem: 'Z dojazdem nie mieści się między pobudką a snem.' };
  const kolizja = os.find((b) => STALE_TYPY.includes(b.typ) && b.od < koniec && b.do > start);
  if (kolizja) return { problem: 'kolizja', blok: kolizja };

  const przed = [], przeniesione = [], po = [];
  for (const b of os) {
    if (b.typ === 'elastyczne' && b.obszar === 'trening' && /w domu/i.test(b.co)) {
      if (b.do <= start) przed.push(przerwa(`${b.id}-wolne`, b.od, b.do));
      else if (b.od >= koniec) po.push(przerwa(`${b.id}-wolne`, b.od, b.do));
      else {
        if (b.od < start) przed.push(przerwa(`${b.id}-wolne`, b.od, start));
        if (b.do > koniec) po.push(przerwa(`${b.id}-po`, koniec, b.do));
      }
    } else if (b.do <= start) przed.push(b);
    else if (b.od >= koniec) po.push(b);
    else if (['posilek', 'rutyna'].includes(b.typ)) {
      if (b.od < start) przed.push(przerwa(`${b.id}-przed`, b.od, start));
      przeniesione.push(b);
    } else {
      const zostaje = start - b.od;
      if (zostaje >= NAJKROTSZY) przed.push({ ...b, do: start });
      else if (zostaje > 0) przed.push(przerwa(`${b.id}-przed`, b.od, start));
      else if (b.typ === 'elastyczne') przeniesione.push(b);
      else if (b.do > koniec) po.push({ ...b, od: koniec });
    }
  }
  const trening = [
    ...(tam ? [{ id: 'dt-tam', od: start, do: od, typ: 'dojazd', co: 'Dojazd na trening', obszar: null }] : []),
    { id: 'dt', od, do: doo, typ: 'stale', co: NAZWA, obszar: 'trening' },
    ...(powrot ? [{ id: 'dt-powrot', od: doo, do: koniec, typ: 'dojazd', co: 'Powrót do domu', obszar: null }] : []),
  ].map((b) => ({ ...b, odPlan: b.od, dlPlan: dl(b) }));

  // Szukamy pierwszego posiłku, przed którym wszystko się zmieści. Dalej plan zostaje bez zmian.
  const stop = po.findIndex((b) => STALE_TYPY.includes(b.typ));
  const granica = stop < 0 ? po.length : stop;
  for (let g = 0; g <= granica; g++) {
    if (g < granica && po[g].typ !== 'posilek') continue;
    const kres = g < po.length ? po[g].od : os.at(-1).do;
    const lista = [...przeniesione, ...po.slice(0, g)].map((b) => ({ ...b, dl: dl(b), dl0: dl(b) }));
    const nadmiar = lista.reduce((s, b) => s + b.dl, 0) - (kres - koniec);
    if (nadmiar > 0 && zabierz(lista, nadmiar) > 0) continue;
    const srodek = [];
    let t = koniec;
    for (const { dl: ile, dl0, wypada, zastepczy, ...b } of lista) {
      if (!ile) continue;
      srodek.push(zastepczy ? przerwa(`${b.id}-z`, t, t + ile) : { ...b, od: t, do: t + ile });
      t += ile;
    }
    if (t < kres) srodek.push(przerwa('dt-po', t, kres));
    return { os: [...przed, ...trening, ...srodek, ...po.slice(g)] };
  }
  return { problem: 'Nie mieści się przed następnym stałym punktem.' };
}

export const wstawTrening = (dane, os, godziny) => zDodatkowym(os, godziny, dojazdy(dane));

// Zmiany między dwiema wersjami dnia, w tym samym kształcie co przy opóźnieniu.
export function roznice(stare, nowe) {
  const zmiany = [];
  for (const b of stare) {
    const n = nowe.find((x) => x.id === b.id), bylo = { od: b.od, do: b.do };
    if (!n) { if (b.typ !== 'zapas') zmiany.push({ id: b.id, co: b.co, rodzaj: 'wypada', stare: bylo, nowe: null }); continue; }
    if (n.od === b.od && n.do === b.do) continue;
    zmiany.push({ id: b.id, co: b.co, rodzaj: dl(n) < dl(b) ? 'krocej' : 'pozniej', stare: bylo, nowe: { od: n.od, do: n.do }, poznyPosilek: b.typ === 'posilek' && n.od - b.odPlan > 30 });
  }
  return zmiany;
}

// Nakłada na plan dnia to, co człowiek zmienił przy treningu.
export function zTreningiem(dane, plan, dzien) {
  if (typeof dzien.treningKlub !== 'boolean' || dzien.treningKlub === czyTreningKlub(dane, plan.klucz)) return plan;
  const stale = plan.stale.filter((s) => s.obszar !== 'trening');
  if (!dzien.treningKlub) {
    const t = plan.os.findIndex(jestTrening), przed = plan.os[t - 1]?.typ === 'dojazd' ? plan.os[t - 2] : plan.os[t - 1];
    return { ...plan, os: bezTreningu(plan.os, roznicaDrogi(dane, przed?.obszar)), stale };
  }
  const g = dzien.trening;
  const wstawiony = g && plan.os.length ? wstawTrening(dane, plan.os, g).os : null;
  return wstawiony ? { ...plan, os: wstawiony, stale }
    : { ...plan, stale: [{ co: NAZWA, od: g?.od ?? null, obszar: 'trening' }, ...stale] };
}
