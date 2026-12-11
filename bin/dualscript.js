#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  processScript,
  listAvailableRules,
  validateRuleObject,
  DEFAULT_RULES_DIR
} from '../src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PACKAGE_JSON_PATH = path.resolve(__dirname, '..', 'package.json');

function getVersion() {
  try {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
    return pkg.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

function printHelp() {
  console.log(`dualscript v${getVersion()}
Separate a single script into a phonetic TTS script and clean display subtitles/SRT.

Usage:
  dualscript <input-file|-> [options]

Options:
  -l, --lang <code>        Language rule code or path to rule JSON (default: "en")
  -o, --out <dir>          Output directory (default: input file's directory)
      --name <basename>    Output base filename (default: input filename without ext)
      --rules-dir <dir>    Custom directory containing <lang>.json rule files
      --only <types>       Comma-separated outputs: spoken, display, srt (default: all)
      --wpm <number>       Speech rate in words per minute for SRT timing
      --max-chars <number> Max characters per subtitle line
      --max-lines <number> Max lines per SRT cue
      --stdout             Write selected output(s) to stdout instead of files
      --json               Write full result payload as JSON to stdout
      --list-rules         List available built-in or custom language rules
      --validate-rules     Validate all rule files in --rules-dir (or default rules/)
  -h, --help               Show this help message
  -v, --version            Show version number

Examples:
  dualscript input.txt --lang en
  dualscript script.txt --lang ml --out ./dist
  dualscript input.txt --only spoken --stdout
  dualscript - --lang en --json < input.txt
  dualscript --validate-rules
`);
}

function parsePositiveInt(value, flagName) {
  const num = Number.parseInt(value, 10);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error(`Option ${flagName} must be a positive integer, got "${value}"`);
  }
  return num;
}

function readStdin() {
  return fs.readFileSync(0, 'utf8');
}

function runValidateRules(rulesDir) {
  if (!fs.existsSync(rulesDir)) {
    console.error(`Rules directory not found: ${rulesDir}`);
    process.exitCode = 1;
    return;
  }

  const files = fs
    .readdirSync(rulesDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name)
    .sort();

  if (files.length === 0) {
    console.error(`No .json rule files found in ${rulesDir}`);
    process.exitCode = 1;
    return;
  }

  let hasFailures = false;
  for (const fileName of files) {
    const filePath = path.join(rulesDir, fileName);
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const result = validateRuleObject(parsed, fileName);
      if (result.valid) {
        const warnNote = result.warnings.length > 0 ? ` (${result.warnings.length} warning(s))` : '';
        console.log(`PASS  ${fileName} [${parsed.code} - ${parsed.language}]${warnNote}`);
        for (const warning of result.warnings) {
          console.warn(`  WARN: ${warning}`);
        }
      } else {
        hasFailures = true;
        console.error(`FAIL  ${fileName}`);
        for (const err of result.errors) {
          console.error(`  ERR: ${err}`);
        }
      }
    } catch (err) {
      hasFailures = true;
      console.error(`FAIL  ${fileName}: invalid JSON (${err.message})`);
    }
  }

  if (hasFailures) {
    process.exitCode = 1;
  }
}

