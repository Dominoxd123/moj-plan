// Sprawdzenia, które działają na dowolnych danych.
import assert from 'node:assert/strict';
import { tydzien, dzienTygodnia } from '../js/silnik/daty.js';
import { bledyOsi, planDnia, STALE_TYPY } from '../js/silnik/plan.js';
import { opoznij } from '../js/silnik/opoznienia.js';
import { sredniaTygodnia, sumaDnia } from '../js/silnik/jedzenie.js';

export function sprawdzPlany(dane, k0) {
  const stale = (os) => os.filter((b) => STALE_TYPY.includes(b.typ)).map((b) => `${b.co} ${b.od}-${b.do}`);
  const sprawdz = (przed, po, opis) => {
    assert.deepEqual(bledyOsi(po.os), [], opis);
    assert.equal(po.os[0].od, przed[0].od, opis);
    assert.equal(po.os.at(-1).do, przed.at(-1).do, `sen: ${opis}`);
    assert.deepEqual(stale(po.os), stale(przed), opis);
    for (const b of po.os) {
      const dl = b.do - b.od;
      if (b.typ === 'wolne') assert.ok(dl >= b.dlPlan / 2, `czas wolny: ${opis}`);
      if (b.typ === 'posilek') assert.equal(dl, b.dlPlan, `posiłek: ${opis}`);
    }
  };
  for (const k of tydzien(k0)) {
    const os = planDnia(dane, k).os;
    assert.ok(os.length, k);
    assert.deepEqual(bledyOsi(os), [], k);
    for (let teraz = 300; teraz < 1440; teraz += 5) {
      for (const ile of [15, 30, 60]) {
        const po = opoznij(os, { teraz, ile });
        sprawdz(os, po, `${k} ${teraz} +${ile}`);
        // Drugie opóźnienie tego samego dnia
        sprawdz(po.os, opoznij(po.os, { teraz: Math.min(1439, teraz + 95), ile: 30 }), `${k} ${teraz} +${ile} i jeszcze 30`);
      }
    }
  }
}

export function sprawdzOczekiwane(dane, k0, tolerancja = 0.005) {
  // Wartości w pliku są zaokrąglone do 0,1, więc przy małych liczbach dopuszczamy samo zaokrąglenie.
  const blisko = (jest, ma, opis) => assert.ok(Math.abs(jest - ma) <= Math.max(ma * tolerancja, 0.051), `${opis}: jest ${jest}, ma być ${ma}`);
  const srednia = sredniaTygodnia(dane, k0);
  for (const [id, v] of Object.entries(dane.oczekiwane.sredniaDzienna)) blisko(srednia[id], v, `średnia ${id}`);
  for (const k of tydzien(k0)) {
    const suma = sumaDnia(dane, k);
    for (const [id, v] of Object.entries(dane.oczekiwane.dni[dzienTygodnia(k)])) blisko(suma[id], v, `${k} ${id}`);
  }
}
