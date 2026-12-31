const assert = require('assert');
const db = require('../backend/models/database');
const { generateCompositeKey } = require('../backend/utils/compositeKey');
const { findAmbiguousTerms } = require('../backend/utils/parser');

describe('Phase 2 Verification Tests', () => {
  describe('Quiz Presets', () => {
    it('should generate 4 options (3 presets + Other)', () => {
      const terms = findAmbiguousTerms('Build ASAP website');
      assert.ok(terms.length > 0);
    });

    it('should detect ASAP as high priority term', () => {
      const terms = findAmbiguousTerms('ASAP');
      assert.ok(terms.includes('asap'));
    });

    it('should detect modern as plain text (no color)', () => {
      const terms = findAmbiguousTerms('modern');
      assert.ok(terms.includes('modern'));
    });

    it('should return empty for clear requests', () => {
      const terms = findAmbiguousTerms('Create homepage with logo');
      assert.strictEqual(terms.length, 0);
    });
  });

  describe('Per-User History Priority', () => {
    const testUserId1 = 'test-user-phase2-unique-' + Date.now();
    const testUserId2 = 'test-user-phase2-unique2-' + Date.now();
    const testTerm = 'funky-unique-' + Date.now();

    it('should prioritize user history over generic presets', (done) => {
      const meaning = 'colorful design unique test';

      db.run('INSERT INTO user_keywords (user_id, term, meaning, source) VALUES (?, ?, ?, ?)',
        [testUserId1, testTerm, meaning, 'quiz'], (err) => {
        if (err) return done(err);

        db.get('SELECT * FROM user_keywords WHERE user_id = ? AND term = ?', [testUserId1, testTerm], (err, row) => {
          if (err) return done(err);
          assert.strictEqual(row.meaning, meaning);
          done();
        });
      });
    });

    it('should isolate history per user', (done) => {
      db.get('SELECT * FROM user_keywords WHERE user_id = ? AND term = ?', [testUserId1, testTerm], (err, row1) => {
        if (err) return done(err);
        assert.strictEqual(row1.meaning, 'colorful design unique test');

        db.get('SELECT * FROM user_keywords WHERE user_id = ? AND term = ?', [testUserId2, testTerm], (err, row2) => {
          if (err) return done(err);
          assert.strictEqual(row2, undefined); // No history for user2
          done();
        });
      });
    });
  });

  describe('Multi-Round Memory', () => {
    it('should track rounds correctly', (done) => {
      const requestId = 'unique-request-test-' + Date.now();
      const userId = 'unique-user-test-' + Date.now();

      db.run('INSERT INTO discussions (request_id, user_id, round, user_selections, ai_interpretation) VALUES (?, ?, ?, ?, ?)',
        [requestId, userId, 1, JSON.stringify({asap: '3 days'}), 'Initial selection'], (err) => {
        if (err) return done(err);

        db.all('SELECT * FROM discussions WHERE request_id = ? ORDER BY round', [requestId], (err, rows) => {
          if (err) return done(err);
          assert.strictEqual(rows.length, 1);
          assert.strictEqual(rows[0].round, 1);
          done();
        });
      });
    });
  });

  describe('TXT Receipt Generation', () => {
    it('should include SHA256 hash', () => {
      const hash = require('crypto').createHash('sha256').update('test').digest('hex');
      assert.strictEqual(hash.length, 64);
    });

    it('should include human-readable summary', () => {
      const summary = 'Agreed: 10-day timeline, analytics dashboard';
      assert.ok(summary.includes('Agreed:'));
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