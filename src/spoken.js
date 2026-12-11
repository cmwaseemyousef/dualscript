import { expandNumbers } from './numbers.js';
import { normalizeWhitespace, stripCommentLines } from './display.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function applyBoundaryMap(text, mapping = {}) {
  const entries = Object.entries(mapping).sort((a, b) => b[0].length - a[0].length);
  let result = text;

  for (const [key, replacement] of entries) {
    if (!key) continue;
    const regex = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegex(key)}(?![\\p{L}\\p{N}_])`, 'gu');
    result = result.replace(regex, replacement);
  }

  return result;
}

function applyLiteralMap(text, mapping = {}) {
  const entries = Object.entries(mapping).sort((a, b) => b[0].length - a[0].length);
  let result = text;

  for (const [key, replacement] of entries) {
    if (!key) continue;
    result = result.replaceAll(key, replacement);
  }

  return result;
}

function applyPatterns(text, patterns = [], targetStage = 'preNumbers') {
  let result = text;

  for (const entry of patterns) {
    const stage = entry.stage || 'preNumbers';
    if (stage !== targetStage) continue;
    const flags = entry.flags || 'g';
    const regex = new RegExp(entry.match, flags);
    result = result.replace(regex, entry.replace);
  }

  return result;
}

function encodeSentinel(index) {
  const digits = String(index)
    .split('')
    .map((d) => String.fromCharCode(0xe010 + Number.parseInt(d, 10)))
    .join('');
  return `\uE000${digits}\uE001`;
}

function decodeSentinelDigits(encoded) {
  let numStr = '';
  for (const ch of encoded) {
    numStr += String(ch.charCodeAt(0) - 0xe010);
  }
  return Number.parseInt(numStr, 10);
}

/**
 * Transform an input script into a phonetic/spoken script optimized for AI Text-to-Speech.
 *
 * Pipeline:
 * 1. Strip `//` comment lines
 * 2. Protect `{display|spoken}` overrides using sentinel tokens
 * 3. Convert `[pause(:short|medium|long)]` markers to TTS pauses
 * 4. Run `preNumbers` regex patterns (times, versions, URLs, unit idioms)
 * 5. Expand terms and abbreviations (boundary-aware, longest-first)
 * 6. Expand currencies, percentages, suffixes, ordinals, and numbers
 * 7. Expand remaining symbols
 * 8. Run `postNumbers` regex patterns
 * 9. Restore `{display|spoken}` overrides and normalize whitespace
 *
 * @param {string} input
 * @param {object} [rules]
 * @returns {string}
 */
export function toSpoken(input, rules = {}) {
  let result = stripCommentLines(input);

  // Protect explicit {display|spoken} overrides from downstream transformations.
  const protectedTokens = [];
  result = result.replace(/\{([^{}|]+)\|([^{}|]*)\}/g, (_match, _display, spoken) => {
    const token = encodeSentinel(protectedTokens.length);
    protectedTokens.push(spoken.trim());
    return token;
  });

  // Replace [pause] markers with TTS-friendly punctuation, avoiding duplicate commas after .!?
  const pauseMarkers = rules.tts?.pauseMarkers || {
    short: ',',
    medium: '...',
    long: '...'
  };
  result = result.replace(
    /([.!?])?\s*\[pause(?::(short|medium|long))?\]/gi,
    (_match, punct, level) => {
      const key = (level || 'medium').toLowerCase();
      if (punct) {
        return key === 'short' ? punct : `${punct} ...`;
      }
      return pauseMarkers[key] ?? '...';
    }
  );

  const patterns = Array.isArray(rules.patterns) ? rules.patterns : [];

  result = applyPatterns(result, patterns, 'preNumbers');
  result = applyBoundaryMap(result, rules.terms);
  result = applyBoundaryMap(result, rules.abbreviations);
  result = expandNumbers(result, rules.numbers);
  result = applyLiteralMap(result, rules.symbols);
  result = applyPatterns(result, patterns, 'postNumbers');

  // Restore protected override phrases.
  result = result.replace(/\uE000([\uE010-\uE019]+)\uE001/g, (_match, encodedDigits) => {
    const idx = decodeSentinelDigits(encodedDigits);
    return protectedTokens[idx] ?? '';
  });

  return normalizeWhitespace(result);
}
