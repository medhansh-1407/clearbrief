const assert = require('assert');
const db = require('../backend/models/database');
const { generateCompositeKey } = require('../backend/utils/compositeKey');
const { findAmbiguousTerms } = require('../backend/utils/parser');

describe('Phase 1 Tests', () => {
  describe('Composite Key Generation', () => {
    it('should generate same key for identical inputs', () => {
      const key1 = generateCompositeKey('Build website', 'test@example.com', new Date('2024-01-01T10:00:00Z'), 'manual');
      const key2 = generateCompositeKey('Build website', 'test@example.com', new Date('2024-01-01T10:00:00Z'), 'manual');
      assert.strictEqual(key1, key2);
    });

    it('should generate different keys for different senders', () => {
      const key1 = generateCompositeKey('Build website', 'user1@example.com', new Date('2024-01-01T10:00:00Z'), 'manual');
      const key2 = generateCompositeKey('Build website', 'user2@example.com', new Date('2024-01-01T10:00:00Z'), 'manual');
      assert.notStrictEqual(key1, key2);
    });

    it('should generate different keys for different timestamps', () => {
      const key1 = generateCompositeKey('Build website', 'test@example.com', new Date('2024-01-01T10:00:00Z'), 'manual');
      const key2 = generateCompositeKey('Build website', 'test@example.com', new Date('2024-01-01T11:00:00Z'), 'manual');
      assert.notStrictEqual(key1, key2);
    });
  });

  describe('Rule-Based Parser', () => {
    it('should detect ASAP term', () => {
      const terms = findAmbiguousTerms('Build this ASAP');
      assert.ok(terms.includes('asap'));
    });

    it('should detect modern term', () => {
      const terms = findAmbiguousTerms('Make a modern site');
      assert.ok(terms.includes('modern'));
    });

    it('should detect fuzzy matches (asap -> asap!)', () => {
      const terms = findAmbiguousTerms('Build this asap!');
      assert.ok(terms.includes('asap'));
    });

    it('should detect multiple terms', () => {
      const terms = findAmbiguousTerms('Build a modern simple fast mobile app ASAP');
      assert.ok(terms.length >= 5);
    });

    it('should return empty for clear requests', () => {
      const terms = findAmbiguousTerms('Create homepage with logo');
      assert.strictEqual(terms.length, 0);
    });
  });
});

if (require.main === module) {
  const Mocha = require('mocha');
  const mocha = new Mocha();
  mocha.addFile(__filename);
  mocha.run(failures => {
    process.exitCode = failures ? 1 : 0;
  });
}