const EN_UNITS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen'
];

const EN_TENS = [
  '', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'
];

const EN_SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

const EN_ORDINAL_EXCEPTIONS = {
  one: 'first',
  two: 'second',
  three: 'third',
  five: 'fifth',
  eight: 'eighth',
  nine: 'ninth',
  twelve: 'twelfth'
};

const ML_UNITS = [
  'പൂജ്യം', 'ഒന്ന്', 'രണ്ട്', 'മൂന്ന്', 'നാല്', 'അഞ്ച്', 'ആറ്', 'ഏഴ്', 'എട്ട്', 'ഒമ്പത്'
];

const ML_UNITS_COMPOUND = [
  '', 'യൊന്ന്', 'രണ്ട്', 'മൂന്ന്', 'നാല്', 'യഞ്ച്', 'യാറ്', 'യേഴ്', 'യെട്ട്', 'യൊമ്പത്'
];

const ML_TEENS = [
  'പത്ത്', 'പതിനൊന്ന്', 'പന്ത്രണ്ട്', 'പതിമൂന്ന്', 'പതിനാല്',
  'പതിനഞ്ച്', 'പതിനാറ്', 'പതിനേഴ്', 'പതിനെട്ട്', 'പത്തൊമ്പത്'
];

const ML_TENS_STANDALONE = {
  20: 'ഇരുപത്',
  30: 'മുപ്പത്',
  40: 'നാല്പത്',
  50: 'അമ്പത്',
  60: 'അറുപത്',
  70: 'എഴുപത്',
  80: 'എൺപത്',
  90: 'തൊണ്ണൂറ്'
};

const ML_TENS_PREFIX = {
  20: 'ഇരുപത്തി',
  30: 'മുപ്പത്തി',
  40: 'നാല്പത്തി',
  50: 'അമ്പത്തി',
  60: 'അറുപത്തി',
  70: 'എഴുപത്തി',
  80: 'എൺപത്തി',
  90: 'തൊണ്ണൂറ്റി'
};

const ML_HUNDREDS_STANDALONE = {
  1: 'നൂറ്',
  2: 'ഇരുന്നൂറ്',
  3: 'മുന്നൂറ്',
  4: 'നാനൂറ്',
  5: 'അഞ്ഞൂറ്',
  6: 'അറുന്നൂറ്',
  7: 'എഴുന്നൂറ്',
  8: 'എണ്ണൂറ്',
  9: 'തൊള്ളായിരം'
};

const ML_HUNDREDS_PREFIX = {
  1: 'നൂറ്റി',
  2: 'ഇരുന്നൂറ്റി',
  3: 'മുന്നൂറ്റി',
  4: 'നാനൂറ്റി',
  5: 'അഞ്ഞൂറ്റി',
  6: 'അറുന്നൂറ്റി',
  7: 'എഴുന്നൂറ്റി',
  8: 'എണ്ണൂറ്റി',
  9: 'തൊള്ളായിരത്തി'
};

const ML_THOUSANDS_STANDALONE = {
  1: 'ആയിരം',
  2: 'രണ്ടായിരം',
  3: 'മൂവായിരം',
  4: 'നാലായിരം',
  5: 'അയ്യായിരം',
  6: 'ആറായിരം',
  7: 'ഏഴായിരം',
  8: 'എട്ടായിരം',
  9: 'ഒമ്പതിനായിരം'
};

const ML_THOUSANDS_PREFIX = {
  1: 'ആയിരത്തി',
  2: 'രണ്ടായിരത്തി',
  3: 'മൂവായിരത്തി',
  4: 'നാലായിരത്തി',
  5: 'അയ്യായിരത്തി',
  6: 'ആറായിരത്തി',
  7: 'ഏഴായിരത്തി',
  8: 'എട്ടായിരത്തി',
  9: 'ഒമ്പതിനായിരത്തി'
};

