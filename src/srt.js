/**
 * Format milliseconds as an SRT timestamp: HH:MM:SS,mmm
 * @param {number} ms
 * @returns {string}
 */
export function formatSrtTimestamp(ms) {
  const safeMs = Math.max(0, Math.round(ms));
  const hours = Math.floor(safeMs / 3_600_000);
  const minutes = Math.floor((safeMs % 3_600_000) / 60_000);
  const seconds = Math.floor((safeMs % 60_000) / 1000);
  const millis = safeMs % 1000;

  return (
    `${String(hours).padStart(2, '0')}:` +
    `${String(minutes).padStart(2, '0')}:` +
    `${String(seconds).padStart(2, '0')},` +
    `${String(millis).padStart(3, '0')}`
  );
}

/**
 * Split display text into sentence-like segments while preserving punctuation.
 * @param {string} displayText
 * @returns {string[]}
 */
export function splitIntoSentences(displayText) {
  const paragraphs = displayText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sentences = [];
  for (const para of paragraphs) {
    // Split after sentence-ending punctuation followed by whitespace.
    const parts = para
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    sentences.push(...parts);
  }
  return sentences;
}

/**
 * Wrap a single phrase into balanced lines of at most `maxCharsPerLine`.
 * When a phrase fits in 2 lines, balances the split near the midpoint for readability.
 * @param {string} text
 * @param {number} maxCharsPerLine
 * @returns {string[]}
 */
function wrapText(text, maxCharsPerLine) {
  if (text.length <= maxCharsPerLine) {
    return [text];
  }

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  // If the phrase fits into two balanced lines, split near the midpoint.
  if (text.length <= maxCharsPerLine * 2) {
    let bestSplit = -1;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let i = 1; i < words.length; i++) {
      const left = words.slice(0, i).join(' ');
      const right = words.slice(i).join(' ');
      if (left.length <= maxCharsPerLine && right.length <= maxCharsPerLine) {
        const diff = Math.abs(left.length - right.length);
        if (diff < bestScore) {
          bestScore = diff;
          bestSplit = i;
        }
      }
    }

    if (bestSplit !== -1) {
      return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
    }
  }

  // Greedy wrap for longer segments.
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

/**
 * Break a sentence into subtitle cues adhering to maxCharsPerLine and maxLinesPerCue.
 * Prefers splitting long sentences on clause punctuation (commas, semicolons, dashes).
 * @param {string} sentence
 * @param {number} maxCharsPerLine
 * @param {number} maxLinesPerCue
 * @returns {string[]}
 */
function chunkSentenceIntoCues(sentence, maxCharsPerLine, maxLinesPerCue) {
  const maxCueChars = maxCharsPerLine * maxLinesPerCue;
  if (sentence.length <= maxCueChars) {
    return [wrapText(sentence, maxCharsPerLine).join('\n')];
  }

  // Try splitting on clause delimiters first.
  const clauses = sentence
    .split(/(?<=[,;:\u2014—])\s+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const groupedClauses = [];
  let buffer = '';

  for (const clause of clauses) {
    if (!buffer) {
      buffer = clause;
    } else if (buffer.length + 1 + clause.length <= maxCueChars) {
      buffer = `${buffer} ${clause}`;
    } else {
      groupedClauses.push(buffer);
      buffer = clause;
    }
  }
  if (buffer) {
    groupedClauses.push(buffer);
  }

  const cues = [];
  for (const segment of groupedClauses) {
    const lines = wrapText(segment, maxCharsPerLine);
    for (let i = 0; i < lines.length; i += maxLinesPerCue) {
      cues.push(lines.slice(i, i + maxLinesPerCue).join('\n'));
    }
  }

  return cues;
}

/**
 * Count speakable words in a subtitle cue for duration estimation.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
  const matches = text.match(/[\p{L}\p{N}]+/gu);
  return matches ? matches.length : 1;
}

/**
 * Generate structured SRT cues and formatted SRT string from a clean display script.
 * @param {string} displayText
 * @param {object} [options]
 * @returns {{ srt: string, cues: Array<{ index: number, startMs: number, endMs: number, start: string, end: string, text: string }> }}
 */
export function toSrt(displayText, options = {}) {
  const wpm = options.wpm ?? 150;
  const maxCharsPerLine = options.maxCharsPerLine ?? 42;
  const maxLinesPerCue = options.maxLinesPerCue ?? 2;
  const minDurationMs = options.minDurationMs ?? 1200;
  const maxDurationMs = options.maxDurationMs ?? 7000;
  const gapMs = options.gapMs ?? 80;
  const estimateWordCount = typeof options.estimateWordCount === 'function' ? options.estimateWordCount : countWords;

  const sentences = splitIntoSentences(displayText);
  const rawCues = [];

  for (const sentence of sentences) {
    rawCues.push(...chunkSentenceIntoCues(sentence, maxCharsPerLine, maxLinesPerCue));
  }

  const cues = [];
  let cursorMs = 0;
  const msPerWord = 60_000 / Math.max(1, wpm);

  rawCues.forEach((cueText, idx) => {
    const words = Math.max(1, estimateWordCount(cueText));
    const estimatedMs = Math.round(words * msPerWord + 350);
    const durationMs = Math.min(maxDurationMs, Math.max(minDurationMs, estimatedMs));
    const startMs = cursorMs;
    const endMs = startMs + durationMs;

    cues.push({
      index: idx + 1,
      startMs,
      endMs,
      start: formatSrtTimestamp(startMs),
      end: formatSrtTimestamp(endMs),
      text: cueText
    });

    cursorMs = endMs + gapMs;
  });

  const srt = cues
    .map((cue) => `${cue.index}\n${cue.start} --> ${cue.end}\n${cue.text}`)
    .join('\n\n');

  return { srt: srt ? `${srt}\n` : '', cues };
}
