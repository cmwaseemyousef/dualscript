# dualscript

A clean, **zero-dependency** Node.js CLI and library that separates a single script into two production-ready outputs:

1. **Phonetic / Spoken Script (`.spoken.txt`)** — optimized for AI Text-to-Speech (TTS), expanding numbers, currencies, percentages, dates/times, units, symbols, abbreviations, and mixed-language terms for natural pronunciation.
2. **Clean Display Script & Subtitles (`.display.txt` & `.srt`)** — formatted for on-screen video captions with balanced line wrapping and TTS-aligned SRT timestamps.

---

## Why `dualscript`?

Video creators, educators, and AI voice pipelines often write one script that has to serve two conflicting purposes:
- **Subtitles** should look concise and readable: `$19.99`, `50k`, `100%`, `Node.js CLI`, `AI & TTS`.
- **AI TTS engines** often mispronounce symbols, version numbers, currencies, acronyms, or English words embedded in another language (`ml` Malayalam, etc.).

`dualscript` solves this from a **single source script** using declarative, contributor-friendly JSON language rules under [`/rules`](./rules).

---

## Requirements

- **Node.js** `>= 18.0.0` (zero external npm dependencies)

---

## Installation

### Run locally / from source

```bash
git clone https://github.com/cmwaseemyousef/dualscript.git
cd dualscript
npm link   # optional: installs `dualscript` globally on your PATH
```

Or run directly with Node:

```bash
node ./bin/dualscript.js input.txt --lang en
```

---

## Quick Start

Run `dualscript` on the included [`input.txt`](./input.txt):

```bash
dualscript input.txt --lang en
```

This generates three files next to `input.txt` (or in `--out <dir>`):
- `input.spoken.txt`
- `input.display.txt`
- `input.srt`

### Example Input (`input.txt`)

```text
// Sample dualscript input demonstrating numbers, currencies, symbols,
// acronyms, pause markers, and explicit {display|spoken} overrides.

Welcome to dualscript v1.0.0! [pause:short] Today we are converting 1 single script into 2 clean outputs: TTS audio & video subtitles.

At 10:30 AM, our Node.js CLI processes 50k words at 100% accuracy — e.g., $19.99, ₹1,500, and 24/7 API uptime at 25°C.

Check out {dualscript|dual script} on GitHub at https://github.com/cmwaseemyousef/dualscript or reach us at hello@example.com!
```

### Generated Spoken Output (`input.spoken.txt`)

```text
Welcome to dual script version one point zero point zero! Today we are converting one single script into two clean outputs: T T S audio and video subtitles.

At ten thirty A M, our Node J S C L I processes fifty thousand words at one hundred percent accuracy — for example, nineteen dollars and ninety-nine cents, one thousand five hundred rupees, and twenty-four seven A P I uptime at twenty-five degrees Celsius.

Check out dual script on Git Hub at github dot com or reach us at hello at example dot com!
```

### Generated SRT Output (`input.srt`)

```srt
1
00:00:00,000 --> 00:00:04,350
Welcome to dualscript v1.0.0!

2
00:00:04,430 --> 00:00:09,180
Today we are converting 1 single
script into 2 clean outputs:

3
00:00:09,260 --> 00:00:12,410
TTS audio & video subtitles.
```

---

## Multilingual & Mixed-Language Examples

`dualscript` ships with [`rules/en.json`](./rules/en.json) (English), [`rules/es.json`](./rules/es.json) (Spanish) and [`rules/ml.json`](./rules/ml.json) (Malayalam with mixed English tech terms):

```bash
echo "ഇന്ന് നമ്മൾ AI & Node.js ഉപയോഗിച്ച് 100% free ആയി ഒരു CLI tool ഉണ്ടാക്കാം. വില ₹500!" | dualscript - --lang ml --stdout
```

**Spoken output (`ml`):**
```text
ഇന്ന് നമ്മൾ എ ഐ ആൻഡ് നോഡ് ജെ എസ് ഉപയോഗിച്ച് നൂറ് ശതമാനം ഫ്രീ ആയി ഒരു സി എൽ ഐ ടൂൾ ഉണ്ടാക്കാം. വില അഞ്ഞൂറ് രൂപ!
```

**Display output (`ml`):**
```text
ഇന്ന് നമ്മൾ AI & Node.js ഉപയോഗിച്ച് 100% free ആയി ഒരു CLI tool ഉണ്ടാക്കാം. വില ₹500!
```

**Spanish (`es`)**

```bash
echo "La API de GitHub v2.0 mejora un 25%." | dualscript - --lang es --stdout
```

