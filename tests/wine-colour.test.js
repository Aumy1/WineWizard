import test from 'node:test';
import assert from 'node:assert/strict';
import { liquidColour, glassColour, isSparkling, labLiquidColour } from '../frontend/src/wine-colour.js';

test('bottle colours follow the label colour and default to red', () => {
  assert.equal(liquidColour('White'), '#e6cf6a');
  assert.equal(liquidColour(' Rosé '), '#ec8b9b');
  assert.equal(liquidColour(''), liquidColour('Red'));
  assert.equal(glassColour('unknown'), glassColour('Red'));
  assert.equal(isSparkling('Sparkling'), true);
  assert.equal(isSparkling('Still'), false);
});

test('lab wine shade darkens with colour intensity and treats blanks as missing', () => {
  const lightness = value => Number(value.match(/(\d+)%\)$/)[1]);
  assert.ok(lightness(labLiquidColour(12, 1)) < lightness(labLiquidColour(2, 1)));
  assert.equal(labLiquidColour('', ''), labLiquidColour(undefined, null));
  assert.match(labLiquidColour(4.38, 1.05), /^hsl\(\d+, \d+%, \d+%\)$/);
});
