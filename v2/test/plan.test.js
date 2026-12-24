import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { sprawdzPlany } from './wspolne.js';
import { bledyOsi, planDnia, terazINastepne } from '../js/silnik/plan.js';
import { opoznij, zOpoznieniami } from '../js/silnik/opoznienia.js';
import { rutynaRano, rutynaWieczor } from '../js/silnik/rutyny.js';
import { naMinuty } from '../js/silnik/daty.js';
import { sprawdzDane } from '../js/silnik/import.js';

const dane = przyklad();
const SR = '2030-01-09';

test('każdy dzień bez dziur i nakładek, także po każdym opóźnieniu', () => sprawdzPlany(dane, '2030-01-07'));

test('opóźnienie: najpierw zapas, potem elastyczne, stałe zostają', () => {
  const os = planDnia(dane, SR).os;
  const po = opoznij(os, { teraz: naMinuty('8:00'), ile: 60 });
  assert.equal(po.brakuje, 0);
  assert.equal(po.os.find((b) => b.typ === 'zapas' && b.od < 600), undefined);
  assert.equal(po.os.find((b) => b.co === 'Rower').od, naMinuty('9:40'));
  // Robot wypada wcześniej niż trading
  const robot = po.os.find((b) => b.co === 'Robot'), trading = po.os.find((b) => b.co === 'Trading');
  assert.ok(!robot || (robot.do - robot.od) <= (trading.do - trading.od));
  assert.ok(po.zmiany.length > 0);
});

test('spóźnienie w trakcie stałego punktu przesuwa dopiero to, co po nim', () => {
  const po = opoznij(planDnia(dane, SR).os, { teraz: naMinuty('14:20'), ile: 15 });
  assert.equal(po.os.find((b) => b.co === 'Obiad').od, naMinuty('14:45'));
  assert.equal(po.os.find((b) => b.co === 'Trening: pływanie').od, naMinuty('16:00'));
});

test('czego nie da się nadrobić, jest powiedziane wprost', () => {
  const os = planDnia(dane, SR).os.filter((b) => b.co !== 'Nauka szkolna').map((b) => ({ ...b }));
  os.find((b) => b.co === 'Obiad').do = 960;
  const po = opoznij(os, { teraz: 880, ile: 30 });
  assert.equal(po.brakuje, 30);
  assert.equal(po.przed.co, 'Trening: pływanie');
  assert.deepEqual(bledyOsi(po.os), []);
});

test('nauka szkolna wypada dopiero, gdy czas wolny oddał już połowę', () => {
  const b = (id, od, doo, typ, obszar = null) => ({ id, co: id, od, do: doo, odPlan: od, dlPlan: doo - od, typ, obszar });
  const os = [b('nauka', 1080, 1140, 'elastyczne', 'szkola'), b('wolne', 1140, 1260, 'wolne'), b('sen', 1260, 1290, 'rutyna')];
  const po = opoznij(os, { teraz: 1140, ile: 60 });
  assert.deepEqual(po.os.map((x) => [x.id, x.do - x.od]).slice(1), [['nauka', 30], ['wolne', 90], ['sen', 30]]);
});

test('cofnięcie opóźnienia oddaje plan z początku', () => {
  const os = planDnia(dane, SR).os, kopia = structuredClone(os);
  opoznij(os, { teraz: 480, ile: 60 });
  assert.deepEqual(os, kopia);
  assert.deepEqual(zOpoznieniami(os, []), kopia);
});

test('teraz, następne i minuty do wyjścia', () => {
  const t = terazINastepne(planDnia(dane, SR).os, naMinuty('9:00'));
  assert.equal(t.teraz.co, 'Trading');
  assert.equal(t.nastepne.co, 'Oddech');
  assert.equal(t.doWyjscia, 40);
  assert.equal(terazINastepne(planDnia(dane, SR).os, 1400).teraz, null);
});

test('przerwa, dzień specjalny i nieznane godziny', () => {
  const p = planDnia(dane, '2030-02-04');
  assert.equal(p.rodzaj, 'przerwa');
  assert.deepEqual([p.cel, p.najwyzej, p.stale[0].od], [4, 6, 660]);
  assert.equal(p.stale[0].co, 'Trening w klubie');
  assert.equal(planDnia(dane, '2030-02-07').stale[0].co, 'Trening w domu: A');
  assert.equal(planDnia(dane, '2030-02-05').tylkoMinimum, true);
  assert.equal(planDnia(dane, '2030-02-15').rodzaj, 'szkola');
  assert.equal(planDnia(dane, '2030-06-30').rodzaj, 'nieznany');
});

test('rutyna wieczorna zależy od dnia i treningu', () => {
  const tekst = (k, d) => rutynaWieczor(dane, k, d).kroki.map((x) => x.tekst).join(' | ');
  assert.match(tekst('2030-01-13'), /szampon i maska/);
  assert.match(tekst('2030-01-14'), /żel X/);
  assert.doesNotMatch(tekst('2030-01-16'), /żel X/);
  assert.match(tekst('2030-01-16', { treningKlub: true }), /żel X/);
  // Przed datą startu preparatu nie ma go nawet po treningu
  assert.doesNotMatch(tekst('2030-01-07'), /żel X/);
  assert.deepEqual(rutynaRano(dane, '2030-01-07').kroki[1].szczegoly, ['Zmocz', 'Uczesz']);
});

test('import wykrywa braki i zły plan', () => {
  assert.deepEqual(sprawdzDane(dane), []);
  assert.match(sprawdzDane({})[0], /To nie jest plik z planem/);
  const brak = przyklad();
  delete brak.bloki;
  assert.deepEqual(sprawdzDane(brak), ['Brakuje części: bloki']);
  const zly = przyklad();
  zly.posilki.zupa.skladniki[0].produkt = 'Nic';
  assert.match(sprawdzDane(zly)[0], /Nic/);
  const dziura = przyklad();
  dziura.tydzienSzkolny.dni.sr.splice(3, 1);
  assert.match(sprawdzDane(dziura)[0], /sr.*dziura/);
});
