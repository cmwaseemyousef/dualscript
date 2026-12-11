# Contributing to `dualscript`

Thank you for your interest in contributing to `dualscript`! This project is intentionally **zero-dependency** and designed so anyone can add or improve language support by editing or adding JSON files under [`/rules`](./rules) — often without writing a single line of JavaScript.

---

## Adding a New Language Rule File

1. **Create a rule file** named `rules/<code>.json` using the ISO 639-1 language code (for example: `es.json`, `hi.json`, `ta.json`, `fr.json`, `de.json`).
2. **Make sure `code` matches the filename** (e.g., `"code": "es"` for `rules/es.json`).
3. **Validate your rule file** with:

   ```bash
   npm run validate-rules
   npm test
   ```

---

## Rule File Schema

Below is the annotated structure of a `rules/<code>.json` file:

```json
{
  "code": "es",
  "language": "Spanish",
  "nativeName": "Español",
  "direction": "ltr",
  "version": "1.0.0",
  "description": "Spanish TTS phonetic expansion and clean subtitle rules.",
  "tts": {
    "wpm": 145,
    "pauseMarkers": {
      "short": ",",
      "medium": "...",
      "long": "..."
    }
  },
  "subtitle": {
    "maxCharsPerLine": 42,
    "maxLinesPerCue": 2,
    "minDurationMs": 1200,
    "maxDurationMs": 7000,
    "gapMs": 80
  },
  "numbers": {
    "strategy": "table",
    "zero": "cero",
    "negative": "menos",
    "decimal": "punto",
    "percent": "por ciento",
    "suffixes": {
      "k": "mil",
      "K": "mil",
      "M": "millones"
    },
    "currencies": {
      "$": { "singular": "dólar", "plural": "dólares", "centsSingular": "centavo", "centsPlural": "centavos" },
      "€": { "singular": "euro", "plural": "euros", "centsSingular": "céntimo", "centsPlural": "céntimos" }
    },
    "table": {
      "units": ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"],
      "teens": ["diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve"],
      "tens": ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"],
      "hundred": "ciento",
      "thousand": "mil",
      "million": "millón"
    }
  },
  "patterns": [
    {
      "match": "\\bv(\\d+(?:\\.\\d+)+)\\b",
      "replace": "versión $1",
      "flags": "gi",
      "description": "Expand version strings like v2.0",
      "stage": "preNumbers"
    }
  ],
  "symbols": {
    "&": " y ",
    "+": " más ",
    "=": " igual a ",
    "@": " arroba "
  },
  "abbreviations": {
    "AI": "A I",
    "API": "A P I",
    "CLI": "C L I"
  },
  "terms": {
    "GitHub": "Git Hub",
    "Node.js": "Node J S"
  }
}
```

### Field Reference

| Field | Required | Description |
| --- | --- | --- |
| `code` | Yes | Short language code matching the filename (`<code>.json`). |
| `language` | Yes | English name of the language (e.g., `"Malayalam"`). |
| `nativeName` | No | Language name in its native script (e.g., `"മലയാളം"`). |
| `direction` | No | `"ltr"` (default) or `"rtl"`. |
| `tts` | No | `wpm` (words per minute for SRT timing) and `pauseMarkers` (`short`, `medium`, `long`). |
| `subtitle` | No | Default SRT formatting limits (`maxCharsPerLine`, `maxLinesPerCue`, `minDurationMs`, `maxDurationMs`, `gapMs`). |
| `numbers` | No | Number expansion strategy (`"en"`, `"ml"`, `"table"`, or `"none"`), currencies, suffixes, and optional JSON `table`. |
| `patterns` | No | Ordered array of regex transforms (`{ match, replace, flags, stage }`). `stage` can be `"preNumbers"` (default) or `"postNumbers"`. |
| `symbols` | No | Literal symbol-to-spoken-phrase map (applied longest-first after number expansion). |
| `abbreviations` | No | Unicode word-boundary-aware acronym and abbreviation expansions. |
| `terms` | No | Mixed-language, brand, or technical term phonetic spellings. |
| `display` | No | Optional boundary-aware cleanups applied only to the display/SRT output. |

---

## Transformation Order (`toSpoken`)

Understanding the pipeline order helps prevent unintended double-replacements:

1. Strip `//` comment lines.
2. Protect explicit `{display|spoken}` overrides.
3. Convert `[pause(:short|medium|long)]` markers using `tts.pauseMarkers`.
4. Run `patterns` where `stage === "preNumbers"`.
5. Apply `terms` (Unicode boundary-aware, longest key first).
6. Apply `abbreviations` (Unicode boundary-aware, longest key first).
7. Expand currencies, percentages, suffixes (`k`, `M`, `B`), ordinals, decimals, and integers.
8. Apply `symbols` (literal replacement, longest key first).
9. Run `patterns` where `stage === "postNumbers"`.
10. Restore `{display|spoken}` overrides and normalize whitespace.

---

## Pull Request Checklist

- [ ] Keep `dualscript` **zero-dependency** (`package.json` must not add runtime `dependencies`).
- [ ] Run `npm run validate-rules` and ensure your rule file passes with zero errors.
- [ ] Run `npm test` and add practical test cases in `test/` for any new language or engine feature.
- [ ] Test your rule against realistic mixed-language or domain sentences using:
  ```bash
  node ./bin/dualscript.js - --lang <code> --stdout
  ```
