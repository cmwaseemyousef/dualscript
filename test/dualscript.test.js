import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { processScript, toDisplay, toSpoken, toSrt, loadRules } from '../src/index.js';
import { integerToEnglish, integerToEnglishOrdinal, integerToMalayalam } from '../src/numbers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CLI_PATH = path.join(ROOT_DIR, 'bin', 'dualscript.js');

describe('number verbalizers', () => {
  it('converts English integers and ordinals accurately', () => {
    assert.equal(integerToEnglish(0), 'zero');
    assert.equal(integerToEnglish(42), 'forty-two');
    assert.equal(integerToEnglish(1500), 'one thousand five hundred');
    assert.equal(integerToEnglish(2026), 'two thousand twenty-six');
    assert.equal(integerToEnglishOrdinal(1), 'first');
    assert.equal(integerToEnglishOrdinal(2), 'second');
    assert.equal(integerToEnglishOrdinal(3), 'third');
    assert.equal(integerToEnglishOrdinal(21), 'twenty-first');
    assert.equal(integerToEnglishOrdinal(100), 'one hundredth');
  });

  it('converts Malayalam integers accurately', () => {
    assert.equal(integerToMalayalam(0), 'പൂജ്യം');
    assert.equal(integerToMalayalam(25), 'ഇരുപത്തിയഞ്ച്');
    assert.equal(integerToMalayalam(105), 'നൂറ്റി അഞ്ച്');
    assert.equal(integerToMalayalam(1500), 'ആയിരത്തി അഞ്ഞൂറ്');
    assert.equal(integerToMalayalam(2026), 'രണ്ടായിരത്തി ഇരുപത്തിയാറ്');
    assert.equal(integerToMalayalam(100000), 'ഒരു ലക്ഷം');
  });
});

describe('English (en) dualscript processing', () => {
  const rules = loadRules('en');

  it('expands currencies, percentages, decimals, ordinals, and suffixes for TTS', () => {
    const input = 'Save $19.99 or ₹1,500 on your 1st order — 50k users rate it 99.9% & -5°C ready!';
    const spoken = toSpoken(input, rules);

    assert.match(spoken, /nineteen dollars and ninety-nine cents/);
    assert.match(spoken, /one thousand five hundred rupees/);
    assert.match(spoken, /first order/);
    assert.match(spoken, /fifty thousand users/);
    assert.match(spoken, /ninety-nine point nine percent/);
    assert.match(spoken, /and minus five degrees Celsius/);
  });

  it('expands abbreviations, mixed tech terms, times, versions, and URLs', () => {
    const input = 'At 10:30 AM, our Node.js CLI v2.1.0 API runs 24/7 at https://dualscript.dev/docs.';
    const spoken = toSpoken(input, rules);

    assert.match(spoken, /ten thirty A M/);
    assert.match(spoken, /Node J S C L I/);
    assert.match(spoken, /version two point one point zero/);
    assert.match(spoken, /A P I/);
    assert.match(spoken, /twenty-four seven/);
    assert.match(spoken, /at dual script dot dev\./);
  });

  it('preserves {display|spoken} overrides without corruption and cleans display output', () => {
    const input = [
      '// Director note: keep intro crisp',
      'Try {GPT-4o|G P T four oh} [pause:short] and {dualscript|dual script} today!'
    ].join('\n');

    const { spoken, display } = processScript(input, { lang: 'en' });

    assert.equal(spoken, 'Try G P T four oh, and dual script today!');
    assert.equal(display, 'Try GPT-4o and dualscript today!');
    assert.doesNotMatch(display, /Director note/);
  });
});

describe('Malayalam (ml) dualscript processing', () => {
  it('expands Malayalam numbers, currencies, and mixed English tech terms for TTS', () => {
    const input = 'ഇന്ന് നമ്മൾ AI & Node.js ഉപയോഗിച്ച് 100% free ആയി ഒരു CLI tool ഉണ്ടാക്കാം. വില ₹500!';
    const { spoken, display } = processScript(input, { lang: 'ml' });

    assert.match(spoken, /എ ഐ ആൻഡ് നോഡ് ജെ എസ്/);
    assert.match(spoken, /നൂറ് ശതമാനം ഫ്രീ/);
    assert.match(spoken, /സി എൽ ഐ ടൂൾ/);
    assert.match(spoken, /അഞ്ഞൂറ് രൂപ/);

    assert.equal(display, input);
  });
});

