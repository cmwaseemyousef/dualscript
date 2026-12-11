import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_RULES_DIR, validateRuleObject } from '../src/rules.js';

describe('language rule files under /rules', () => {
  const files = fs
    .readdirSync(DEFAULT_RULES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name);

  it('contains at least en.json and ml.json', () => {
    assert.ok(files.includes('en.json'), 'en.json should exist');
    assert.ok(files.includes('ml.json'), 'ml.json should exist');
  });

  for (const fileName of files) {
    it(`${fileName} passes schema validation`, () => {
      const filePath = path.join(DEFAULT_RULES_DIR, fileName);
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const result = validateRuleObject(parsed, fileName);

      assert.equal(result.valid, true, result.errors.join('; '));
      assert.equal(
        `${parsed.code}.json`,
        fileName,
        `rule.code "${parsed.code}" must match filename "${fileName}"`
      );
    });
  }

  it('rejects invalid rule definitions cleanly', () => {
    const badRule = {
      code: '',
      numbers: { strategy: 'invalid' },
      patterns: [{ match: '[unclosed', replace: 'x' }]
    };
    const result = validateRuleObject(badRule, 'bad.json');
    assert.equal(result.valid, false);
    assert.ok(result.errors.length >= 3);
  });
});
