(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.SGEngine = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LIST_COUNT = 16;
  const MAX_ROUND_SCORE = 6;

  const SCORE_MESSAGES = Object.freeze({
    zero: 'No worries! Roll again and give it another go.',
    low: 'Good start! Every round makes you quicker.',
    good: "Nice work! You've got a sharp ear for letters.",
    great: 'Super thinking! You were almost unstoppable.',
    perfect: 'Perfect round! You got every single one!',
  });

  function randomFraction(rng) {
    const value = Number(rng());
    if (!Number.isFinite(value)) return 0;
    return Math.min(0.999999999, Math.max(0, value));
  }

  function shuffle(items, rng) {
    if (!Array.isArray(items)) throw new TypeError('shuffle expects an array');
    const pick = typeof rng === 'function' ? rng : Math.random;
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(randomFraction(pick) * (i + 1));
      const swap = copy[i];
      copy[i] = copy[j];
      copy[j] = swap;
    }
    return copy;
  }

  /**
   * Draw the next item from a "shuffle bag". The bag is immutable: the caller
   * receives a fresh remaining bag. Items are exhausted before refilling, and
   * `avoid` prevents an immediate repeat whenever the pool allows it.
   */
  function drawFromBag(bag, allItems, rng, avoid) {
    if (!Array.isArray(allItems) || allItems.length === 0) {
      throw new Error('drawFromBag needs at least one item in the pool');
    }
    const pick = typeof rng === 'function' ? rng : Math.random;
    const hasAvoid = avoid !== null && avoid !== undefined;
    let deck = Array.isArray(bag) && bag.length > 0 ? bag.slice() : shuffle(allItems, pick);

    if (hasAvoid && deck.length === 1 && deck[0] === avoid) {
      const alternatives = allItems.filter((item) => item !== avoid);
      deck = shuffle(alternatives, pick).concat(avoid);
    } else if (hasAvoid && deck.length > 1 && deck[0] === avoid) {
      const swapIndex = deck.findIndex((item, index) => index > 0 && item !== avoid);
      if (swapIndex > 0) {
        const first = deck[0];
        deck[0] = deck[swapIndex];
        deck[swapIndex] = first;
      }
    }

    return { value: deck.shift(), remaining: deck };
  }

  function normalizeText(value) {
    if (typeof value !== 'string') return '';
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/^[^a-z0-9]+/, '')
      .replace(/[^a-z0-9]+$/, '')
      .replace(/\s+/g, ' ');
  }

  function getInitial(value) {
    const match = normalizeText(value).match(/^[a-z]/);
    return match ? match[0].toUpperCase() : '';
  }

  function isValidAnswer(answer, letter) {
    if (typeof answer !== 'string' || typeof letter !== 'string' || !letter.trim()) return false;
    const target = letter.trim().charAt(0).toUpperCase();
    return getInitial(answer) === target;
  }

  function evaluateAnswers(prompts, answers, letter) {
    const promptList = Array.isArray(prompts) ? prompts : [];
    const answerList = Array.isArray(answers) ? answers : [];
    const items = promptList.map((prompt, index) => {
      const raw = answerList[index];
      const answer = typeof raw === 'string' ? raw.trim() : '';
      let status = 'blank';
      if (answer) status = isValidAnswer(answer, letter) ? 'correct' : 'wrong-letter';
      return {
        prompt,
        answer,
        initial: getInitial(answer),
        status,
        points: status === 'correct' ? 1 : 0,
      };
    });
    const score = items.reduce((total, item) => total + item.points, 0);
    return { items, score, total: items.length };
  }

  function getScoreMessage(score, total) {
    const safeTotal = Number.isFinite(total) && total > 0 ? total : 0;
    const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0;
    if (safeTotal === 0) return SCORE_MESSAGES.zero;
    if (safeScore >= safeTotal) return SCORE_MESSAGES.perfect;
    const ratio = safeScore / safeTotal;
    if (ratio >= 2 / 3) return SCORE_MESSAGES.great;
    if (ratio >= 0.5) return SCORE_MESSAGES.good;
    if (safeScore > 0) return SCORE_MESSAGES.low;
    return SCORE_MESSAGES.zero;
  }

  function formatTime(totalSeconds) {
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '00:00';
    const whole = Math.floor(totalSeconds);
    const minutes = Math.floor(whole / 60);
    const seconds = whole % 60;
    return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
  }

  function timerPercent(remaining, total) {
    if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(remaining)) return 0;
    return Math.min(1, Math.max(0, remaining / total));
  }

  function toCount(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
  }

  function toListId(value) {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 0 || number >= LIST_COUNT) return null;
    return number;
  }

  function sanitizeStats(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const played = [];
    if (Array.isArray(source.playedLists)) {
      source.playedLists.forEach((entry) => {
        const id = toListId(entry);
        if (id !== null && !played.includes(id)) played.push(id);
      });
    }
    return {
      stars: toCount(source.stars),
      rounds: toCount(source.rounds),
      best: Math.min(MAX_ROUND_SCORE, toCount(source.best)),
      playedLists: played,
    };
  }

  function updateStats(stats, round) {
    const current = sanitizeStats(stats);
    const info = round && typeof round === 'object' ? round : {};
    const rawScore = Number(info.score);
    const score = Number.isFinite(rawScore)
      ? Math.min(MAX_ROUND_SCORE, Math.max(0, Math.floor(rawScore)))
      : 0;
    const listId = toListId(info.listId);
    const playedLists = listId === null || current.playedLists.includes(listId)
      ? current.playedLists.slice()
      : current.playedLists.concat(listId);
    return {
      stars: current.stars + score,
      rounds: current.rounds + 1,
      best: Math.max(current.best, score),
      playedLists,
    };
  }

  function pickRandomDisplayLetter(letters, current, rng) {
    if (!Array.isArray(letters) || letters.length === 0) return '';
    const pick = typeof rng === 'function' ? rng : Math.random;
    const candidates = letters.filter((letter) => letter !== current);
    const pool = candidates.length > 0 ? candidates : letters;
    return pool[Math.floor(randomFraction(pick) * pool.length)];
  }

  return Object.freeze({
    LIST_COUNT,
    MAX_ROUND_SCORE,
    SCORE_MESSAGES,
    shuffle,
    drawFromBag,
    normalizeText,
    getInitial,
    isValidAnswer,
    evaluateAnswers,
    getScoreMessage,
    formatTime,
    timerPercent,
    sanitizeStats,
    updateStats,
    pickRandomDisplayLetter,
  });
});
