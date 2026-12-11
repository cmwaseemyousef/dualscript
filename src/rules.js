import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_RULES_DIR = path.resolve(__dirname, '..', 'rules');

const VALID_STRATEGIES = new Set(['en', 'ml', 'table', 'none']);
const VALID_DIRECTIONS = new Set(['ltr', 'rtl']);

/**
 * Validate a parsed rule object against the dualscript rule schema.
 * @param {unknown} rule
 * @param {string} [sourceName]
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateRuleObject(rule, sourceName = 'rule') {
  const errors = [];
  const warnings = [];

  if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
    return { valid: false, errors: [`${sourceName}: rule must be a JSON object`], warnings };
  }

  for (const field of ['code', 'language']) {
    if (typeof rule[field] !== 'string' || rule[field].trim() === '') {
      errors.push(`${sourceName}: missing required non-empty string field "${field}"`);
    }
  }

  if (rule.direction !== undefined && !VALID_DIRECTIONS.has(rule.direction)) {
    errors.push(`${sourceName}: "direction" must be "ltr" or "rtl"`);
  }

  if (rule.tts !== undefined) {
    if (typeof rule.tts !== 'object' || rule.tts === null) {
      errors.push(`${sourceName}: "tts" must be an object`);
    } else if (rule.tts.wpm !== undefined && (typeof rule.tts.wpm !== 'number' || rule.tts.wpm <= 0)) {
      errors.push(`${sourceName}: "tts.wpm" must be a positive number`);
    }
  }

  if (rule.subtitle !== undefined) {
    if (typeof rule.subtitle !== 'object' || rule.subtitle === null) {
      errors.push(`${sourceName}: "subtitle" must be an object`);
    } else {
      for (const key of ['maxCharsPerLine', 'maxLinesPerCue', 'minDurationMs', 'maxDurationMs', 'gapMs']) {
        if (rule.subtitle[key] !== undefined && (typeof rule.subtitle[key] !== 'number' || rule.subtitle[key] < 0)) {
          errors.push(`${sourceName}: "subtitle.${key}" must be a non-negative number`);
        }
      }
    }
  }

  if (rule.numbers !== undefined) {
    if (typeof rule.numbers !== 'object' || rule.numbers === null) {
      errors.push(`${sourceName}: "numbers" must be an object`);
    } else if (rule.numbers.strategy !== undefined && !VALID_STRATEGIES.has(rule.numbers.strategy)) {
      errors.push(
        `${sourceName}: "numbers.strategy" must be one of ${Array.from(VALID_STRATEGIES).join(', ')}`
      );
    }
  }

  if (rule.patterns !== undefined) {
    if (!Array.isArray(rule.patterns)) {
      errors.push(`${sourceName}: "patterns" must be an array`);
    } else {
      rule.patterns.forEach((entry, index) => {
        if (!entry || typeof entry !== 'object') {
          errors.push(`${sourceName}: patterns[${index}] must be an object`);
          return;
        }
        if (typeof entry.match !== 'string' || entry.match.length === 0) {
          errors.push(`${sourceName}: patterns[${index}].match must be a non-empty regex string`);
        } else {
          try {
            // Verify regex compiles cleanly with specified flags.
            new RegExp(entry.match, entry.flags || 'g');
          } catch (err) {
            errors.push(`${sourceName}: patterns[${index}].match is invalid regex (${err.message})`);
          }
        }
        if (typeof entry.replace !== 'string') {
          errors.push(`${sourceName}: patterns[${index}].replace must be a string`);
        }
      });
    }
  }

  for (const mapField of ['symbols', 'abbreviations', 'terms', 'display']) {
    if (rule[mapField] !== undefined) {
      if (typeof rule[mapField] !== 'object' || rule[mapField] === null || Array.isArray(rule[mapField])) {
        errors.push(`${sourceName}: "${mapField}" must be a key-value object`);
      } else {
        for (const [key, value] of Object.entries(rule[mapField])) {
          if (typeof value !== 'string') {
            errors.push(`${sourceName}: "${mapField}.${key}" value must be a string`);
          }
        }
      }
    }
  }

  if (!rule.symbols && !rule.abbreviations && !rule.terms && !rule.patterns) {
    warnings.push(`${sourceName}: rule defines no symbols, abbreviations, terms, or patterns`);
  }

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * List available rule files in a rules directory.
 * @param {string} [rulesDir]
 * @returns {Array<{ code: string, language: string, nativeName: string, description: string, filePath: string }>}
 */
export function listAvailableRules(rulesDir = DEFAULT_RULES_DIR) {
  if (!fs.existsSync(rulesDir)) {
    return [];
  }

  const entries = fs.readdirSync(rulesDir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) {
      continue;
    }
    const filePath = path.join(rulesDir, entry.name);
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      results.push({
        code: parsed.code || path.basename(entry.name, '.json'),
        language: parsed.language || entry.name,
        nativeName: parsed.nativeName || parsed.language || '',
        description: parsed.description || '',
        filePath
      });
    } catch {
      results.push({
        code: path.basename(entry.name, '.json'),
        language: '(invalid JSON)',
        nativeName: '',
        description: '',
        filePath
      });
    }
  }

  return results.sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * Load and validate a language rule by code (e.g. "en") or explicit file path.
 * @param {string} langOrPath
 * @param {string} [rulesDir]
 * @returns {object}
 */
export function loadRules(langOrPath = 'en', rulesDir = DEFAULT_RULES_DIR) {
  const isFilePath =
    langOrPath.endsWith('.json') || langOrPath.includes('/') || langOrPath.includes('\\');
  const resolvedPath = isFilePath
    ? path.resolve(langOrPath)
    : path.join(rulesDir, `${langOrPath}.json`);

  if (!fs.existsSync(resolvedPath)) {
    const available = listAvailableRules(rulesDir).map((r) => r.code).join(', ');
    throw new Error(
      `Language rule "${langOrPath}" not found at "${resolvedPath}". Available rules: ${available || 'none'}`
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
  } catch (err) {
    throw new Error(`Failed to parse rule file "${resolvedPath}": ${err.message}`);
  }

  const validation = validateRuleObject(parsed, path.basename(resolvedPath));
  if (!validation.valid) {
    throw new Error(`Invalid rule file "${resolvedPath}":\n- ${validation.errors.join('\n- ')}`);
  }

  return parsed;
}
