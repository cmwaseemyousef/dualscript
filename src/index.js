import { loadRules, listAvailableRules, validateRuleObject, DEFAULT_RULES_DIR } from './rules.js';
import { toDisplay } from './display.js';
import { toSpoken } from './spoken.js';
import { toSrt, countWords } from './srt.js';

/**
 * Process a single input script into spoken TTS text, clean display text, and SRT subtitles.
 *
 * @param {string} input Raw input script text
 * @param {object} [options]
 * @param {string} [options.lang='en'] Language rule code or path to a JSON rule file
 * @param {string} [options.rulesDir] Custom directory containing `<lang>.json` rule files
 * @param {object} [options.rules] Pre-loaded rule object (skips disk load if provided)
 * @param {number} [options.wpm] Override speech rate in words per minute
 * @param {number} [options.maxCharsPerLine] Override max characters per subtitle line
 * @param {number} [options.maxLinesPerCue] Override max lines per SRT cue
 * @param {number} [options.minDurationMs] Override minimum cue duration in ms
 * @param {number} [options.maxDurationMs] Override maximum cue duration in ms
 * @param {number} [options.gapMs] Override gap between SRT cues in ms
 * @returns {{
 *   spoken: string,
 *   display: string,
 *   srt: string,
 *   cues: Array<object>,
 *   meta: {
 *     lang: string,
 *     language: string,
 *     wpm: number,
 *     cueCount: number,
 *     totalDurationMs: number
 *   }
 * }}
 */
export function processScript(input, options = {}) {
  if (typeof input !== 'string') {
    throw new TypeError('Input script must be a string');
  }

  const rules = options.rules || loadRules(options.lang || 'en', options.rulesDir || DEFAULT_RULES_DIR);
  const wpm = options.wpm ?? rules.tts?.wpm ?? 150;

  const spoken = toSpoken(input, rules);
  const display = toDisplay(input, rules);

  const srtOptions = {
    wpm,
    maxCharsPerLine: options.maxCharsPerLine ?? rules.subtitle?.maxCharsPerLine ?? 42,
    maxLinesPerCue: options.maxLinesPerCue ?? rules.subtitle?.maxLinesPerCue ?? 2,
    minDurationMs: options.minDurationMs ?? rules.subtitle?.minDurationMs ?? 1200,
    maxDurationMs: options.maxDurationMs ?? rules.subtitle?.maxDurationMs ?? 7000,
    gapMs: options.gapMs ?? rules.subtitle?.gapMs ?? 80,
    estimateWordCount: (cueText) => countWords(toSpoken(cueText, rules))
  };

  const { srt, cues } = toSrt(display, srtOptions);
  const totalDurationMs = cues.length > 0 ? cues[cues.length - 1].endMs : 0;

  return {
    spoken,
    display,
    srt,
    cues,
    meta: {
      lang: rules.code,
      language: rules.language,
      wpm,
      cueCount: cues.length,
      totalDurationMs
    }
  };
}

export {
  loadRules,
  listAvailableRules,
  validateRuleObject,
  DEFAULT_RULES_DIR,
  toDisplay,
  toSpoken,
  toSrt
};
