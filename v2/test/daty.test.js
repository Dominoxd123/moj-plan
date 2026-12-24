import test from 'node:test';
import assert from 'node:assert/strict';

process.env.TZ = 'Europe/Warsaw';
const { dodajDni, dzienTygodnia, ileDni, kluczDnia, naGodzine, naMinuty, poniedzialek, tydzien } = await import('../js/silnik/daty.js');
const { licznikDni } = await import('../js/silnik/postep.js');

test('klucz dnia wokół północy jest lokalny', () => {
  assert.equal(kluczDnia(new Date(2030, 0, 7, 23, 59, 59)), '2030-01-07');
  assert.equal(kluczDnia(new Date(2030, 0, 8, 0, 0, 1)), '2030-01-08');
  // W UTC to jeszcze poprzedni dzień
  assert.equal(kluczDnia(new Date(2030, 6, 1, 0, 30)), '2030-07-01');
});

test('przełom roku i rok przestępny', () => {
  assert.equal(dodajDni('2029-12-31', 1), '2030-01-01');
  assert.equal(dodajDni('2030-01-01', -1), '2029-12-31');
  assert.equal(dodajDni('2028-02-28', 1), '2028-02-29');
  assert.deepEqual(tydzien('2030-01-01'), ['2029-12-31', '2030-01-01', '2030-01-02', '2030-01-03', '2030-01-04', '2030-01-05', '2030-01-06']);
});

test('zmiana czasu nie gubi ani nie powtarza dnia', () => {
  for (const [od, doo] of [['2030-03-25', '2030-04-05'], ['2030-10-20', '2030-11-02']]) {
    let k = od, n = 0;
    while (k < doo) { const x = dodajDni(k, 1); assert.equal(ileDni(k, x), 1); assert.ok(x > k); k = x; n++; }
    assert.equal(k, doo);
    assert.equal(n, ileDni(od, doo));
  }
  assert.equal(dzienTygodnia('2030-03-31'), 'ndz');
  assert.equal(poniedzialek('2030-03-31'), '2030-03-25');
});

test('godziny w obie strony', () => {
  assert.equal(naMinuty('5:30'), 330);
  assert.equal(naGodzine(605), '10:05');
  assert.throws(() => naMinuty('25:00'));
});

test('licznik dni liczy pełne doby także przez zmianę czasu', () => {
  assert.deepEqual(licznikDni('2030-03-30T19:00', [], new Date(2030, 2, 31, 18, 59)).dni, 0);
  assert.deepEqual(licznikDni('2030-03-30T19:00', [], new Date(2030, 2, 31, 19, 0)).dni, 1);
  assert.equal(licznikDni('2030-01-01T12:00', [], new Date(2029, 11, 1)).dni, 0);
});

test('potknięcie nie kasuje rekordu ani sumy', () => {
  const l = licznikDni('2030-01-01T12:00', ['2030-01-11T12:00'], new Date(2030, 0, 14, 15, 0));
  assert.deepEqual(l, { dni: 3, godziny: 3, rekord: 10, suma: 13 });
});
