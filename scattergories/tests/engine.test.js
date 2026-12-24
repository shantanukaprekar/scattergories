'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const Engine = require(path.join(__dirname, '..', 'engine.js'));
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'W'];

test('shuffle returns a new array with the same items', () => {
  const source = [1, 2, 3, 4, 5];
  const snapshot = source.slice();
  const result = Engine.shuffle(source, () => 0);

  assert.notEqual(result, source);
  assert.deepEqual(source, snapshot);
  assert.deepEqual(result.slice().sort((a, b) => a - b), snapshot);
});

test('shuffle is deterministic with an injected RNG and does not mutate the input', () => {
  const rng = () => 0.42;
  const a = Engine.shuffle(['a', 'b', 'c', 'd'], rng);
  const b = Engine.shuffle(['a', 'b', 'c', 'd'], rng);
  assert.deepEqual(a, b);
});

test('drawFromBag draws every item once before refilling', () => {
  let bag = [];
  const drawn = [];
  let rngCalls = 0;
  const rng = () => {
    rngCalls += 1;
    return (rngCalls % 7) / 7;
  };

  for (let i = 0; i < LETTERS.length; i += 1) {
    const result = Engine.drawFromBag(bag, LETTERS, rng, drawn.at(-1) ?? null);
    bag = result.remaining;
    drawn.push(result.value);
  }

  assert.equal(new Set(drawn).size, LETTERS.length);
  assert.equal(bag.length, 0);
  assert.ok(drawn.every((letter) => LETTERS.includes(letter)));
});

test('drawFromBag refills and avoids repeating the previous item when possible', () => {
  const all = ['A', 'B', 'C'];
  // Force a full bag then make the first shuffled item equal to the avoided item.
  const bag = ['A', 'B', 'C'];
  const result = Engine.drawFromBag(bag, all, () => 0, 'A');
  assert.notEqual(result.value, 'A');
  assert.deepEqual(result.remaining.slice().sort(), ['A', 'C']);
});

test('drawFromBag avoids a repeat even when the bag has only the avoided item left', () => {
  const all = ['A', 'B', 'C'];
  const result = Engine.drawFromBag(['B'], all, () => 0, 'B');
  assert.notEqual(result.value, 'B');
  assert.equal(result.remaining.length, 2);
  assert.ok(result.remaining.includes('B'));
});

test('drawFromBag handles a single-item pool without looping forever', () => {
  const result = Engine.drawFromBag([], ['A'], () => 0, 'A');
  assert.equal(result.value, 'A');
  assert.deepEqual(result.remaining, []);
});

test('normalizeText trims, collapses spaces and strips edge punctuation', () => {
  assert.equal(Engine.normalizeText('   "Blue   Whale"  '), 'blue whale');
  assert.equal(Engine.normalizeText('  Café  '), 'cafe');
  assert.equal(Engine.normalizeText(''), '');
  assert.equal(Engine.normalizeText(null), '');
});

test('getInitial finds the first letter even after quotes or punctuation', () => {
  assert.equal(Engine.getInitial('  "Banana"'), 'B');
  assert.equal(Engine.getInitial('...apple'), 'A');
  assert.equal(Engine.getInitial('123'), '');
  assert.equal(Engine.getInitial(''), '');
});

test('isValidAnswer compares initials case-insensitively', () => {
  assert.equal(Engine.isValidAnswer('banana', 'B'), true);
  assert.equal(Engine.isValidAnswer('  Banana split', 'b'), true);
  assert.equal(Engine.isValidAnswer('Apple', 'B'), false);
  assert.equal(Engine.isValidAnswer('   ', 'B'), false);
  assert.equal(Engine.isValidAnswer('Banana', ''), false);
});

