import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { processScript } from '../src/index.js';

const spanish = (input) => processScript(input, { lang: 'es' });

describe('Spanish pronunciation', () => {
  it('keeps technical terms and numbers intact in the subtitles', () => {
    const input = 'La API de GitHub v2.0 mejora un 25%.';
    const { spoken, display, srt } = spanish(input);
    assert.equal(spoken, 'La a pe i de Git Hub versión dos punto cero mejora un veinticinco por ciento.');
    assert.equal(display, input);
    assert.ok(srt.includes(input));
  });

  it('handles accented compounds, hundreds and calendar years', () => {
    assert.equal(spanish('16, 22, 23, 26, 42.').spoken, 'dieciséis, veintidós, veintitrés, veintiséis, cuarenta y dos.');
    assert.equal(spanish('100, 101, 500, 700, 900.').spoken, 'cien, ciento uno, quinientos, setecientos, novecientos.');
    assert.equal(spanish('1k, 31k, 1M.').spoken, 'mil, treinta y un mil, un millón.');
    assert.equal(spanish('En 2026: 1000 + 200.').spoken, 'En dos mil veintiséis: mil más doscientos.');
  });

  it('handles currency and decimal percentages', () => {
    assert.equal(spanish('€1, €21 y $32.50.').spoken, 'un euro, veintiún euros y treinta y dos dólares con cincuenta centavos.');
    assert.equal(spanish('€1200, €1.01 y $2M.').spoken, 'mil doscientos euros, un euro con un céntimo y dos millones de dólares.');
    assert.equal(spanish('De -5% a 3,5%.').spoken, 'De menos cinco por ciento a tres punto cinco por ciento.');
  });

  it('respects word boundaries, pauses and explicit overrides', () => {
    const { spoken, display } = spanish('CAPITAL [pause:short] {IA|inteligencia artificial} & CLI.');
    assert.equal(spoken, 'CAPITAL, inteligencia artificial y ce ele i.');
    assert.equal(display, 'CAPITAL IA & CLI.');
  });
});
