import test from 'node:test';
import assert from 'node:assert/strict';
import { przyklad } from './przyklad.js';
import { pustyStan } from '../js/silnik/stan.js';
import { modelDzis } from '../js/widoki/dzis-model.js';
import { ekranDzis } from '../js/widoki/dzis.js';

const dane = przyklad();
const ekran = (klucz, { pomin = false } = {}) => {
  const stan = pustyStan('2030-01-14');
  stan.ustawienia.pominPierwszeDni = pomin;
  return ekranDzis(modelDzis({ dane, stan, teraz: new Date(2030, 0, 14, 12), klucz }), new Set());
};
const ile = (html, wzor) => (html.match(wzor) || []).length;

test('w pierwszym tygodniu są trzy rzeczy do zaznaczenia, a wpisy i tak widać', () => {
  const html = ekran('2030-01-14');
  assert.equal(ile(html, /data-akcja="zrob"/g), 3);
  for (const id of ['w-waga', 'w-sen', 'w-dziennik']) assert.equal(ile(html, new RegExp(`id="${id}"`, 'g')), 1, id);
  for (const pole of ['energia', 'nastroj']) assert.equal(ile(html, new RegExp(`data-akcja="skala" data-pole="${pole}"`, 'g')), 5, pole);
});

test('pola na wpisy są też później, ale nie w dniu, którego jeszcze nie było', () => {
  assert.equal(ile(ekran('2030-01-14', { pomin: true }), /data-szybkie/g), 1);
  assert.equal(ile(ekran('2030-01-15', { pomin: true }), /data-szybkie/g), 0);
  assert.equal(ile(ekran('2030-01-15'), /data-szybkie/g), 0);
});
