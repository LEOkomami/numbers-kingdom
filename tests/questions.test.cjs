const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../questions.js'), 'utf8');
const questions = vm.runInNewContext(source + '\nQuestions');

function checkRound(round, max) {
  assert.equal(round.length, 3);
  for (const q of round) {
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= max);
    if (q.kind === 'add') assert.equal(q.answer, q.a + q.b);
    if (q.kind === 'take') assert.equal(q.answer, q.a - q.b);
    const options = questions.choices(q.answer);
    assert.ok(options.includes(q.answer));
    assert.equal(options.length, 3);
    assert.equal(new Set(options).size, 3);
    assert.ok(options.every(x => Number.isInteger(x) && x >= 0 && x <= 10));
  }
}

test('every tile has a matching and counting lesson, including zero', () => {
  for (let n = 0; n <= 10; n++) {
    const round = questions.lesson(n, 1);
    checkRound(round, 10);
    assert.ok(round.every(q => q.answer === n));
    assert.equal(round[1].kind, n ? 'touch' : 'zero');
  }
});

test('math starts on the chosen number and varies the result', () => {
  for (let n = 0; n <= 10; n++) {
    for (const level of [2, 3]) {
      for (let i = 0; i < 100; i++) {
        const round = questions.lesson(n, level);
        checkRound(round, 10);
        assert.equal(round[0].a, n);
        assert.ok(round.every(q => q.kind === (level === 2 ? 'add' : 'take')));
        assert.equal(new Set(round.map(q => q.answer)).size, 3);
      }
    }
  }
});

test('mixed practice stays within five', () => {
  for (let i = 0; i < 100; i++) checkRound(questions.practice(), 5);
});