describe('JSON-table generic number strategy', () => {
  it('supports custom language rules purely from JSON without JS code changes', () => {
    const customRule = {
      code: 'es-mini',
      language: 'Spanish (Minimal)',
      numbers: {
        strategy: 'table',
        zero: 'cero',
        negative: 'menos',
        decimal: 'punto',
        percent: 'por ciento',
        table: {
          units: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'],
          teens: ['diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve'],
          tens: ['', '', 'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'],
          hundred: 'ciento',
          thousand: 'mil',
          million: 'millón'
        }
      },
      symbols: { '&': ' y ' }
    };

    const spoken = toSpoken('Tengo 25 & 100%', customRule);
    assert.equal(spoken, 'Tengo veinte cinco y uno ciento por ciento');
  });
});

describe('SRT subtitle generation', () => {
  it('produces valid SRT cues respecting line lengths and monotonic timestamps', () => {
    const text =
      'Welcome to dualscript! Here is a much longer subtitle sentence that should wrap cleanly across balanced lines without overflowing.';
    const { srt, cues } = toSrt(text, {
      wpm: 150,
      maxCharsPerLine: 42,
      maxLinesPerCue: 2,
      minDurationMs: 1200,
      maxDurationMs: 7000,
      gapMs: 80
    });

    assert.ok(cues.length >= 2);
    assert.match(srt, /^1\n\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}\n/);

    let prevEnd = -1;
    for (const cue of cues) {
      assert.ok(cue.startMs > prevEnd, 'cues must not overlap');
      assert.ok(cue.endMs > cue.startMs, 'cue end must be after start');
      const lines = cue.text.split('\n');
      assert.ok(lines.length <= 2, 'at most 2 lines per cue');
      for (const line of lines) {
        assert.ok(line.length <= 42, `line too long (${line.length}): "${line}"`);
      }
      prevEnd = cue.endMs;
    }
  });
});

describe('CLI integration', () => {
  it('writes spoken, display, and srt files to a target directory', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dualscript-test-'));
    try {
      const stdout = execFileSync(
        process.execPath,
        [CLI_PATH, path.join(ROOT_DIR, 'input.txt'), '--lang', 'en', '--out', tmpDir, '--name', 'sample'],
        { encoding: 'utf8' }
      );

      assert.match(stdout, /Processed \(en - English/);
      const spokenPath = path.join(tmpDir, 'sample.spoken.txt');
      const displayPath = path.join(tmpDir, 'sample.display.txt');
      const srtPath = path.join(tmpDir, 'sample.srt');

      assert.ok(fs.existsSync(spokenPath));
      assert.ok(fs.existsSync(displayPath));
      assert.ok(fs.existsSync(srtPath));

      const spoken = fs.readFileSync(spokenPath, 'utf8');
      const srt = fs.readFileSync(srtPath, 'utf8');
      assert.match(spoken, /nineteen dollars and ninety-nine cents/);
      assert.match(srt, /00:00:00,000 -->/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('supports stdin input and --json output', () => {
    const output = execFileSync(process.execPath, [CLI_PATH, '-', '--lang', 'en', '--json'], {
      input: 'We shipped 3 CLI tools & 100% tests.',
      encoding: 'utf8'
    });

    const parsed = JSON.parse(output);
    assert.equal(parsed.spoken, 'We shipped three C L I tools and one hundred percent tests.');
    assert.equal(parsed.display, 'We shipped 3 CLI tools & 100% tests.');
    assert.equal(parsed.meta.lang, 'en');
    assert.equal(parsed.cues.length, 1);
  });

  it('validates all built-in rules via --validate-rules', () => {
    const output = execFileSync(process.execPath, [CLI_PATH, '--validate-rules'], {
      encoding: 'utf8'
    });
    assert.match(output, /PASS\s+en\.json/);
    assert.match(output, /PASS\s+ml\.json/);
  });
});