function englishUnderThousand(n) {
  const parts = [];
  if (n >= 100) {
    parts.push(`${EN_UNITS[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    const tenWord = EN_TENS[Math.floor(n / 10)];
    const rem = n % 10;
    parts.push(rem > 0 ? `${tenWord}-${EN_UNITS[rem]}` : tenWord);
  } else if (n > 0) {
    parts.push(EN_UNITS[n]);
  }
  return parts.join(' ');
}

/**
 * Convert an integer to English words.
 * @param {number} num
 * @returns {string}
 */
export function integerToEnglish(num) {
  if (!Number.isFinite(num)) return String(num);
  if (num === 0) return 'zero';
  if (num < 0) return `minus ${integerToEnglish(Math.abs(num))}`;

  let n = Math.floor(num);
  const chunks = [];
  let scaleIndex = 0;

  while (n > 0 && scaleIndex < EN_SCALES.length) {
    const chunk = n % 1000;
    if (chunk > 0) {
      const words = englishUnderThousand(chunk);
      const scale = EN_SCALES[scaleIndex];
      chunks.unshift(scale ? `${words} ${scale}` : words);
    }
    n = Math.floor(n / 1000);
    scaleIndex++;
  }

  return chunks.join(' ');
}

/**
 * Convert an integer to an English ordinal word (e.g., 1 -> first, 21 -> twenty-first).
 * @param {number} num
 * @returns {string}
 */
export function integerToEnglishOrdinal(num) {
  const base = integerToEnglish(num);
  const lastSpace = base.lastIndexOf(' ');
  const prefix = lastSpace >= 0 ? `${base.slice(0, lastSpace + 1)}` : '';
  const tail = lastSpace >= 0 ? base.slice(lastSpace + 1) : base;

  const hyphenIdx = tail.lastIndexOf('-');
  const tailPrefix = hyphenIdx >= 0 ? `${tail.slice(0, hyphenIdx + 1)}` : '';
  const lastWord = hyphenIdx >= 0 ? tail.slice(hyphenIdx + 1) : tail;

  if (EN_ORDINAL_EXCEPTIONS[lastWord]) {
    return `${prefix}${tailPrefix}${EN_ORDINAL_EXCEPTIONS[lastWord]}`;
  }
  if (lastWord.endsWith('y')) {
    return `${prefix}${tailPrefix}${lastWord.slice(0, -1)}ieth`;
  }
  return `${prefix}${tailPrefix}${lastWord}th`;
}

function malayalamUnderHundred(n) {
  if (n < 10) return ML_UNITS[n];
  if (n < 20) return ML_TEENS[n - 10];
  const tens = Math.floor(n / 10) * 10;
  const rem = n % 10;
  if (rem === 0) return ML_TENS_STANDALONE[tens];
  return `${ML_TENS_PREFIX[tens]}${ML_UNITS_COMPOUND[rem]}`;
}

function malayalamUnderThousand(n) {
  if (n < 100) return malayalamUnderHundred(n);
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  if (rem === 0) return ML_HUNDREDS_STANDALONE[hundreds];
  return `${ML_HUNDREDS_PREFIX[hundreds]} ${malayalamUnderHundred(rem)}`;
}

/**
 * Convert an integer to Malayalam words (Indian numbering: thousand, lakh, crore).
 * @param {number} num
 * @returns {string}
 */
export function integerToMalayalam(num) {
  if (!Number.isFinite(num)) return String(num);
  if (num === 0) return ML_UNITS[0];
  if (num < 0) return `മൈനസ് ${integerToMalayalam(Math.abs(num))}`;

  let n = Math.floor(num);
  const parts = [];

  if (n >= 10_000_000) {
    const crores = Math.floor(n / 10_000_000);
    n %= 10_000_000;
    const croreWord = crores === 1 ? 'ഒരു' : integerToMalayalam(crores);
    parts.push(n > 0 ? `${croreWord} കോടിയെ` : `${croreWord} കോടി`);
  }

  if (n >= 100_000) {
    const lakhs = Math.floor(n / 100_000);
    n %= 100_000;
    const lakhWord = lakhs === 1 ? 'ഒരു' : integerToMalayalam(lakhs);
    parts.push(n > 0 ? `${lakhWord} ലക്ഷത്തി` : `${lakhWord} ലക്ഷം`);
  }

  if (n >= 1000) {
    const thousands = Math.floor(n / 1000);
    n %= 1000;
    if (thousands <= 9) {
      parts.push(n > 0 ? ML_THOUSANDS_PREFIX[thousands] : ML_THOUSANDS_STANDALONE[thousands]);
    } else {
      const prefix = malayalamUnderHundred(thousands);
      parts.push(n > 0 ? `${prefix} ആയിരത്തി` : `${prefix} ആയിരം`);
    }
  }

  if (n > 0) {
    parts.push(malayalamUnderThousand(n));
  }

  return parts.join(' ');
}

function integerFromTable(num, table = {}) {
  const units = table.units || EN_UNITS;
  const teens = table.teens || units.slice(10, 20);
  const tens = table.tens || EN_TENS;
  const hundred = table.hundred || 'hundred';
  const thousand = table.thousand || 'thousand';
  const million = table.million || 'million';

  if (num === 0) return units[0] || '0';
  if (num < 10) return units[num] || String(num);
  if (num < 20) return teens[num - 10] || units[num] || String(num);
  if (num < 100) {
    const t = Math.floor(num / 10);
    const r = num % 10;
    return r > 0 ? `${tens[t]} ${units[r]}` : tens[t];
  }
  if (num < 1000) {
    const h = Math.floor(num / 100);
    const r = num % 100;
    return r > 0 ? `${units[h]} ${hundred} ${integerFromTable(r, table)}` : `${units[h]} ${hundred}`;
  }
  if (num < 1_000_000) {
    const th = Math.floor(num / 1000);
    const r = num % 1000;
    return r > 0
      ? `${integerFromTable(th, table)} ${thousand} ${integerFromTable(r, table)}`
      : `${integerFromTable(th, table)} ${thousand}`;
  }
  if (num < 1_000_000_000) {
    const m = Math.floor(num / 1_000_000);
    const r = num % 1_000_000;
    return r > 0
      ? `${integerFromTable(m, table)} ${million} ${integerFromTable(r, table)}`
      : `${integerFromTable(m, table)} ${million}`;
  }
  return String(num);
}

/**
 * Convert an integer according to the rule's number strategy.
 * @param {number} num
 * @param {object} numberConfig
 * @returns {string}
 */
export function integerToWords(num, numberConfig = {}) {
  const strategy = numberConfig.strategy || 'en';
  if (strategy === 'none') return String(num);

  if (num < 0) {
    const negWord = numberConfig.negative || 'minus';
    return `${negWord} ${integerToWords(Math.abs(num), numberConfig)}`;
  }
  if (num === 0 && numberConfig.zero) {
    return numberConfig.zero;
  }

  if (strategy === 'ml') {
    return integerToMalayalam(num);
  }
  if (strategy === 'table') {
    return integerFromTable(num, numberConfig.table);
  }
  return integerToEnglish(num);
}

/**
 * Convert a decimal or integer string (e.g. "3.14", "-1,250", "42") into spoken words.
 * @param {string} rawNumber
 * @param {object} numberConfig
 * @returns {string}
 */
export function numberStringToWords(rawNumber, numberConfig = {}) {
  if ((numberConfig.strategy || 'en') === 'none') {
    return rawNumber;
  }

  const cleaned = rawNumber.replace(/,/g, '');
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [intPart, ...restParts] = unsigned.split('.');

  const intNum = Number.parseInt(intPart, 10);
  if (!Number.isFinite(intNum)) {
    return rawNumber;
  }

  const pieces = [];
  if (negative) {
    pieces.push(numberConfig.negative || 'minus');
  }
  pieces.push(integerToWords(intNum, numberConfig));

  if (restParts.length === 1 && restParts[0].length > 0) {
    pieces.push(numberConfig.decimal || 'point');
    for (const digitChar of restParts[0]) {
      const digit = Number.parseInt(digitChar, 10);
      pieces.push(integerToWords(digit, numberConfig));
    }
  } else if (restParts.length > 1) {
    const decimalWord = numberConfig.decimal || 'point';
    for (const part of restParts) {
      if (part.length === 0) continue;
      pieces.push(decimalWord);
      const partNum = Number.parseInt(part, 10);
      pieces.push(Number.isFinite(partNum) ? integerToWords(partNum, numberConfig) : part);
    }
  }

  return pieces.join(' ');
}

/**
 * Expand currencies, percentages, suffixes (k/M/B), ordinals, and plain numbers in text.
 * @param {string} text
 * @param {object} numberConfig
 * @returns {string}
 */
export function expandNumbers(text, numberConfig = {}) {
  if (!numberConfig || numberConfig.strategy === 'none') {
    return text;
  }

  const strategy = numberConfig.strategy || 'en';
  const currencies = numberConfig.currencies || {};
  const suffixes = numberConfig.suffixes || {};

  let result = text;

  // 1. Symbol-prefixed currency amounts: $19.99, ₹1,500, €50k, £2.5M
  const symbolKeys = Object.keys(currencies).filter((k) => /^[^\w\s]$/.test(k));
  if (symbolKeys.length > 0) {
    const escapedSymbols = symbolKeys.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
    const currencyRegex = new RegExp(
      `([${escapedSymbols}])(\\d{1,3}(?:,\\d{3})*|\\d+)(?:\\.(\\d+))?([kKMBT])?`,
      'g'
    );
    result = result.replace(currencyRegex, (_match, symbol, intRaw, decRaw, suffix) => {
      const meta = currencies[symbol];
      if (!meta) return _match;

      const intVal = Number.parseInt(intRaw.replace(/,/g, ''), 10);
      if (suffix && suffixes[suffix]) {
        const amountWords = decRaw
          ? numberStringToWords(`${intRaw}.${decRaw}`, numberConfig)
          : integerToWords(intVal, numberConfig);
        return `${amountWords} ${suffixes[suffix]} ${meta.plural || meta.singular}`;
      }

      if (decRaw && decRaw.length <= 2 && meta.centsPlural) {
        const centsVal = Number.parseInt(decRaw.padEnd(2, '0'), 10);
        const majorUnit = intVal === 1 ? meta.singular : meta.plural || meta.singular;
        const majorPhrase = `${integerToWords(intVal, numberConfig)} ${majorUnit}`;
        if (centsVal === 0) return majorPhrase;
        const minorUnit = centsVal === 1 ? meta.centsSingular || meta.centsPlural : meta.centsPlural;
        const connector = strategy === 'en' ? ' and ' : ' ';
        return `${majorPhrase}${connector}${integerToWords(centsVal, numberConfig)} ${minorUnit}`;
      }

      const fullWords = decRaw
        ? numberStringToWords(`${intRaw}.${decRaw}`, numberConfig)
        : integerToWords(intVal, numberConfig);
      const unit = intVal === 1 && !decRaw ? meta.singular : meta.plural || meta.singular;
      return `${fullWords} ${unit}`;
    });
  }

  // 2. Percentages: 100%, 99.9%
  const percentWord = numberConfig.percent || 'percent';
  result = result.replace(
    /(-?(?:\d{1,3}(?:,\d{3})*|\d+)(?:\.\d+)?)%/g,
    (_match, numRaw) => `${numberStringToWords(numRaw, numberConfig)} ${percentWord}`
  );

  // 3. Numbers with scale suffixes: 50k, 1.5M, 2B
  const suffixKeys = Object.keys(suffixes);
  if (suffixKeys.length > 0) {
    const suffixGroup = suffixKeys.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const suffixRegex = new RegExp(
      `(?<![\\p{L}\\p{N}_])(\\d{1,3}(?:,\\d{3})*|\\d+)(?:\\.(\\d+))?(${suffixGroup})(?![\\p{L}\\p{N}_])`,
      'gu'
    );
    result = result.replace(suffixRegex, (_match, intRaw, decRaw, suffix) => {
      const scaleWord = suffixes[suffix];
      const numWords = decRaw
        ? numberStringToWords(`${intRaw}.${decRaw}`, numberConfig)
        : integerToWords(Number.parseInt(intRaw.replace(/,/g, ''), 10), numberConfig);
      return `${numWords} ${scaleWord}`;
    });
  }

  // 4. English ordinals: 1st, 2nd, 3rd, 4th, 21st
  if (strategy === 'en') {
    result = result.replace(/\b(\d+)(?:st|nd|rd|th)\b/gi, (_match, digits) => {
      const val = Number.parseInt(digits, 10);
      return Number.isFinite(val) ? integerToEnglishOrdinal(val) : _match;
    });
  }

  // 5. Remaining standalone integers, decimals, and dotted version numbers (e.g. -5, 3.14, 2.1.0)
  result = result.replace(
    /(?<![\p{L}\p{N}_])(-?(?:\d{1,3}(?:,\d{3})*|\d+)(?:\.\d+)*)(?![\p{L}\p{N}_])/gu,
    (_match, numRaw) => numberStringToWords(numRaw, numberConfig)
  );

  return result;
}