test('evaluateAnswers marks correct, wrong-letter and blank answers', () => {
  const prompts = ['A fruit', 'An animal', 'A drink', 'A place', 'A game', 'A color'];
  const answers = ['Banana', 'Cat', '   ', 'Beach', '"Berry"', ''];
  const result = Engine.evaluateAnswers(prompts, answers, 'B');

  assert.equal(result.total, 6);
  assert.equal(result.score, 3);
  assert.deepEqual(
    result.items.map((item) => item.status),
    ['correct', 'wrong-letter', 'blank', 'correct', 'correct', 'blank']
  );
  assert.deepEqual(
    result.items.map((item) => item.points),
    [1, 0, 0, 1, 1, 0]
  );
  assert.equal(result.items[1].initial, 'C');
  assert.equal(result.items[1].answer, 'Cat');
});

test('evaluateAnswers tolerates missing or extra answers', () => {
  const result = Engine.evaluateAnswers(['One', 'Two'], ['Apple'], 'A');
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].status, 'correct');
  assert.equal(result.items[1].status, 'blank');
});

test('getScoreMessage stays encouraging at every score', () => {
  assert.equal(Engine.getScoreMessage(0, 6), Engine.SCORE_MESSAGES.zero);
  assert.equal(Engine.getScoreMessage(2, 6), Engine.SCORE_MESSAGES.low);
  assert.equal(Engine.getScoreMessage(3, 6), Engine.SCORE_MESSAGES.good);
  assert.equal(Engine.getScoreMessage(5, 6), Engine.SCORE_MESSAGES.great);
  assert.equal(Engine.getScoreMessage(6, 6), Engine.SCORE_MESSAGES.perfect);
  assert.match(Engine.getScoreMessage(6, 6), /every/i);
});

test('formatTime counts down in mm:ss and never goes negative', () => {
  assert.equal(Engine.formatTime(180), '03:00');
  assert.equal(Engine.formatTime(59), '00:59');
  assert.equal(Engine.formatTime(9.2), '00:09');
  assert.equal(Engine.formatTime(0), '00:00');
  assert.equal(Engine.formatTime(-5), '00:00');
  assert.equal(Engine.formatTime(NaN), '00:00');
});

test('timerPercent clamps between 0 and 1', () => {
  assert.equal(Engine.timerPercent(180, 180), 1);
  assert.equal(Engine.timerPercent(90, 180), 0.5);
  assert.equal(Engine.timerPercent(0, 180), 0);
  assert.equal(Engine.timerPercent(200, 180), 1);
  assert.equal(Engine.timerPercent(10, 0), 0);
});

test('updateStats adds stars and rounds, keeps the best score and unique lists', () => {
  const start = { stars: 0, rounds: 0, best: 0, playedLists: [] };
  const afterOne = Engine.updateStats(start, { score: 4, listId: 2 });
  const afterTwo = Engine.updateStats(afterOne, { score: 2, listId: 2 });
  const afterThree = Engine.updateStats(afterTwo, { score: 6, listId: 7 });

  assert.deepEqual(start, { stars: 0, rounds: 0, best: 0, playedLists: [] });
  assert.deepEqual(afterThree, { stars: 12, rounds: 3, best: 6, playedLists: [2, 7] });
});

test('sanitizeStats recovers from corrupt storage data', () => {
  assert.deepEqual(Engine.sanitizeStats(null), { stars: 0, rounds: 0, best: 0, playedLists: [] });
  assert.deepEqual(Engine.sanitizeStats({ stars: -3, rounds: 'x', best: 99, playedLists: 'nope' }), {
    stars: 0,
    rounds: 0,
    best: 6,
    playedLists: [],
  });
  assert.deepEqual(
    Engine.sanitizeStats({ stars: 3, rounds: 1, best: 3, playedLists: [0, 0, 5, 99, '3'] }),
    { stars: 3, rounds: 1, best: 3, playedLists: [0, 5, 3] }
  );
});

test('pickRandomDisplayLetter returns a different preview letter than the current one', () => {
  const preview = Engine.pickRandomDisplayLetter(LETTERS, 'B', () => 0.2);
  assert.notEqual(preview, 'B');
  assert.ok(LETTERS.includes(preview));
});