The narration reads “La a pe i de Git Hub versión dos punto cero mejora un veinticinco por ciento.”
The display and SRT keep the original terms and digits. For gender-specific forms, use an override
like `{21|veintiuna} páginas`.

---

## Inline Script Directives (Optional)

Plain text works out of the box. When you want fine-grained control in a specific line, you can use:

| Syntax | Display / SRT | Spoken (TTS) |
| --- | --- | --- |
| `{display\|spoken}` | Renders `display` | Renders `spoken` verbatim (protected from further rule edits) |
| `[pause:short]` / `[pause:medium]` / `[pause:long]` | Stripped cleanly | Replaced with TTS pause punctuation (`,` or `...`) |
| `// comment` (at start of line) | Stripped cleanly | Stripped cleanly |

---

## CLI Usage & Options

```text
dualscript <input-file|-> [options]
```

| Option | Description | Default |
| --- | --- | --- |
| `-l, --lang <code>` | Language rule code (e.g. `en`, `ml`) or path to a custom `.json` rule file | `en` |
| `-o, --out <dir>` | Output directory for generated files | Input file's directory |
| `--name <basename>` | Base filename for generated outputs | Input filename without extension |
| `--rules-dir <dir>` | Custom directory containing `<lang>.json` rule files | `./rules` |
| `--only <types>` | Comma-separated subset: `spoken`, `display`, `srt` | All three |
| `--wpm <number>` | Speech rate (words per minute) used for SRT duration estimation | From rule (`150` for `en`, `135` for `ml`) |
| `--max-chars <number>` | Maximum characters per subtitle line | From rule (`42` for `en`, `40` for `ml`) |
| `--max-lines <number>` | Maximum lines per SRT cue | From rule (`2`) |
| `--stdout` | Print selected outputs to stdout instead of writing files | `false` |
| `--json` | Print `{ spoken, display, srt, cues, meta }` JSON to stdout | `false` |
| `--list-rules` | List available language rules | — |
| `--validate-rules` | Validate all `.json` rule files against the schema | — |
| `-h, --help` | Show CLI help | — |
| `-v, --version` | Show CLI version | — |

### More CLI Examples

```bash
# Write outputs to a dedicated directory
dualscript input.txt --lang en --out ./dist --name episode-01

# Print only the TTS spoken script to stdout (pipeable to TTS engines)
dualscript input.txt --only spoken --stdout

# Read from stdin and emit structured JSON
dualscript - --lang en --json < input.txt

# Use a custom external rule file
dualscript script.txt --lang ./my-rules/es.json --out ./dist

# List and validate rules
dualscript --list-rules
dualscript --validate-rules
```

---

## Programmatic API

```js
import { processScript } from 'dualscript';

const result = processScript('Save $19.99 on Node.js CLI v2.0!', {
  lang: 'en',
  wpm: 150,
  maxCharsPerLine: 42
});

console.log(result.spoken);  // "Save nineteen dollars and ninety-nine cents on Node J S C L I version two point zero!"
console.log(result.display); // "Save $19.99 on Node.js CLI v2.0!"
console.log(result.srt);     // Formatted SRT subtitle string
console.log(result.meta);    // { lang: 'en', language: 'English', wpm: 150, cueCount: 1, totalDurationMs: 5550 }
```

---

## Project Structure

```text
dualscript/
├── bin/
│   └── dualscript.js      # Zero-dep CLI entrypoint
├── src/
│   ├── index.js           # Public API (`processScript`, `loadRules`, etc.)
│   ├── rules.js           # Rule loader and schema validator
│   ├── spoken.js          # Phonetic/TTS transformation pipeline
│   ├── numbers.js         # Number, currency, ordinal, and percentage verbalizer
│   ├── display.js         # Display script cleaner and directive resolver
│   └── srt.js             # Balanced line-wrapper and SRT timestamp generator
├── rules/
│   ├── en.json            # English rules
│   ├── es.json            # Spanish rules
│   └── ml.json            # Malayalam (+ mixed English) rules
├── test/
│   ├── dualscript.test.js # Unit & CLI integration tests
│   └── rules.test.js      # Rule schema validation tests
├── input.txt              # Sample script
├── CONTRIBUTING.md        # Guide for adding new language rules
└── LICENSE                # MIT License
```

---

## Contributing New Languages

We welcome pull requests adding new language rule files under [`/rules`](./rules)! See [CONTRIBUTING.md](./CONTRIBUTING.md) for the rule JSON schema, JSON-based number tables, and validation commands.

---

## License

[MIT](./LICENSE)