function main() {
  let parsedArgs;
  try {
    parsedArgs = parseArgs({
      allowPositionals: true,
      options: {
        lang: { type: 'string', short: 'l', default: 'en' },
        out: { type: 'string', short: 'o' },
        name: { type: 'string' },
        'rules-dir': { type: 'string' },
        only: { type: 'string' },
        wpm: { type: 'string' },
        'max-chars': { type: 'string' },
        'max-lines': { type: 'string' },
        stdout: { type: 'boolean', default: false },
        json: { type: 'boolean', default: false },
        'list-rules': { type: 'boolean', default: false },
        'validate-rules': { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', short: 'v', default: false }
      }
    });
  } catch (err) {
    console.error(`Error: ${err.message}\nRun "dualscript --help" for usage.`);
    process.exitCode = 1;
    return;
  }

  const { values, positionals } = parsedArgs;
  const rulesDir = values['rules-dir'] ? path.resolve(values['rules-dir']) : DEFAULT_RULES_DIR;

  if (values.help) {
    printHelp();
    return;
  }

  if (values.version) {
    console.log(getVersion());
    return;
  }

  if (values['list-rules']) {
    const rules = listAvailableRules(rulesDir);
    if (rules.length === 0) {
      console.log(`No rules found in ${rulesDir}`);
      return;
    }
    console.log(`Available language rules (${rulesDir}):`);
    for (const rule of rules) {
      const native = rule.nativeName && rule.nativeName !== rule.language ? ` (${rule.nativeName})` : '';
      console.log(`  ${rule.code.padEnd(6)} ${rule.language}${native} — ${rule.description}`);
    }
    return;
  }

  if (values['validate-rules']) {
    runValidateRules(rulesDir);
    return;
  }

  if (positionals.length === 0) {
    console.error('Error: missing <input-file> argument.\nRun "dualscript --help" for usage.');
    process.exitCode = 1;
    return;
  }

  const inputArg = positionals[0];
  let inputText;
  let defaultOutDir = process.cwd();
  let defaultBaseName = 'output';

  try {
    if (inputArg === '-') {
      inputText = readStdin();
    } else {
      const resolvedInput = path.resolve(inputArg);
      if (!fs.existsSync(resolvedInput)) {
        throw new Error(`Input file not found: "${resolvedInput}"`);
      }
      inputText = fs.readFileSync(resolvedInput, 'utf8');
      defaultOutDir = path.dirname(resolvedInput);
      defaultBaseName = path.basename(resolvedInput, path.extname(resolvedInput));
    }

    const selectedTypes = new Set(
      values.only
        ? values.only
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        : ['spoken', 'display', 'srt']
    );

    const validTypes = new Set(['spoken', 'display', 'srt']);
    for (const type of selectedTypes) {
      if (!validTypes.has(type)) {
        throw new Error(`Invalid --only output type "${type}". Choose from: spoken, display, srt`);
      }
    }

    const result = processScript(inputText, {
      lang: values.lang,
      rulesDir,
      wpm: values.wpm ? parsePositiveInt(values.wpm, '--wpm') : undefined,
      maxCharsPerLine: values['max-chars'] ? parsePositiveInt(values['max-chars'], '--max-chars') : undefined,
      maxLinesPerCue: values['max-lines'] ? parsePositiveInt(values['max-lines'], '--max-lines') : undefined
    });

    if (values.json) {
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    if (values.stdout) {
      const sections = [];
      if (selectedTypes.has('spoken')) {
        sections.push(selectedTypes.size > 1 ? `=== SPOKEN ===\n${result.spoken}` : result.spoken);
      }
      if (selectedTypes.has('display')) {
        sections.push(selectedTypes.size > 1 ? `=== DISPLAY ===\n${result.display}` : result.display);
      }
      if (selectedTypes.has('srt')) {
        sections.push(selectedTypes.size > 1 ? `=== SRT ===\n${result.srt.trimEnd()}` : result.srt.trimEnd());
      }
      console.log(sections.join('\n\n'));
      return;
    }

    const outDir = values.out ? path.resolve(values.out) : defaultOutDir;
    const baseName = values.name || defaultBaseName;
    fs.mkdirSync(outDir, { recursive: true });

    const writtenFiles = [];
    if (selectedTypes.has('spoken')) {
      const spokenPath = path.join(outDir, `${baseName}.spoken.txt`);
      fs.writeFileSync(spokenPath, `${result.spoken}\n`, 'utf8');
      writtenFiles.push(spokenPath);
    }
    if (selectedTypes.has('display')) {
      const displayPath = path.join(outDir, `${baseName}.display.txt`);
      fs.writeFileSync(displayPath, `${result.display}\n`, 'utf8');
      writtenFiles.push(displayPath);
    }
    if (selectedTypes.has('srt')) {
      const srtPath = path.join(outDir, `${baseName}.srt`);
      fs.writeFileSync(srtPath, result.srt, 'utf8');
      writtenFiles.push(srtPath);
    }

    console.log(
      `Processed (${result.meta.lang} - ${result.meta.language}, ${result.meta.cueCount} SRT cue(s), ~${(
        result.meta.totalDurationMs / 1000
      ).toFixed(1)}s):`
    );
    for (const file of writtenFiles) {
      console.log(`  -> ${file}`);
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exitCode = 1;
  }
}

main();
