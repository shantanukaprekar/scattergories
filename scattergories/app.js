/* Scattergories Kids' Edition — game flow, timer, answers and scorecard. */
(function () {
  'use strict';

  const lists = window.SCATTER_LISTS;
  const letters = window.SCATTER_LETTERS;
  const Engine = window.SGEngine;
  const Sound = window.SGSound;

  const ROUND_SECONDS = 180;
  const ACCENTS = ['coral', 'yellow', 'teal', 'blue', 'pink', 'green'];
  const LIST_IDS = lists.map((_, index) => index);
  const STORAGE_KEYS = {
    stats: 'scattergories-kids-stats-v1',
    sound: 'scattergories-kids-sound-v1',
  };
  const TIMER_NOTE = 'Three minutes on the clock. One star for every answer that starts with your letter.';
  const PAUSED_NOTE = 'Timer paused. Press Resume when you are ready to keep going.';

  const $ = (id) => document.getElementById(id);

  const dom = {
    die: $('die'),
    dieStage: $('dieStage'),
    dieFaces: Array.from(document.querySelectorAll('.die-face')),
    letterStatus: $('letterStatus'),
    rollBtn: $('rollBtn'),
    rollBtnLabel: $('rollBtnLabel'),
    listStage: $('listStage'),
    pickBtn: $('pickBtn'),
    pickBtnLabel: $('pickBtnLabel'),
    startBtn: $('startBtn'),
    jumpBtn: $('jumpBtn'),
    jumpBtnLabel: $('jumpBtnLabel'),
    actionKicker: $('actionKicker'),
    actionHint: $('actionHint'),
    gameBoard: $('gameBoard'),
    answerSheet: $('answerSheet'),
    sheetEyebrow: $('sheetEyebrow'),
    sheetIcon: $('sheetIcon'),
    sheetTitle: $('sheetTitle'),
    sheetMeta: $('sheetMeta'),
    timerCluster: $('timerCluster'),
    timerBox: $('timerBox'),
    timerText: $('timerText'),
    timerTrack: $('timerTrack'),
    timerFill: $('timerFill'),
    timerNote: $('timerNote'),
    pauseBtn: $('pauseBtn'),
    pauseBtnLabel: $('pauseBtnLabel'),
    pauseUse: document.querySelector('#pauseBtn use'),
    finishBtn: $('finishBtn'),
    reviewSummary: $('reviewSummary'),
    answerList: $('answerList'),
    sheetFoot: $('sheetFoot'),
    againBtn: $('againBtn'),
    statStars: $('statStars'),
    statRounds: $('statRounds'),
    statBest: $('statBest'),
    soundBtn: $('soundBtn'),
    howBtn: $('howBtn'),
    libraryBtn: $('libraryBtn'),
    howDialog: $('howDialog'),
    libraryDialog: $('libraryDialog'),
    libraryGrid: $('libraryGrid'),
    libraryProgress: $('libraryProgress'),
    confettiLayer: $('confettiLayer'),
    announcer: $('announcer'),
  };

  /* ---------- Storage ---------- */
  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* Private browsing or full storage: the game still works for this session. */
    }
  }

  function loadStats() {
    return Engine.sanitizeStats(readStorage(STORAGE_KEYS.stats, null));
  }

  function loadSoundPreference() {
    return readStorage(STORAGE_KEYS.sound, true) !== false;
  }

  /* ---------- State ---------- */
  let state = {
    phase: 'setup',
    letter: null,
    listIndex: null,
    letterBag: [],
    listBag: [],
    lastLetter: null,
    lastListIndex: null,
    isRolling: false,
    isPicking: false,
    answers: Array(6).fill(''),
    results: null,
    finishReason: null,
    stats: loadStats(),
    soundEnabled: loadSoundPreference(),
    timer: { total: ROUND_SECONDS, remaining: ROUND_SECONDS, running: false, deadline: null },
  };

  let timerInterval = null;
  let lastTickSecond = null;
  let announceTimeout = null;

  /* ---------- Small helpers ---------- */
  function getList(index) {
    return Number.isInteger(index) && index >= 0 && index < lists.length ? lists[index] : null;
  }

  function setAccent(element, accent) {
    ACCENTS.forEach((name) => element.classList.remove('accent-' + name));
    element.classList.add('accent-' + accent);
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function hasFinePointer() {
    return Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }

  function scrollToElement(element, block) {
    if (!element) return;
    element.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: block || 'start' });
  }

  function announce(message) {
    if (!dom.announcer) return;
    if (announceTimeout !== null) window.clearTimeout(announceTimeout);
    dom.announcer.textContent = '';
    announceTimeout = window.setTimeout(() => {
      dom.announcer.textContent = message;
      announceTimeout = null;
    }, 40);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
      const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return map[character];
    });
  }

  /* ---------- Rendering ---------- */
  function renderHeaderStats() {
    dom.statStars.textContent = String(state.stats.stars);
    dom.statRounds.textContent = String(state.stats.rounds);
    dom.statBest.textContent = state.stats.rounds > 0 ? state.stats.best + '/6' : '—';
  }

  function setDieFaces(value) {
    dom.dieFaces.forEach((face) => {
      face.textContent = value;
    });
  }

  function renderDieSettled() {
    dom.die.classList.remove('is-tumbling', 'is-settling');
    dom.dieStage.classList.remove('is-tumbling');
    setDieFaces(state.letter || '?');
    dom.letterStatus.textContent = state.letter
      ? 'Your letter is ' + state.letter + '.'
      : 'Press the button to roll your letter.';
  }

  function renderListStage() {
    dom.listStage.setAttribute('aria-busy', String(state.isPicking));

    if (state.isPicking) {
      dom.listStage.innerHTML =
        '<div class="deck-illustration is-shuffling" aria-hidden="true">' +
          '<div class="deck-card deck-card--back-three"></div>' +
          '<div class="deck-card deck-card--back-two"></div>' +
          '<div class="deck-card deck-card--top">' +
            '<span class="deck-q">?</span>' +
            '<span class="deck-caption">Shuffling 16 lists…</span>' +
          '</div>' +
        '</div>';
      return;
    }

    const list = getList(state.listIndex);
    if (!list) {
      dom.listStage.innerHTML =
        '<div class="deck-illustration" aria-hidden="true">' +
          '<div class="deck-card deck-card--back-three"></div>' +
          '<div class="deck-card deck-card--back-two"></div>' +
          '<div class="deck-card deck-card--top">' +
            '<span class="deck-q">?</span>' +
            '<span class="deck-caption">16 mystery lists</span>' +
          '</div>' +
        '</div>';
      return;
    }

    const number = String(list.id).padStart(2, '0');
    const prompts = list.prompts.map((prompt, index) =>
      '<li class="list-prompt">' +
        '<span class="prompt-num" aria-hidden="true">' + (index + 1) + '</span>' +
        '<span>' + escapeHtml(prompt) + '</span>' +
      '</li>'
    ).join('');

    dom.listStage.innerHTML =
      '<div class="list-reveal accent-' + escapeHtml(list.accent) + '">' +
        '<div class="list-header">' +
          '<span class="list-badge" aria-hidden="true">' + escapeHtml(list.icon) + '</span>' +
          '<div class="list-heading-copy">' +
            '<p class="list-id">List ' + number + ' of 16</p>' +
            '<h3 class="list-title">' + escapeHtml(list.title) + '</h3>' +
          '</div>' +
        '</div>' +
        '<ol class="list-prompts" aria-label="Six prompts for ' + escapeHtml(list.title) + '">' + prompts + '</ol>' +
      '</div>';
  }

  function syncSetupControls() {
    const isSetup = state.phase === 'setup';
    const busy = state.isRolling || state.isPicking;

    dom.rollBtn.disabled = !isSetup || busy;
    dom.pickBtn.disabled = !isSetup || busy;
    dom.rollBtn.classList.toggle('is-busy', state.isRolling);
    dom.pickBtn.classList.toggle('is-busy', state.isPicking);
    dom.rollBtn.setAttribute('aria-busy', String(state.isRolling));
    dom.pickBtn.setAttribute('aria-busy', String(state.isPicking));

    dom.rollBtnLabel.textContent = state.isRolling ? 'Rolling…' : state.letter ? 'Roll again' : 'Roll the dice';
    dom.pickBtnLabel.textContent = state.isPicking
      ? 'Shuffling…'
      : state.listIndex !== null
        ? 'Pick another list'
        : 'Pick a random list';

    const ready = isSetup && Boolean(state.letter) && state.listIndex !== null && !busy;
    dom.startBtn.disabled = !ready;
  }

  function renderBoardAction() {
    const isSetup = state.phase === 'setup';
    dom.startBtn.hidden = !isSetup;
    dom.jumpBtn.hidden = isSetup;

    if (isSetup) {
      let hint = 'Roll the dice and pick a list to unlock your round.';
      if (state.isRolling) {
        hint = 'Tumbling the letter dice…';
      } else if (state.isPicking) {
        hint = 'Shuffling the list deck…';
      } else if (state.letter && state.listIndex === null) {
        hint = 'Letter ' + state.letter + ' is ready. Now pick a mystery list.';
      } else if (!state.letter && state.listIndex !== null) {
        hint = '“' + lists[state.listIndex].title + '” is waiting. Roll the dice to add your letter.';
      } else if (state.letter && state.listIndex !== null) {
        hint = 'Letter ' + state.letter + ' + “' + lists[state.listIndex].title + '”. Press Start round when you’re ready!';
      }
      dom.actionKicker.textContent = 'Step 3';
      dom.actionHint.textContent = hint;
    } else if (state.phase === 'playing') {
      dom.actionKicker.textContent = state.timer.running ? 'Round in progress' : 'Round paused';
      dom.actionHint.textContent = 'Your answer sheet is waiting below. Keep going — you’ve got this!';
      dom.jumpBtnLabel.textContent = 'Go to answers';
    } else {
      dom.actionKicker.textContent = 'Round complete';
      dom.actionHint.textContent = state.results
        ? 'You scored ' + state.results.score + ' of ' + state.results.total + ' stars. See your scorecard below.'
        : 'See your scorecard below.';
      dom.jumpBtnLabel.textContent = 'See my scorecard';
    }

    syncSetupControls();
  }

  function renderTimer() {
    const timer = state.timer;
    const percent = Engine.timerPercent(timer.remaining, timer.total);
    const isLow = timer.remaining <= 30;
    const isCritical = timer.remaining <= 10 && timer.remaining > 0;

    dom.timerText.textContent = Engine.formatTime(timer.remaining);
    dom.timerFill.style.transform = 'scaleX(' + percent.toFixed(4) + ')';
    dom.timerBox.classList.toggle('is-low', isLow && !isCritical);
    dom.timerBox.classList.toggle('is-critical', isCritical);
    dom.timerFill.classList.toggle('is-low', isLow && !isCritical);
    dom.timerFill.classList.toggle('is-critical', isCritical);
    dom.timerBox.setAttribute('aria-label', 'Time remaining: ' + Engine.formatTime(timer.remaining));
  }

  function renderPauseState() {
    const paused = state.phase === 'playing' && !state.timer.running;
    dom.answerSheet.classList.toggle('is-paused', paused);
    dom.pauseBtnLabel.textContent = paused ? 'Resume' : 'Pause';
    dom.pauseUse.setAttribute('href', paused ? '#i-play' : '#i-pause');
    dom.timerNote.textContent = paused ? PAUSED_NOTE : TIMER_NOTE;
  }

  function createAnswerRow(prompt, index) {
    const item = document.createElement('li');
    item.className = 'answer-row';
    item.dataset.index = String(index);

    const promptWrap = document.createElement('div');
    promptWrap.className = 'prompt-wrap';
    const number = document.createElement('span');
    number.className = 'row-num';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1);
    const label = document.createElement('label');
    label.className = 'answer-prompt';
    label.id = 'prompt-' + index;
    label.htmlFor = 'answer-' + index;
    label.textContent = prompt;
    promptWrap.append(number, label);

    const fieldWrap = document.createElement('div');
    fieldWrap.className = 'answer-field-wrap';
    const field = document.createElement('div');
    field.className = 'answer-field';
    const prefix = document.createElement('span');
    prefix.className = 'answer-prefix';
    prefix.setAttribute('aria-hidden', 'true');
    prefix.textContent = state.letter;
    const input = document.createElement('input');
    input.className = 'answer-input';
    input.id = 'answer-' + index;
    input.name = 'answer-' + index;
    input.type = 'text';
    input.maxLength = 60;
    input.autocomplete = 'off';
    input.spellcheck = true;
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('enterkeyhint', index < 5 ? 'next' : 'done');
    input.placeholder = 'Type a ' + state.letter + ' word…';
    input.setAttribute('aria-describedby', 'answer-note-' + index);
    input.value = state.answers[index] || '';
    field.append(prefix, input);

    const note = document.createElement('p');
    note.className = 'answer-note';
    note.id = 'answer-note-' + index;
    note.textContent = 'Starts with ' + state.letter;
    fieldWrap.append(field, note);

    item.append(promptWrap, fieldWrap);
    updateAnswerRow(input, item);
    return item;
  }

  function updateAnswerRow(input, row) {
    const value = input.value;
    const hasText = value.trim().length > 0;
    const valid = hasText && Engine.isValidAnswer(value, state.letter);
    const note = row.querySelector('.answer-note');
    row.classList.toggle('is-matching', hasText && valid);
    row.classList.toggle('is-mismatch', hasText && !valid);
    if (note) {
      if (!hasText) note.textContent = 'Starts with ' + state.letter;
      else if (valid) note.textContent = 'Nice! That starts with ' + state.letter + '.';
      else note.textContent = 'Oops — try a word that starts with ' + state.letter + '.';
    }
  }

  function buildReviewSummary() {
    const result = state.results;
    const summary = dom.reviewSummary;
    summary.replaceChildren();
    if (!result) return;

    const scoreWrap = document.createElement('div');
    scoreWrap.className = 'review-score';
    const badge = document.createElement('span');
    badge.className = 'review-star-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = '<svg class="icon"><use href="#i-star"></use></svg>';
    const copy = document.createElement('div');
    copy.className = 'review-summary-copy';
    const kicker = document.createElement('p');
    kicker.className = 'review-kicker';
    kicker.textContent = state.finishReason === 'timeout' ? "Time's up!" : 'All done!';
    const line = document.createElement('p');
    line.className = 'review-score-line';
    line.textContent = result.score + ' of ' + result.total + ' stars';
    const message = document.createElement('p');
    message.className = 'review-message';
    message.textContent = Engine.getScoreMessage(result.score, result.total);
    copy.append(kicker, line, message);
    scoreWrap.append(badge, copy);

    const chip = document.createElement('span');
    chip.className = 'review-chip';
    chip.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-star"></use></svg>';
    const chipText = document.createElement('span');
    chipText.textContent = '+' + result.score + (result.score === 1 ? ' star' : ' stars');
    chip.appendChild(chipText);

    summary.append(scoreWrap, chip);
    summary.hidden = false;
  }

  function buildReviewRows() {
    const fragment = document.createDocumentFragment();
    state.results.items.forEach((item, index) => {
      const correct = item.status === 'correct';
      const wrong = item.status === 'wrong-letter';
      const row = document.createElement('li');
      row.className = 'answer-row review-row review-row--' + (correct ? 'correct' : wrong ? 'wrong' : 'blank');

      const mark = document.createElement('span');
      mark.className = 'review-mark';
      mark.setAttribute('aria-hidden', 'true');
      const markIcon = correct ? 'check' : wrong ? 'close' : 'minus';
      mark.innerHTML = '<svg class="icon"><use href="#i-' + markIcon + '"></use></svg>';

      const copy = document.createElement('div');
      copy.className = 'review-copy';
      const prompt = document.createElement('p');
      prompt.className = 'review-prompt';
      const number = document.createElement('span');
      number.className = 'review-num';
      number.setAttribute('aria-hidden', 'true');
      number.textContent = String(index + 1);
      prompt.append(number, document.createTextNode(item.prompt));

      const answer = document.createElement('p');
      answer.className = 'review-answer';
      answer.textContent = correct || wrong ? '“' + item.answer + '”' : 'No answer this time';

      const note = document.createElement('p');
      note.className = 'review-note';
      if (correct) {
        note.textContent = 'Nice! That starts with ' + state.letter + '. +1 star';
      } else if (wrong) {
        note.textContent = item.initial
          ? 'Oops — that starts with ' + item.initial + ', not ' + state.letter + '. No star this time.'
          : 'Oops — that does not start with a letter. No star this time.';
      } else {
        note.textContent = 'No star this time. Try a ' + state.letter + ' word on the next round.';
      }
      copy.append(prompt, answer, note);

      const points = document.createElement('span');
      points.className = 'review-points';
      points.textContent = correct ? '+1' : '0';
      row.append(mark, copy, points);
      fragment.appendChild(row);
    });
    dom.answerList.replaceChildren(fragment);
  }

  function renderAnswerSheet() {
    const list = getList(state.listIndex);
    if (state.phase === 'setup' || !list) {
      dom.answerSheet.hidden = true;
      dom.answerSheet.classList.remove('is-paused');
      dom.answerList.replaceChildren();
      return;
    }

    dom.answerSheet.hidden = false;
    setAccent(dom.answerSheet, list.accent);
    dom.sheetIcon.textContent = list.icon;
    dom.sheetTitle.textContent = list.title;
    dom.sheetMeta.textContent =
      'List ' + String(list.id).padStart(2, '0') + ' of 16 · Letter ' + state.letter + ' · 3 minutes';

    if (state.phase === 'playing') {
      dom.answerSheet.classList.remove('is-paused');
      dom.sheetEyebrow.textContent = 'Your answer sheet';
      dom.timerCluster.hidden = false;
      dom.timerTrack.hidden = false;
      dom.timerNote.hidden = false;
      dom.reviewSummary.hidden = true;
      dom.reviewSummary.replaceChildren();
      dom.sheetFoot.hidden = true;

      const fragment = document.createDocumentFragment();
      list.prompts.forEach((prompt, index) => {
        fragment.appendChild(createAnswerRow(prompt, index));
      });
      dom.answerList.replaceChildren(fragment);
      renderTimer();
      renderPauseState();
      return;
    }

    dom.answerSheet.classList.remove('is-paused');
    dom.sheetEyebrow.textContent = 'Round complete';
    dom.timerCluster.hidden = true;
    dom.timerTrack.hidden = true;
    dom.timerNote.hidden = true;
    dom.sheetFoot.hidden = false;
    buildReviewSummary();
    buildReviewRows();
  }

  function renderAll() {
    renderHeaderStats();
    if (!state.isRolling) renderDieSettled();
    renderListStage();
    renderBoardAction();
    renderAnswerSheet();
  }

  function renderLibrary() {
    const played = new Set(state.stats.playedLists);
    const fragment = document.createDocumentFragment();

    lists.forEach((list, index) => {
      const card = document.createElement('article');
      card.className = 'library-card accent-' + list.accent;

      const head = document.createElement('div');
      head.className = 'library-card-head';
      const icon = document.createElement('span');
      icon.className = 'library-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = list.icon;
      const heading = document.createElement('div');
      heading.className = 'library-heading';
      const idLine = document.createElement('p');
      idLine.className = 'library-id';
      idLine.textContent = 'List ' + String(list.id).padStart(2, '0');
      const title = document.createElement('h3');
      title.className = 'library-title';
      title.textContent = list.title;
      heading.append(idLine, title);
      head.append(icon, heading);

      if (played.has(index)) {
        const badge = document.createElement('span');
        badge.className = 'library-played';
        badge.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg>';
        const badgeText = document.createElement('span');
        badgeText.textContent = 'Played';
        badge.appendChild(badgeText);
        head.appendChild(badge);
      }

      const prompts = document.createElement('ol');
      prompts.className = 'library-prompts';
      list.prompts.forEach((prompt) => {
        const item = document.createElement('li');
        item.textContent = prompt;
        prompts.appendChild(item);
      });

      card.append(head, prompts);
      fragment.appendChild(card);
    });

    dom.libraryGrid.replaceChildren(fragment);
    const count = state.stats.playedLists.length;
    dom.libraryProgress.textContent = count > 0
      ? count + ' of 16 lists played so far. Lists are always drawn at random during play.'
      : 'Lists are always drawn at random during play.';
  }

  /* ---------- Rolling and drawing ---------- */
  function handleRoll() {
    if (state.phase !== 'setup' || state.isRolling || state.isPicking) return;

    const draw = Engine.drawFromBag(state.letterBag, letters, Math.random, state.lastLetter);
    const reduced = prefersReducedMotion();
    const duration = reduced ? 220 : 950;

    state = { ...state, letterBag: draw.remaining, letter: null, isRolling: true };
    dom.letterStatus.textContent = 'Rolling the letter dice…';
    dom.die.classList.remove('is-settling');
    dom.die.classList.toggle('is-tumbling', !reduced);
    dom.dieStage.classList.toggle('is-tumbling', !reduced);
    renderBoardAction();
    Sound.roll();

    const cycleId = window.setInterval(() => {
      if (reduced) return;
      dom.dieFaces.forEach((face) => {
        face.textContent = letters[Math.floor(Math.random() * letters.length)];
      });
    }, 75);

    window.setTimeout(() => {
      window.clearInterval(cycleId);
      dom.die.classList.remove('is-tumbling');
      dom.dieStage.classList.remove('is-tumbling');
      setDieFaces(draw.value);
      if (!reduced) {
        dom.die.classList.add('is-settling');
        window.setTimeout(() => dom.die.classList.remove('is-settling'), 380);
      }
      state = { ...state, letter: draw.value, lastLetter: draw.value, isRolling: false };
      dom.letterStatus.textContent = 'Your letter is ' + draw.value + '.';
      renderBoardAction();
      announce('You rolled the letter ' + draw.value + '.');
    }, duration);
  }

  function handlePick() {
    if (state.phase !== 'setup' || state.isPicking || state.isRolling) return;

    const draw = Engine.drawFromBag(state.listBag, LIST_IDS, Math.random, state.lastListIndex);
    const reduced = prefersReducedMotion();
    const duration = reduced ? 260 : 760;

    state = { ...state, listBag: draw.remaining, listIndex: null, isPicking: true };
    renderListStage();
    renderBoardAction();
    Sound.pick();

    window.setTimeout(() => {
      const list = lists[draw.value];
      state = { ...state, listIndex: draw.value, lastListIndex: draw.value, isPicking: false };
      renderListStage();
      renderBoardAction();
      announce('Your mystery list is ' + list.title + ', list ' + list.id + ' of 16.');
    }, duration);
  }

  /* ---------- Timer ---------- */
  function stopTimerLoop() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startTimerLoop() {
    stopTimerLoop();
    timerInterval = window.setInterval(tickTimer, 200);
  }

  function tickTimer() {
    if (state.phase !== 'playing' || !state.timer.running || state.timer.deadline === null) return;
    const remainingMs = Math.max(0, state.timer.deadline - Date.now());
    const remaining = Math.ceil(remainingMs / 1000);

    if (remaining !== state.timer.remaining) {
      state = { ...state, timer: { ...state.timer, remaining } };
      renderTimer();
      if (remaining <= 10 && remaining > 0 && remaining !== lastTickSecond) {
        lastTickSecond = remaining;
        Sound.tick();
      }
    }

    if (remainingMs <= 0) finishRound('timeout');
  }

  function togglePause() {
    if (state.phase !== 'playing') return;

    if (state.timer.running) {
      const remainingMs = Math.max(0, state.timer.deadline - Date.now());
      const remaining = Math.ceil(remainingMs / 1000);
      if (remaining <= 0) {
        finishRound('timeout');
        return;
      }
      stopTimerLoop();
      state = { ...state, timer: { ...state.timer, running: false, remaining, deadline: null } };
      announce('Timer paused.');
    } else {
      if (state.timer.remaining <= 0) {
        finishRound('timeout');
        return;
      }
      state = {
        ...state,
        timer: { ...state.timer, running: true, deadline: Date.now() + state.timer.remaining * 1000 },
      };
      lastTickSecond = null;
      startTimerLoop();
      announce('Timer resumed.');
    }

    renderTimer();
    renderPauseState();
    renderBoardAction();
  }

  /* ---------- Round flow ---------- */
  function startRound() {
    if (
      state.phase !== 'setup' ||
      !state.letter ||
      state.listIndex === null ||
      state.isRolling ||
      state.isPicking
    ) {
      return;
    }

    stopTimerLoop();
    dom.confettiLayer.replaceChildren();
    lastTickSecond = null;
    state = {
      ...state,
      phase: 'playing',
      answers: Array(6).fill(''),
      results: null,
      finishReason: null,
      timer: {
        total: ROUND_SECONDS,
        remaining: ROUND_SECONDS,
        running: true,
        deadline: Date.now() + ROUND_SECONDS * 1000,
      },
    };

    renderAll();
    startTimerLoop();
    Sound.start();
    announce(
      'Round started. Letter ' + state.letter + ', ' + lists[state.listIndex].title + '. You have three minutes.'
    );

    window.setTimeout(() => {
      scrollToElement(dom.answerSheet, 'start');
      if (hasFinePointer()) {
        const firstInput = dom.answerList.querySelector('.answer-input');
        if (firstInput) firstInput.focus({ preventScroll: true });
      }
    }, 80);
  }

  function finishRound(reason) {
    if (state.phase !== 'playing') return;
    const list = getList(state.listIndex);
    if (!list) return;

    stopTimerLoop();
    const evaluation = Engine.evaluateAnswers(list.prompts, state.answers, state.letter);
    const nextStats = Engine.updateStats(state.stats, { score: evaluation.score, listId: state.listIndex });
    writeStorage(STORAGE_KEYS.stats, nextStats);
    const finishReason = reason === 'timeout' ? 'timeout' : 'done';
    const remaining = finishReason === 'timeout' ? 0 : state.timer.remaining;

    state = {
      ...state,
      phase: 'review',
      results: evaluation,
      finishReason,
      stats: nextStats,
      timer: { ...state.timer, running: false, remaining, deadline: null },
    };

    renderAll();
    renderLibrary();
    Sound.finish(evaluation.score, evaluation.total);
    announce(
      (finishReason === 'timeout' ? "Time's up! " : 'Round complete. ') +
      'You earned ' + evaluation.score + ' of ' + evaluation.total + ' stars.'
    );

    if (evaluation.score >= Math.ceil((evaluation.total * 2) / 3)) launchConfetti();

    window.setTimeout(() => {
      dom.sheetTitle.setAttribute('tabindex', '-1');
      dom.sheetTitle.focus({ preventScroll: true });
      scrollToElement(dom.answerSheet, 'start');
    }, 60);
  }

  function playAgain() {
    if (state.phase !== 'review') return;

    stopTimerLoop();
    dom.confettiLayer.replaceChildren();
    lastTickSecond = null;
    state = {
      ...state,
      phase: 'setup',
      letter: null,
      listIndex: null,
      isRolling: false,
      isPicking: false,
      answers: Array(6).fill(''),
      results: null,
      finishReason: null,
      timer: { total: ROUND_SECONDS, remaining: ROUND_SECONDS, running: false, deadline: null },
    };

    renderAll();
    window.setTimeout(() => {
      scrollToElement(dom.gameBoard, 'start');
      dom.rollBtn.focus({ preventScroll: true });
    }, 60);
  }

  /* ---------- Answer inputs ---------- */
  function onAnswerInput(event) {
    const input = event.target.closest('.answer-input');
    if (!input || state.phase !== 'playing') return;
    const index = Number(input.id.replace('answer-', ''));
    if (!Number.isInteger(index) || index < 0 || index >= state.answers.length) return;

    const nextAnswers = state.answers.map((answer, answerIndex) => (answerIndex === index ? input.value : answer));
    state = { ...state, answers: nextAnswers };
    const row = input.closest('.answer-row');
    if (row) updateAnswerRow(input, row);
  }

  function onAnswerKeydown(event) {
    if (event.key !== 'Enter') return;
    const input = event.target.closest('.answer-input');
    if (!input || state.phase !== 'playing') return;
    event.preventDefault();
    const index = Number(input.id.replace('answer-', ''));
    if (index < state.answers.length - 1) {
      const next = document.getElementById('answer-' + (index + 1));
      if (next) next.focus();
    } else {
      dom.finishBtn.focus();
    }
  }

  /* ---------- Celebration ---------- */
  function launchConfetti() {
    if (prefersReducedMotion()) return;
    const colors = ['#ff7657', '#ffc93d', '#17a394', '#3d6fe8', '#f283a4', '#55a866'];
    const layer = dom.confettiLayer;
    layer.replaceChildren();
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < 38; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      const size = 8 + Math.random() * 8;
      piece.style.setProperty('--x', (Math.random() * 100).toFixed(2) + 'vw');
      piece.style.setProperty('--size', size.toFixed(1) + 'px');
      piece.style.setProperty('--color', colors[i % colors.length]);
      piece.style.setProperty('--drift', ((Math.random() - 0.5) * 180).toFixed(0) + 'px');
      piece.style.setProperty('--spin', ((Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540)).toFixed(0) + 'deg');
      piece.style.setProperty('--dur', (1400 + Math.random() * 700).toFixed(0) + 'ms');
      piece.style.setProperty('--delay', (Math.random() * 240).toFixed(0) + 'ms');
      piece.style.setProperty('--radius', i % 3 === 0 ? '50%' : '4px');
      fragment.appendChild(piece);
    }

    layer.appendChild(fragment);
    window.setTimeout(() => {
      layer.replaceChildren();
    }, 2600);
  }

  /* ---------- Sound ---------- */
  function syncSoundButton() {
    Sound.setEnabled(state.soundEnabled);
    dom.soundBtn.setAttribute('aria-pressed', String(state.soundEnabled));
    dom.soundBtn.setAttribute('aria-label', state.soundEnabled ? 'Turn sound off' : 'Turn sound on');
    dom.soundBtn.title = state.soundEnabled ? 'Turn sound off' : 'Turn sound on';
  }

  function toggleSound() {
    state = { ...state, soundEnabled: !state.soundEnabled };
    writeStorage(STORAGE_KEYS.sound, state.soundEnabled);
    Sound.unlock();
    syncSoundButton();
    if (state.soundEnabled) Sound.tap();
    announce(state.soundEnabled ? 'Sound on.' : 'Sound off.');
  }

  /* ---------- Dialogs ---------- */
  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    document.body.classList.add('modal-open');
  }

  function closeDialog(dialog) {
    if (dialog && dialog.open) dialog.close();
  }

  function syncModalState() {
    const anyOpen = Boolean(document.querySelector('dialog[open]'));
    document.body.classList.toggle('modal-open', anyOpen);
  }

  /* ---------- Events and boot ---------- */
  function bindEvents() {
    dom.rollBtn.addEventListener('click', handleRoll);
    dom.pickBtn.addEventListener('click', handlePick);
    dom.startBtn.addEventListener('click', startRound);
    dom.jumpBtn.addEventListener('click', () => {
      if (state.phase === 'playing') {
        const firstInput = dom.answerList.querySelector('.answer-input');
        if (firstInput) firstInput.focus({ preventScroll: true });
      }
      scrollToElement(dom.answerSheet, 'start');
    });
    dom.pauseBtn.addEventListener('click', togglePause);
    dom.finishBtn.addEventListener('click', () => finishRound('done'));
    dom.againBtn.addEventListener('click', playAgain);
    dom.answerList.addEventListener('input', onAnswerInput);
    dom.answerList.addEventListener('keydown', onAnswerKeydown);
    dom.soundBtn.addEventListener('click', toggleSound);

    dom.howBtn.addEventListener('click', () => openDialog(dom.howDialog));
    dom.libraryBtn.addEventListener('click', () => {
      renderLibrary();
      openDialog(dom.libraryDialog);
    });

    document.querySelectorAll('[data-close-dialog]').forEach((button) => {
      button.addEventListener('click', () => {
        closeDialog(button.closest('dialog'));
      });
    });

    [dom.howDialog, dom.libraryDialog].forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener('close', syncModalState);
    });

    window.addEventListener('pagehide', stopTimerLoop);
  }

  function init() {
    syncSoundButton();
    renderLibrary();
    bindEvents();
    renderAll();
  }

  init();
})();
