'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const data = require(path.join(__dirname, '..', 'lists.js'));
const { lists, letters } = data;

test('there are exactly 16 lists with unique ids, titles and icons', () => {
  assert.equal(lists.length, 16);
  assert.deepEqual(lists.map((list) => list.id), Array.from({ length: 16 }, (_, i) => i + 1));
  assert.equal(new Set(lists.map((list) => list.title)).size, 16);
  assert.equal(new Set(lists.map((list) => list.icon)).size, 16);
  lists.forEach((list) => {
    assert.equal(typeof list.title, 'string');
    assert.ok(list.title.length >= 3 && list.title.length <= 24, `title length: ${list.title}`);
    assert.equal(typeof list.icon, 'string');
    assert.ok(list.icon.length > 0);
    assert.ok(['coral', 'yellow', 'teal', 'blue', 'pink', 'green'].includes(list.accent));
  });
});

test('each list has exactly 6 clear, age-7-friendly prompts', () => {
  const allPrompts = [];
  lists.forEach((list) => {
    assert.equal(list.prompts.length, 6, `${list.title} should have 6 prompts`);
    list.prompts.forEach((prompt) => {
      assert.equal(typeof prompt, 'string');
      const trimmed = prompt.trim();
      assert.equal(trimmed, prompt);
      assert.ok(trimmed.length >= 8 && trimmed.length <= 40, `prompt length (${trimmed.length}): ${prompt}`);
      assert.ok(trimmed.split(/\s+/).length <= 8, `prompt too wordy: ${prompt}`);
      assert.ok(!trimmed.includes('?') && !trimmed.includes('!'), `keep prompts calm and declarative: ${prompt}`);
      assert.ok(!/\b(algorithm|synchronize|phenomenon|miscellaneous|entrepreneur)\b/i.test(trimmed));
      allPrompts.push(trimmed.toLowerCase());
    });
  });
  assert.equal(allPrompts.length, 96);
  assert.equal(new Set(allPrompts).size, 96, 'prompts should be unique across all lists');
});

test('the letter die uses 17 friendly uppercase letters with no hard ones', () => {
  assert.deepEqual(letters, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'W']);
  assert.equal(new Set(letters).size, letters.length);
  ['I', 'J', 'K', 'Q', 'U', 'V', 'X', 'Y', 'Z'].forEach((hardLetter) => {
    assert.ok(!letters.includes(hardLetter), `${hardLetter} should not be on the kid-friendly die`);
  });
});

test('list data is frozen so game state cannot mutate it', () => {
  assert.equal(Object.isFrozen(lists), true);
  assert.equal(Object.isFrozen(lists[0]), true);
  assert.equal(Object.isFrozen(lists[0].prompts), true);
  assert.equal(Object.isFrozen(letters), true);
});
