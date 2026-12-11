/**
 * Strip script comment lines (lines starting with `//` after optional whitespace).
 * @param {string} text
 * @returns {string}
 */
export function stripCommentLines(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');
}

/**
 * Normalize whitespace and punctuation spacing cleanly across paragraphs.
 * @param {string} text
 * @returns {string}
 */
export function normalizeWhitespace(text) {
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((para) =>
      para
        .split('\n')
        .map((line) => line.replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;!?])/g, '$1').trim())
        .filter((line) => line.length > 0)
        .join(' ')
    )
    .filter((para) => para.length > 0);

  return paragraphs.join('\n\n');
}

/**
 * Transform an input script into a clean display script suitable for subtitles and captions.
 * - Removes `//` comment lines
 * - Resolves `{display|spoken}` inline overrides to `display`
 * - Removes `[pause]` / `[pause:short|medium|long]` markers
 * - Applies optional `rules.display` replacements
 *
 * @param {string} input
 * @param {object} [rules]
 * @returns {string}
 */
export function toDisplay(input, rules = {}) {
  let result = stripCommentLines(input);

  // Resolve {display|spoken} -> display
  result = result.replace(/\{([^{}|]+)\|([^{}|]*)\}/g, '$1');

  // Remove TTS pause markers
  result = result.replace(/\[pause(?::(?:short|medium|long))?\]/gi, '');

  // Optional display-specific replacements from rules
  if (rules.display && typeof rules.display === 'object') {
    const entries = Object.entries(rules.display).sort((a, b) => b[0].length - a[0].length);
    for (const [key, value] of entries) {
      const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, 'gu');
      result = result.replace(regex, value);
    }
  }

  return normalizeWhitespace(result);
}
