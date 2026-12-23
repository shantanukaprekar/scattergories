/* Scatter! — game logic (vanilla JS, no build step) */
(function () {
  "use strict";

  const DATA = window.SCATTER_DATA || { LETTERS: [], LISTS: [] };
  const LETTERS = DATA.LETTERS;
  const LISTS = DATA.LISTS;
  const TOTAL_LISTS = LISTS.length;
  const STORAGE_KEY = "scatter-kids-v1";
  const ALLOWED_LENGTHS = [120, 180, 300];
  const DEFAULT_STATS = {
    totalStars: 0,
    roundsPlayed: 0,
    bestRound: 0,
    usedLists: [],
    usedLetters: [],
    roundLength: 180
  };

  const $ = (id) => document.getElementById(id);

  const el = {
    header: $("siteHeader"),
    brandLink: $("brandLink"),
    hdrLists: $("hdrLists"),
    hdrListsBar: $("hdrListsBar"),
    hdrScore: $("hdrScore"),

    homeScreen: $("homeScreen"),
    gameScreen: $("gameScreen"),
    reviewScreen: $("reviewScreen"),

    startBtn: $("startBtn"),
    howBtn: $("howBtn"),
    howSection: $("howSection"),
    listsGrid: $("listsGrid"),

    roundLabel: $("roundLabel"),
    quitBtn: $("quitBtn"),
    mobileHud: $("mobileHud"),
    hudLetter: $("hudLetter"),
    hudTimer: $("hudTimer"),
    hudState: $("hudState"),
    hudPauseBtn: $("hudPauseBtn"),

    controlCard: $("controlCard"),
    controlTitle: $("controlTitle"),
    phasePill: $("phasePill"),
    dieBtn: $("dieBtn"),
    dieCube: $("dieCube"),
    dieLetters: Array.from(document.querySelectorAll(".die-letter")),
    controlHint: $("controlHint"),

    timerRing: $("timerRing"),
    timerText: $("timerText"),
    timerCaption: $("timerCaption"),
    timerStatus: $("timerStatus"),
    lengthPicker: $("lengthPicker"),
    lengthLocked: $("lengthLocked"),
    lengthChips: Array.from(document.querySelectorAll(".length-chip")),
    pauseBtn: $("pauseBtn"),

    rollBtn: $("rollBtn"),
    rollBtnLabel: $("rollBtnLabel"),
    checkBtn: $("checkBtn"),
    resumeBtn: $("resumeBtn"),

    listPanel: $("listPanel"),
    listNumber: $("listNumber"),
    listTitle: $("listTitle"),
    listBlurb: $("listBlurb"),
    filledCount: $("filledCount"),
    letterBanner: $("letterBanner"),
    letterBadge: $("letterBadge"),
    letterBannerText: $("letterBannerText"),
    checkLegend: $("checkLegend"),
    questionList: $("questionList"),

    reviewKicker: $("reviewKicker"),
    reviewTitle: $("reviewTitle"),
    reviewSub: $("reviewSub"),
    scoreCard: $("scoreCard"),
    reviewLetter: $("reviewLetter"),
    reviewListLabel: $("reviewListLabel"),
    reviewListName: $("reviewListName"),
    scoreRing: $("scoreRing"),
    scoreBig: $("scoreBig"),
    scoreMessage: $("scoreMessage"),
    reviewListProgress: $("reviewListProgress"),
    finishBtn: $("finishBtn"),
    keepPlayingBtn: $("keepPlayingBtn"),
    nextRoundBtn: $("nextRoundBtn"),
    reviewHomeBtn: $("reviewHomeBtn"),
    reviewCount: $("reviewCount"),
    reviewRows: $("reviewRows"),

    resetBtn: $("resetBtn"),

    listDialog: $("listDialog"),
    listDialogKicker: $("listDialogKicker"),
    listDialogTitle: $("listDialogTitle"),
    listDialogBlurb: $("listDialogBlurb"),
    listDialogClose: $("listDialogClose"),
    listDialogQuestions: $("listDialogQuestions"),
    listDialogPlay: $("listDialogPlay"),

    challengeDialog: $("challengeDialog"),
    challengeClose: $("challengeClose"),
    challengeCancel: $("challengeCancel"),
    challengeBadge: $("challengeBadge"),
    challengeTitle: $("challengeTitle"),
    challengePrompt: $("challengePrompt"),
    challengeAnswer: $("challengeAnswer"),
    challengeNote: $("challengeNote"),
    challengeLetterEls: Array.from(document.querySelectorAll(".challenge-letter")),
    challengeCount: $("challengeCount"),
    challengeReject: $("challengeReject"),

    confirmDialog: $("confirmDialog"),
    confirmIcon: $("confirmIcon"),
    confirmTitle: $("confirmTitle"),
    confirmText: $("confirmText"),
    confirmCancel: $("confirmCancel"),
    confirmOk: $("confirmOk"),

    toast: $("toast"),
    srAnnouncer: $("srAnnouncer"),
    confettiLayer: $("confettiLayer")
  };

  let stats = loadStats();
  let round = null;
  let currentScreen = "home";
  let confirmAction = null;
  let challengeIndex = null;
  let toastTimeout = null;
  let confettiToken = 0;

  /* ------------------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------------------ */

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    return `${pad2(Math.floor(safe / 60))}:${pad2(safe % 60)}`;
  }

  function randomInt(max) {
    if (max <= 1) return 0;
    const cryptoObj = window.crypto || window.msCrypto;
    if (cryptoObj && cryptoObj.getRandomValues) {
      const limit = Math.floor(0x100000000 / max) * max;
      const buffer = new Uint32Array(1);
      let value;
      do {
        cryptoObj.getRandomValues(buffer);
        value = buffer[0];
      } while (value >= limit);
      return value % max;
    }
    return Math.floor(Math.random() * max);
  }

  function pickRandom(items) {
    return items[randomInt(items.length)];
  }

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function isFinePointer() {
    return Boolean(window.matchMedia && window.matchMedia("(pointer: fine)").matches);
  }

  const LETTER_FOLDS = {
    "ß": "ss", "ø": "o", "æ": "ae", "œ": "oe", "ł": "l", "đ": "d", "ð": "d",
    "þ": "th", "ı": "i", "ħ": "h", "ŧ": "t", "ŋ": "n", "ĸ": "k"
  };

  /* Lowercase, spell out special letters, and strip accents so words from any
     Latin-script language can be checked against the rolled letter. */
  function foldLetters(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[ßøæœłđðþıħŧŋĸ]/g, (char) => LETTER_FOLDS[char] || char)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  /* Official rule: "A", "An", and "The" can never be the key letter. Leading
     punctuation and repeated articles are stripped before the first letter is read. */
  function normalizeAnswer(text) {
    let value = foldLetters(text)
      .replace(/[’‘`´]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, " ")
      .trim();
    value = value.replace(/^[\s"'.,!?¿¡:;()\[\]–—…-]+/, "");
    let previous;
    do {
      previous = value;
      value = value.replace(/^(a|an|the)\s+/, "");
      value = value.replace(/^[\s"'.,!?¿¡:;()\[\]–—…-]+/, "");
    } while (value !== previous);
    return value.replace(/[\s"'.,!?¿¡:;()\[\]–—…-]+$/, "").trim();
  }

  function letterOf(normalized) {
    return normalized ? normalized.charAt(0).toUpperCase() : "";
  }

  /* Same answer in two prompts? Compare without case, accents, punctuation,
     or a simple plural "s" so "Apple" and "apples" are caught as repeats. */
  function duplicateKey(text) {
    const normalized = normalizeAnswer(text).replace(/'/g, "").replace(/\s+/g, " ");
    if (
      normalized.length > 3 &&
      normalized.endsWith("s") &&
      !/(ss|us|is)$/.test(normalized)
    ) {
      return normalized.slice(0, -1);
    }
    return normalized;
  }

  /* Proper nouns may use a first or last name as the key letter ("Barack Obama"
     for A). We only surface multi-word answers whose last word matches; the
     group votes whether it really is a proper noun. */
  function isProperNounCandidate(text, letter) {
    if (!letter) return false;
    const tokens = normalizeAnswer(text).split(/[\s-]+/).filter(Boolean);
    if (tokens.length < 2) return false;
    return letterOf(tokens[tokens.length - 1]) === letter;
  }

  /* Answers written in another script (Greek, Cyrillic, Arabic, CJK,
     Devanagari, ...) can't be read against an A-Z die on screen. */
  const NON_LATIN_RE = (function () {
    try {
      return new RegExp(
        "[^\\p{Script=Latin}\\p{Mn}\\p{Mc}\\p{Nd}\\p{P}\\p{S}\\p{Zs}\\s]",
        "u"
      );
    } catch (err) {
      /* Older engines: treat everything outside Latin + punctuation/symbol
         ranges as another script. */
                  return /[^\u0000-\u024F\u0300-\u036F\u1E00-\u1EFF\u2000-\u206F\u2190-\u2BFF\u2C60-\u2C7F\uA720-\uA7FF\uFB00-\uFB4F\uFE00-\uFE0F]/;
    }
  })();

  function containsNonLatin(text) {
    const value = String(text || "");
    return value.length > 0 && NON_LATIN_RE.test(value);
  }

  /* Official rule: a word from another language counts when English has no
     word for it. If the screen can't check the key letter (another script, or
     no A-Z letters at all), the group reads it aloud and votes. */
  function needsGroupVote(text) {
    const value = String(text || "");
    if (!value.trim()) return false;
    if (containsNonLatin(value)) return true;
    return !/[a-z]/i.test(foldLetters(value));
  }

  function announce(message) {
    el.srAnnouncer.textContent = "";
    window.setTimeout(() => {
      el.srAnnouncer.textContent = message;
    }, 30);
  }

  function showToast(message, duration) {
    window.clearTimeout(toastTimeout);
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    toastTimeout = window.setTimeout(() => {
      el.toast.classList.remove("is-visible");
    }, duration || 2400);
  }

  function focusHeading(screenEl) {
    const heading = screenEl.querySelector("h1, h2");
    if (!heading) return;
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }

  function setScreen(name) {
    currentScreen = name;
    el.homeScreen.hidden = name !== "home";
    el.gameScreen.hidden = name !== "game";
    el.reviewScreen.hidden = name !== "review";
    document.body.dataset.screen = name;
    window.scrollTo(0, 0);
    if (name !== "game") el.mobileHud.hidden = true;
  }

  /* ------------------------------------------------------------------------
     Saved progress
     ------------------------------------------------------------------------ */

  function loadStats() {
    const fallback = {
      ...DEFAULT_STATS,
      usedLists: [],
      usedLetters: []
    };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;

      const validListIds = new Set(LISTS.map((list) => list.id));
      const usedLists = Array.isArray(parsed.usedLists)
        ? parsed.usedLists.filter(
            (id, index, array) =>
              validListIds.has(id) && array.indexOf(id) === index
          )
        : [];
      const usedLetters = Array.isArray(parsed.usedLetters)
        ? parsed.usedLetters.filter(
            (letter, index, array) =>
              LETTERS.includes(letter) && array.indexOf(letter) === index
          )
        : [];

      const roundLength = Number(parsed.roundLength);

      return {
        totalStars:
          Number.isFinite(parsed.totalStars) && parsed.totalStars >= 0
            ? Math.floor(parsed.totalStars)
            : 0,
        roundsPlayed:
          Number.isFinite(parsed.roundsPlayed) && parsed.roundsPlayed >= 0
            ? Math.floor(parsed.roundsPlayed)
            : 0,
        bestRound:
          Number.isFinite(parsed.bestRound) && parsed.bestRound >= 0
            ? Math.min(10, Math.floor(parsed.bestRound))
            : 0,
        usedLists,
        usedLetters,
        roundLength: ALLOWED_LENGTHS.includes(roundLength) ? roundLength : 180
      };
    } catch (error) {
      return fallback;
    }
  }

  function persistStats() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch (error) {
      /* Progress still works for this visit if storage is unavailable. */
    }
  }

  function renderHeader() {
    const played = stats.usedLists.length;
    el.hdrLists.textContent = `${played}/${TOTAL_LISTS}`;
    el.hdrListsBar.style.width = `${(played / TOTAL_LISTS) * 100}%`;
    el.hdrScore.textContent = String(stats.totalStars);
  }

  function renderListsGrid() {
    const playedSet = new Set(stats.usedLists);
    el.listsGrid.innerHTML = "";

    LISTS.forEach((list, index) => {
      const isPlayed = playedSet.has(list.id);
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = `list-tile${isPlayed ? " is-played" : ""}`;
      tile.dataset.tone = list.tone;
      tile.dataset.listIndex = String(index);
      tile.setAttribute(
        "aria-label",
        `Preview list ${index + 1}: ${list.title}. ${list.blurb}${
          isPlayed ? " Already played." : ""
        }`
      );
      tile.innerHTML = `
        <span class="tile-top">
          <span class="tile-num">List ${pad2(index + 1)}</span>
          ${isPlayed ? '<span class="tile-played">Played</span>' : ""}
        </span>
        <h3>${list.title}</h3>
        <p>${list.blurb}</p>
        <span class="tile-foot">
          <span>10 prompts<span class="tile-foot-more"> · Preview</span></span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12.5 5.5L19 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      `;
      el.listsGrid.append(tile);
    });
  }

  /* ------------------------------------------------------------------------
     Random list + letter selection (no repeats until the deck is empty)
     ------------------------------------------------------------------------ */

  function drawList() {
    const used = new Set(stats.usedLists);
    let available = LISTS.map((list, index) => ({ list, index })).filter(
      (entry) => !used.has(entry.list.id)
    );
    const newLap = available.length === 0;
    if (newLap) {
      available = LISTS.map((list, index) => ({ list, index }));
    }
    const pick = pickRandom(available);
    return { list: pick.list, index: pick.index, newLap };
  }

  function drawLetter() {
    const used = new Set(stats.usedLetters);
    let available = LETTERS.filter((letter) => !used.has(letter));
    const newLap = available.length === 0;
    if (newLap) available = LETTERS.slice();
    return { letter: pickRandom(available), newLap };
  }

  /* ------------------------------------------------------------------------
     Game board rendering
     ------------------------------------------------------------------------ */

  function startRound() {
    stopTicker();
    el.dieBtn.classList.remove("is-hopping");

    const listPick = drawList();
    const seconds = ALLOWED_LENGTHS.includes(stats.roundLength)
      ? stats.roundLength
      : 180;

    round = {
      token: {},
      list: listPick.list,
      listIndex: listPick.index,
      listNewLap: listPick.newLap,
      letter: null,
      letterNewLap: false,
      phase: "ready",
      totalSeconds: seconds,
      secondsLeft: seconds,
      endAt: 0,
      timerId: null,
      answers: Array(listPick.list.questions.length).fill(""),
      reviewRows: [],
      saved: false,
      timeUp: false,
      rollToken: null
    };

    renderGameBoard();
    setScreen("game");
    applyPhaseUI();
    updateTimerUI();

    setDieLetters(pickDecoys(null, 6));
    setCubeResting();

    window.requestAnimationFrame(() => {
      if (currentScreen === "game") el.dieBtn.focus({ preventScroll: true });
    });
  }

  function renderGameBoard() {
    const list = round.list;

    el.listPanel.dataset.tone = list.tone;
    el.roundLabel.textContent = `Round ${stats.roundsPlayed + 1} · Random pick`;
    el.listNumber.textContent = `List ${pad2(round.listIndex + 1)}`;
    el.listTitle.textContent = list.title;
    el.listBlurb.textContent = list.blurb;
    el.filledCount.textContent = "0";

    el.letterBanner.classList.remove("is-active");
    el.letterBadge.textContent = "?";
    el.letterBannerText.textContent =
      "Roll the dice to reveal your letter. Every answer must start with it!";
    el.controlTitle.textContent = "Roll the dice";
    el.rollBtnLabel.textContent = "Roll the dice";
    el.hudLetter.textContent = "?";

    el.questionList.innerHTML = "";
    round.answers = Array(list.questions.length).fill("");

    list.questions.forEach((question, index) => {
      const row = document.createElement("li");
      row.className = "q-row";
      row.dataset.index = String(index);

      const number = document.createElement("span");
      number.className = "q-num";
      number.setAttribute("aria-hidden", "true");
      number.textContent = pad2(index + 1);

      const field = document.createElement("div");
      field.className = "q-field";

      const label = document.createElement("label");
      label.htmlFor = `answer-${index}`;
      label.textContent = question;

      const wrap = document.createElement("div");
      wrap.className = "q-input-wrap";

      const input = document.createElement("input");
      input.className = "q-input";
      input.id = `answer-${index}`;
      input.type = "text";
      input.maxLength = 48;
      input.autocomplete = "off";
      input.autocapitalize = "sentences";
      input.spellcheck = false;
      input.enterKeyHint = "next";
      input.placeholder = "Roll the dice to unlock";
      input.disabled = true;

      const check = document.createElement("span");
      check.className = "q-check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";

      wrap.append(input, check);
      field.append(label, wrap);
      row.append(number, field);
      el.questionList.append(row);
    });
  }

  function pickDecoys(exclude, count) {
    const pool = LETTERS.filter((letter) => letter !== exclude);
    const picked = [];
    while (picked.length < count && pool.length > 0) {
      const index = randomInt(pool.length);
      picked.push(pool.splice(index, 1)[0]);
    }
    return picked;
  }

  function setDieLetters(letters) {
    el.dieLetters.forEach((node, index) => {
      node.textContent = letters[index] || "?";
    });
  }

  function setCubeResting() {
    el.dieCube.style.transition = "none";
    el.dieCube.style.transform = "rotateX(-10deg) rotateY(18deg)";
    void el.dieCube.offsetWidth;
    el.dieCube.style.transition = "";
  }

  function applyPhaseUI() {
    if (!round) return;
    const phase = round.phase;
    const letter = round.letter || "";

    const copy = {
      ready: {
        pill: "Ready",
        title: "Roll the dice",
        hint: "Tap the die or the button below to roll a random letter."
      },
      rolling: {
        pill: "Rolling",
        title: "Rolling...",
        hint: "Round and round it goes..."
      },
      playing: {
        pill: "Go!",
        title: `Go with ${letter}!`,
        hint: "Start every answer with your letter — skip A, An, and The!"
      },
      paused: {
        pill: "Paused",
        title: "Take a breather",
        hint: "Timer paused. Tap resume when you're ready."
      },
      review: {
        pill: "Review",
        title: `Letter ${letter}`,
        hint: "Referee time: count, skip, or challenge."
      }
    }[phase] || {
      pill: "Ready",
      title: "Roll the dice",
      hint: "Tap the die or the button below to roll a random letter."
    };

    el.controlCard.dataset.phase = phase;
    el.phasePill.textContent = copy.pill;
    el.controlTitle.textContent = copy.title;
    el.controlHint.textContent = copy.hint;

    el.dieBtn.disabled = phase !== "ready";
    el.rollBtn.hidden = !(phase === "ready" || phase === "rolling");
    el.rollBtn.disabled = phase !== "ready";
    el.rollBtnLabel.textContent = phase === "rolling" ? "Rolling..." : "Roll the dice";
    el.checkBtn.hidden = phase !== "playing";
    el.checkBtn.disabled = phase !== "playing";
    el.resumeBtn.hidden = phase !== "paused";
    el.pauseBtn.hidden = phase !== "playing";

    el.lengthPicker.hidden = phase !== "ready";
    el.lengthLocked.hidden = phase !== "rolling";
    if (phase === "rolling") {
      el.lengthLocked.textContent = `${Math.round(round.totalSeconds / 60)} minute round`;
    }

    el.timerCaption.textContent =
      phase === "ready" ? "Round length" : phase === "rolling" ? "Get ready" : "Time left";

    syncInputs(phase);

    const showLegend =
      currentScreen === "game" &&
      Boolean(letter) &&
      (phase === "playing" || phase === "paused");
    el.checkLegend.hidden = !showLegend;
    if (showLegend) {
      el.checkLegend.querySelectorAll(".legend-letter").forEach((node) => {
        node.textContent = letter;
      });
    }

    const showHud =
      currentScreen === "game" && (phase === "playing" || phase === "paused");
    el.mobileHud.hidden = !showHud;
    if (showHud) {
      el.hudLetter.textContent = letter;
      el.hudPauseBtn.classList.toggle("is-paused", phase === "paused");
      el.hudPauseBtn.setAttribute(
        "aria-label",
        phase === "paused" ? "Resume timer" : "Pause timer"
      );
      el.hudState.textContent = phase === "paused" ? "Paused" : "Time left";
    }

    updateLengthPickerUI();
  }

  function syncInputs(phase) {
    if (!round) return;
    const inputs = el.questionList.querySelectorAll(".q-input");
    const canType = phase === "playing" && Boolean(round.letter);

    inputs.forEach((input, index) => {
      const value = round.answers[index] || "";
      if (input.value !== value) input.value = value;
      input.disabled = !canType;
      if (phase === "ready") {
        input.placeholder = "Roll the dice to unlock";
      } else if (phase === "paused") {
        input.placeholder = "Paused — timer stopped";
      } else if (phase === "playing") {
        input.placeholder = `Start with ${round.letter}...`;
      } else {
        input.placeholder = "Answer locked in";
      }
    });

    refreshLiveRows();
  }

  function updateLengthPickerUI() {
    const selected = round ? round.totalSeconds : stats.roundLength;
    const locked = !round || round.phase !== "ready";
    el.lengthChips.forEach((chip) => {
      const active = Number(chip.dataset.seconds) === selected;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
      chip.disabled = locked;
    });
  }

  function updateFilledCount() {
    if (!round) return;
    const filled = round.answers.filter((answer) => String(answer || "").trim().length > 0).length;
    el.filledCount.textContent = String(filled);
  }

  function collectDuplicateCounts() {
    const counts = new Map();
    if (!round) return counts;
    round.answers.forEach((raw) => {
      const key = duplicateKey(raw);
      if (!key) return;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }

  function updateAnswerRowState(row, value, duplicateCounts) {
    if (!row || !round) return;
    const text = String(value || "").trim();
    const hasText = text.length > 0;
    const normalized = hasText ? normalizeAnswer(text) : "";
    const letterOk =
      hasText && Boolean(round.letter) && letterOf(normalized) === round.letter;
    const key = hasText ? duplicateKey(text) : "";
    const isDuplicate =
      letterOk && Boolean(key) && Boolean(duplicateCounts) && (duplicateCounts.get(key) || 0) > 1;
    /* A word the screen can't read (another script, no A-Z letters): it goes
       to the group vote instead of being marked wrong. */
    const worldVote = hasText && !letterOk && needsGroupVote(text);

    row.classList.toggle("has-text", hasText);
    row.classList.toggle("is-valid", letterOk);
    row.classList.toggle("is-world", worldVote);
    row.classList.toggle("is-invalid", hasText && !letterOk && !worldVote);
    row.classList.toggle("is-dup", isDuplicate);

    const check = row.querySelector(".q-check");
    if (check) {
      if (!hasText) {
        check.textContent = "";
      } else if (letterOk) {
        check.textContent = isDuplicate ? "=" : "✓";
      } else {
        check.textContent = worldVote ? "≈" : "!";
      }
    }
  }

  function refreshLiveRows() {
    if (!round) return;
    const counts = collectDuplicateCounts();
    el.questionList.querySelectorAll(".q-row").forEach((row) => {
      const input = row.querySelector(".q-input");
      const index = Number(row.dataset.index);
      const value = input ? input.value : round.answers[index];
      updateAnswerRowState(row, value, counts);
    });
  }

  /* ------------------------------------------------------------------------
     Rolling the dice
     ------------------------------------------------------------------------ */

  function rollDie() {
    if (!round || round.phase !== "ready") return;

    const activeRound = round;
    const token = {};
    activeRound.rollToken = token;

    const letterPick = drawLetter();
    activeRound.letter = letterPick.letter;
    activeRound.letterNewLap = letterPick.newLap;
    activeRound.phase = "rolling";

    applyPhaseUI();
    el.letterBanner.classList.remove("is-active");
    el.letterBadge.textContent = "?";
    el.letterBannerText.textContent = "Rolling for your letter...";

    const decoys = pickDecoys(letterPick.letter, 5);
    setDieLetters([letterPick.letter, ...decoys]);

    const cube = el.dieCube;
    cube.style.transition = "none";
    cube.style.transform = "rotateX(180deg) rotateY(180deg)";
    void cube.offsetWidth;
    cube.style.transition = "";

    const finalX = 720 * (1 + randomInt(2)) - 10;
    const finalY = 720 * (1 + randomInt(2)) + 18;

    window.requestAnimationFrame(() => {
      if (round !== activeRound || activeRound.rollToken !== token) return;
      cube.style.transform = `rotateX(${finalX}deg) rotateY(${finalY}deg)`;
      el.dieBtn.classList.remove("is-hopping");
      void el.dieBtn.offsetWidth;
      el.dieBtn.classList.add("is-hopping");
    });

    const duration = prefersReducedMotion() ? 140 : 1250;
    window.setTimeout(() => {
      if (
        round !== activeRound ||
        activeRound.rollToken !== token ||
        activeRound.phase !== "rolling"
      ) {
        return;
      }
      el.dieBtn.classList.remove("is-hopping");
      landRoll(activeRound);
    }, duration);

    announce("Rolling the dice...");
  }

  function landRoll(activeRound) {
    activeRound.phase = "playing";
    activeRound.secondsLeft = activeRound.totalSeconds;
    activeRound.endAt = Date.now() + activeRound.secondsLeft * 1000;

    const letter = activeRound.letter;
    const minutes = activeRound.totalSeconds / 60;

    el.letterBanner.classList.add("is-active");
    el.letterBadge.textContent = letter;
    el.letterBannerText.textContent = `Every answer starts with “${letter}” — skip A, An, and The. You have ${minutes} minutes, go!`;

    applyPhaseUI();
    updateTimerUI();
    startTicker();

    const firstInput = el.questionList.querySelector(".q-input");
    if (isFinePointer() && firstInput) {
      firstInput.focus({ preventScroll: true });
    } else {
      el.checkBtn.focus({ preventScroll: true });
    }

    announce(`The letter is ${letter}. ${minutes} minutes on the clock. Go!`);
  }

  /* ------------------------------------------------------------------------
     Timer
     ------------------------------------------------------------------------ */

  function startTicker() {
    stopTicker();
    if (!round) return;
    round.timerId = window.setInterval(tick, 200);
    tick();
  }

  function stopTicker() {
    if (round && round.timerId) {
      window.clearInterval(round.timerId);
      round.timerId = null;
    }
  }

  function tick() {
    if (!round || round.phase !== "playing") return;
    const remainingMs = Math.max(0, round.endAt - Date.now());
    const displaySeconds = Math.ceil(remainingMs / 1000);

    if (displaySeconds !== round.secondsLeft) {
      round.secondsLeft = displaySeconds;
      updateTimerUI();
    }

    if (remainingMs <= 0) {
      round.secondsLeft = 0;
      handleTimeUp();
    }
  }

  function updateTimerUI() {
    if (!round) return;
    const total = Math.max(1, round.totalSeconds);
    const left = Math.max(0, Math.min(total, round.secondsLeft));
    const fraction = left / total;

    el.timerText.textContent = formatTime(left);
    el.timerRing.style.setProperty("--progress", fraction.toFixed(4));
    el.timerRing.classList.toggle(
      "is-low",
      (round.phase === "playing" || round.phase === "paused") && left <= 30 && left > 0
    );
    el.timerRing.setAttribute("aria-label", `${formatTime(left)} remaining`);

    let status;
    if (round.phase === "ready") status = "Pick your pace";
    else if (round.phase === "rolling") status = "Here it comes...";
    else if (round.phase === "paused") status = "Timer paused";
    else if (round.phase === "playing") status = left <= 30 ? "Hurry, hurry!" : "Clock's ticking!";
    else status = "All done!";
    el.timerStatus.textContent = status;

    el.hudTimer.textContent = formatTime(left);
    if (round.phase === "playing") {
      el.hudState.textContent = left <= 30 ? "Hurry, hurry!" : "Time left";
    } else if (round.phase === "paused") {
      el.hudState.textContent = "Paused";
    }
  }

  function handleTimeUp() {
    if (!round || round.phase !== "playing") return;
    stopTicker();
    round.secondsLeft = 0;
    round.timeUp = true;
    openReview(true);
  }

  function pauseRound() {
    if (!round || round.phase !== "playing") return;
    const remainingMs = Math.max(0, round.endAt - Date.now());
    stopTicker();
    if (remainingMs <= 0) {
      round.secondsLeft = 0;
      round.phase = "playing";
      handleTimeUp();
      return;
    }
    round.secondsLeft = Math.ceil(remainingMs / 1000);
    round.phase = "paused";
    applyPhaseUI();
    updateTimerUI();
    showToast("Paused — take your time.");
    announce("Round paused.");
  }

  function resumeRound() {
    if (!round || round.phase !== "paused") return;
    round.phase = "playing";
    round.endAt = Date.now() + Math.max(0, round.secondsLeft) * 1000;
    applyPhaseUI();
    updateTimerUI();
    startTicker();
    focusFirstEmptyInput();
    announce("Timer resumed.");
  }

  function focusFirstEmptyInput() {
    if (!round) return;
    const inputs = Array.from(el.questionList.querySelectorAll(".q-input"));
    const emptyInput = inputs.find((input) => !input.value.trim());
    if (isFinePointer() && emptyInput) {
      emptyInput.focus({ preventScroll: true });
    } else {
      el.checkBtn.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------------
     Answer checking / review
     ------------------------------------------------------------------------ */

  function openReview(isTimeUp) {
    if (!round) return;
    stopTicker();

    if (round.phase === "playing" && !isTimeUp) {
      const remainingMs = Math.max(0, round.endAt - Date.now());
      round.secondsLeft = Math.ceil(remainingMs / 1000);
      if (remainingMs <= 0) isTimeUp = true;
    }
    if (isTimeUp) round.secondsLeft = 0;

    round.timeUp = Boolean(isTimeUp);
    round.phase = "review";
    round.saved = false;

    /* Re-entering review (after "Keep playing") should not throw away the
       referee's decisions: carry Count/Skip and group votes over for answers
       that are unchanged. */
    const previous = round.reviewRows || [];
    round.reviewRows = buildReviewRows();
    if (previous.length === round.reviewRows.length) {
      round.reviewRows.forEach((row, index) => {
        const old = previous[index];
        if (old && old.answer === row.answer && old.eligible === row.eligible) {
          row.included = old.included;
          row.vote = old.vote;
        }
      });
    }

    applyPhaseUI();
    renderReview();
    setScreen("review");

    window.requestAnimationFrame(() => focusHeading(el.reviewScreen));

    if (isTimeUp) showToast("Time's up! Let's check your answers.");
    announce(
      isTimeUp
        ? "Time's up. Check your answers, then finish the round to save your stars."
        : "Answers locked. Change any Count or Skip, challenge an answer if you want a group vote, then finish the round."
    );
  }

  /* ------------------------------------------------------------------------
     Official-rules referee: key letter, repeats, proper nouns, challenges
     ------------------------------------------------------------------------ */

  function buildReviewRows() {
    const letter = round.letter || "";
    const rows = round.answers.map((raw, index) => {
      const answer = String(raw || "").trim();
      const hasAnswer = answer.length > 0;
      const normalized = hasAnswer ? normalizeAnswer(answer) : "";
      const firstLetter = letterOf(normalized);
      const letterOk = Boolean(letter) && firstLetter === letter;
      const nameCandidate =
        hasAnswer && !letterOk && isProperNounCandidate(answer, letter);
      const otherScript = hasAnswer && containsNonLatin(answer);
      const worldVote = hasAnswer && !letterOk && needsGroupVote(answer);

      return {
        index,
        question: round.list.questions[index],
        answer,
        hasAnswer,
        firstLetter,
        normalized,
        dupKey: hasAnswer ? duplicateKey(answer) : "",
        letterOk,
        nameCandidate,
        otherScript,
        worldVote,
        eligible: letterOk || nameCandidate || worldVote,
        duplicateOf: null,
        included: false,
        vote: null
      };
    });

    const firstByKey = new Map();
    const counted = new Set();

    rows.forEach((row) => {
      if (!row.hasAnswer || !row.dupKey) return;
      if (firstByKey.has(row.dupKey)) {
        row.duplicateOf = firstByKey.get(row.dupKey);
      } else {
        firstByKey.set(row.dupKey, row.index);
      }
      // The same answer only scores once: the first correct-letter use counts.
      if (row.letterOk && !counted.has(row.dupKey)) {
        row.included = true;
        counted.add(row.dupKey);
      }
    });

    return rows;
  }

  function setRowIncluded(index, value, keepVote) {
    if (!round) return;
    const rows = round.reviewRows;
    const row = rows[index];
    if (!row || !row.eligible) return;

    row.included = Boolean(value);
    if (!keepVote) row.vote = null;

    if (row.included && row.dupKey) {
      rows.forEach((other, otherIndex) => {
        if (otherIndex !== index && other.dupKey === row.dupKey && other.included) {
          other.included = false;
          other.vote = null;
        }
      });
    }
  }

  function getReviewNote(row) {
    if (!row.hasAnswer) return null;

    if (row.vote === "accepted" && row.included) {
      return { text: "Counted by group vote.", tone: "ok" };
    }
    if (row.vote === "rejected") {
      return { text: "Skipped by group vote.", tone: "off" };
    }
    if (!row.eligible) {
      if (!row.normalized) {
        return { text: `Type a word that starts with ${round.letter}.`, tone: "off" };
      }
      return {
        text: `Starts with “${row.firstLetter}”, not ${round.letter}.`,
        tone: "off"
      };
    }
    if (row.duplicateOf !== null) {
      return {
        text: `Same answer as #${pad2(row.duplicateOf + 1)} — only one can score.`,
        tone: "warn"
      };
    }
    if (row.worldVote) {
      return row.otherScript
        ? {
            text: `Another script, so the screen can't check the first letter — read it aloud and decide whether it starts with ${round.letter} and fits.`,
            tone: "warn"
          }
        : {
            text: `No A–Z letters to check — read it aloud and decide whether it starts with ${round.letter} and fits.`,
            tone: "warn"
          };
    }
    if (row.nameCandidate) {
      return {
        text: `Last word starts with ${round.letter}. Proper noun? Challenge it and let the group vote.`,
        tone: "warn"
      };
    }
    return null;
  }

  function renderReview() {
    const list = round.list;

    el.scoreCard.dataset.tone = list.tone;
    el.reviewLetter.textContent = round.letter;
    el.reviewListLabel.textContent = `List ${pad2(round.listIndex + 1)}`;
    el.reviewListName.textContent = list.title;

    el.reviewKicker.textContent = round.timeUp ? "Time's up" : "Round complete";
    el.reviewTitle.textContent = round.timeUp
      ? "Time's up! How did you do?"
      : "Nice thinking! How did you do?";
    el.reviewSub.textContent =
      "Answers that start with your letter count automatically — a word from another language counts too when English has no word for it. Tap Count or Skip to change one, or Challenge an answer to put it to a group vote.";

    el.finishBtn.hidden = false;
    el.keepPlayingBtn.hidden = !(!round.timeUp && round.secondsLeft > 0);
    el.nextRoundBtn.hidden = true;
    el.reviewHomeBtn.hidden = true;

    el.reviewRows.innerHTML = "";

    round.reviewRows.forEach((row, index) => {
      const item = document.createElement("li");
      item.className = "review-row";
      item.dataset.index = String(index);

      const number = document.createElement("span");
      number.className = "review-num";
      number.setAttribute("aria-hidden", "true");
      number.textContent = pad2(index + 1);

      const text = document.createElement("div");
      text.className = "review-text";

      const question = document.createElement("span");
      question.className = "review-q";
      question.textContent = row.question;

      const answer = document.createElement("strong");
      answer.className = "review-a";
      answer.textContent = row.hasAnswer ? row.answer : "—";

      const note = document.createElement("span");
      note.className = "review-note";
      note.hidden = true;

      text.append(question, answer, note);

      const actions = document.createElement("div");
      actions.className = "review-actions";

      if (row.hasAnswer && row.eligible) {
        const voteRow = row.nameCandidate || row.worldVote;
        const challenge = document.createElement("button");
        challenge.type = "button";
        challenge.className = `challenge-btn${voteRow ? " is-vote" : ""}`;
        challenge.setAttribute(
          "aria-label",
          voteRow
            ? `Put ${row.answer} to a group vote`
            : `Challenge ${row.answer} — open a group vote`
        );
        challenge.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4m0 1h10.5l-2.2 4 2.2 4H6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const challengeLabel = document.createElement("span");
        challengeLabel.textContent = voteRow ? "Vote" : "Challenge";
        challenge.append(challengeLabel);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "toggle-btn";
        button.setAttribute("aria-pressed", String(row.included));
        button.setAttribute("aria-label", `Count or skip ${row.answer}`);

        const icon = document.createElement("span");
        icon.className = "toggle-icon";
        icon.setAttribute("aria-hidden", "true");

        const label = document.createElement("span");
        label.className = "toggle-label";

        button.append(icon, label);
        actions.append(challenge, button);
      } else if (row.hasAnswer) {
        const lock = document.createElement("span");
        lock.className = "lock-chip";
        lock.textContent = "Wrong letter";
        actions.append(lock);
      } else {
        const blank = document.createElement("span");
        blank.className = "blank-chip";
        blank.textContent = "No answer";
        actions.append(blank);
      }

      item.append(number, text, actions);
      el.reviewRows.append(item);
      updateReviewRowUI(index);
    });

    updateScoreUI();
  }

  function updateReviewRowUI(index) {
    if (!round) return;
    const row = round.reviewRows[index];
    const item = el.reviewRows.querySelector(`.review-row[data-index="${index}"]`);
    if (!row || !item) return;

    const pending =
      row.hasAnswer && row.eligible && (row.nameCandidate || row.worldVote) && !row.vote;
    item.classList.toggle("is-on", row.hasAnswer && row.included);
    item.classList.toggle("is-off", row.hasAnswer && !row.included && !pending);
    item.classList.toggle("is-pending", pending);
    item.classList.toggle("is-blank", !row.hasAnswer);

    const note = getReviewNote(row);
    const noteEl = item.querySelector(".review-note");
    if (noteEl) {
      noteEl.hidden = !note;
      noteEl.textContent = note ? note.text : "";
      noteEl.classList.toggle("is-ok", Boolean(note && note.tone === "ok"));
      noteEl.classList.toggle("is-warn", Boolean(note && note.tone === "warn"));
      noteEl.classList.toggle("is-off", Boolean(note && note.tone === "off"));
    }

    const button = item.querySelector(".toggle-btn");
    if (button) {
      button.classList.toggle("is-on", row.included);
      button.classList.toggle("is-off", !row.included);
      button.setAttribute("aria-pressed", String(row.included));
      button.disabled = Boolean(round.saved);
      button.querySelector(".toggle-icon").textContent = row.included ? "✓" : "✕";
      button.querySelector(".toggle-label").textContent = row.included ? "Count" : "Skip";
    }

    const challenge = item.querySelector(".challenge-btn");
    if (challenge) challenge.disabled = Boolean(round.saved);
  }

  function refreshReviewRows() {
    if (!round) return;
    round.reviewRows.forEach((_, index) => updateReviewRowUI(index));
  }

  /* ------------------------------------------------------------------------
     Challenge a single answer and put it to a group vote
     ------------------------------------------------------------------------ */

  function openChallenge(index) {
    if (!round || round.saved || round.phase !== "review") return;
    const row = round.reviewRows[index];
    if (!row || !row.hasAnswer || !row.eligible) return;

    challengeIndex = index;
    const letter = round.letter;
    el.challengeDialog.dataset.tone = round.list.tone;
    el.challengeBadge.textContent = letter;
    el.challengeTitle.textContent = row.nameCandidate
      ? "Is it a proper noun?"
      : row.worldVote
        ? "Does the group count it?"
        : "Does this answer count?";
    el.challengePrompt.textContent = `${pad2(index + 1)} · ${row.question}`;
    el.challengeAnswer.textContent = row.answer;
    el.challengeLetterEls.forEach((node) => {
      node.textContent = letter;
    });

    const hints = [];
    if (row.nameCandidate) {
      hints.push(
        `It starts with “${row.firstLetter}”, but its last word starts with ${letter}. If it's a proper noun, the last-name rule lets it count.`
      );
    }
    if (row.worldVote) {
      hints.push(
        row.otherScript
          ? `It's written in another script, so the screen can't check the first letter — read it aloud and decide whether it starts with ${letter} and fits the prompt.`
          : `There are no A–Z letters to check — read it aloud and decide whether it starts with ${letter} and fits the prompt.`
      );
    }
    if (row.duplicateOf !== null) {
      hints.push(
        `It's the same as answer #${pad2(row.duplicateOf + 1)} — only one of them can score.`
      );
    }
    if (row.vote) {
      hints.push("This answer was already voted on. Vote again to change the result.");
    }
    el.challengeNote.textContent = hints.join(" ");
    el.challengeNote.hidden = hints.length === 0;

    openDialog(el.challengeDialog);
    el.challengeCount.focus({ preventScroll: true });
  }

  function resolveChallenge(result) {
    if (!round || challengeIndex === null) return;
    const row = round.reviewRows[challengeIndex];
    const index = challengeIndex;
    if (!row) return;

    row.vote = result;
    setRowIncluded(index, result === "accepted", true);
    closeDialog(el.challengeDialog);
    refreshReviewRows();
    updateScoreUI();

    const accepted = result === "accepted";
    showToast(
      accepted
        ? "Counted! The group vote says it's good."
        : "Skipped! The group vote says no."
    );
    announce(
      `${accepted ? "Counted" : "Skipped"} by group vote. Score ${getScore()} out of 10.`
    );
  }

  function getScore() {
    if (!round) return 0;
    return round.reviewRows.reduce(
      (total, row) => total + (row.hasAnswer && row.included ? 1 : 0),
      0
    );
  }

  function scoreMessage(score) {
    if (score === 10) return "Perfect round! You are a word wizard.";
    if (score >= 7) return "Awesome thinking! That letter didn't stand a chance.";
    if (score >= 4) return "Nice work! You've got a sharp brain.";
    if (score >= 1) return "Great start! Every round makes you quicker.";
    return "No worries — the next letter will be friendlier!";
  }

  function savedHeadline(score) {
    if (score === 10) return "Perfect round!";
    if (score >= 7) return "Brilliant round!";
    if (score >= 4) return "Nice round!";
    if (score >= 1) return "Round saved!";
    return "Round complete!";
  }

  function updateScoreUI() {
    if (!round) return;
    const score = getScore();

    el.scoreBig.textContent = String(score);
    el.scoreRing.style.setProperty("--pct", String(score * 10));
    el.scoreMessage.textContent = scoreMessage(score);
    el.reviewCount.textContent = `${score} counted`;
    el.reviewCount.classList.toggle("is-hot", score > 0);

    if (round.saved) {
      if (stats.usedLists.length >= TOTAL_LISTS) {
        el.reviewListProgress.textContent = "All 16 lists explored! Fresh deck next round.";
      } else {
        el.reviewListProgress.textContent = `${stats.usedLists.length} of ${TOTAL_LISTS} lists explored`;
      }
    } else {
      el.reviewListProgress.textContent = `Round ${stats.roundsPlayed + 1} · Not saved yet`;
    }
  }

  /* ------------------------------------------------------------------------
     Finishing, keeping playing, confetti
     ------------------------------------------------------------------------ */

  function finishRound() {
    if (!round || round.phase !== "review" || round.saved) return;
    const score = getScore();
    round.saved = true;

    if (round.listNewLap) {
      stats.usedLists = [round.list.id];
    } else if (!stats.usedLists.includes(round.list.id)) {
      stats.usedLists.push(round.list.id);
    }

    if (round.letterNewLap) {
      stats.usedLetters = [round.letter];
    } else if (!stats.usedLetters.includes(round.letter)) {
      stats.usedLetters.push(round.letter);
    }

    stats.roundsPlayed += 1;
    stats.totalStars += score;
    stats.bestRound = Math.max(stats.bestRound, score);
    persistStats();

    el.finishBtn.hidden = true;
    el.keepPlayingBtn.hidden = true;
    el.nextRoundBtn.hidden = false;
    el.reviewHomeBtn.hidden = false;

    el.reviewKicker.textContent = "Score saved";
    el.reviewTitle.textContent = savedHeadline(score);
    el.reviewSub.textContent =
      score > 0
        ? `You earned ${score} star${score === 1 ? "" : "s"}. Ready for a fresh list and a new letter?`
        : "No stars this time — the next round is a fresh start. Ready to play again?";

    updateScoreUI();
    refreshReviewRows();

    renderHeader();
    renderListsGrid();

    const allDone = stats.usedLists.length >= TOTAL_LISTS;

    if (score >= 1) {
      launchConfetti(score >= 7 ? 96 : score >= 4 ? 68 : 44);
    }

    showToast(
      allDone
        ? `All 16 lists played! +${score} star${score === 1 ? "" : "s"} saved`
        : score > 0
          ? `Score saved! +${score} star${score === 1 ? "" : "s"}`
          : "Score saved!"
    );

    announce(
      `${savedHeadline(score)} ${score} out of 10.${
        allDone ? " You have explored all 16 lists. Next round starts a fresh deck." : ""
      }`
    );

    el.nextRoundBtn.focus({ preventScroll: true });
  }

  function launchConfetti(pieces) {
    if (prefersReducedMotion()) return;

    const token = ++confettiToken;
    const layer = el.confettiLayer;
    layer.innerHTML = "";

    const colors = [
      "#4353ff",
      "#ffd44a",
      "#ff7a45",
      "#79e0b5",
      "#ffb4cb",
      "#b6a3ff",
      "#7fd3f2"
    ];
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < pieces; i++) {
      const bit = document.createElement("i");
      bit.className = "confetti-bit";
      const width = 7 + randomInt(8);
      bit.style.left = `${randomInt(100)}%`;
      bit.style.width = `${width}px`;
      bit.style.height = `${width + 4 + randomInt(8)}px`;
      bit.style.background = colors[randomInt(colors.length)];
      bit.style.borderRadius = randomInt(3) === 0 ? "50%" : "3px";
      bit.style.setProperty("--drift", `${randomInt(260) - 130}px`);
      bit.style.setProperty("--spin", `${360 + randomInt(1080)}deg`);
      bit.style.setProperty("--dur", `${(1900 + randomInt(1200)) / 1000}s`);
      bit.style.animationDelay = `${randomInt(35) / 100}s`;
      fragment.append(bit);
    }

    layer.append(fragment);

    window.setTimeout(() => {
      if (confettiToken === token) layer.innerHTML = "";
    }, 3800);
  }

  function keepPlaying() {
    if (
      !round ||
      round.phase !== "review" ||
      round.saved ||
      round.timeUp ||
      round.secondsLeft <= 0
    ) {
      return;
    }

    round.phase = "playing";
    round.endAt = Date.now() + round.secondsLeft * 1000;
    setScreen("game");
    applyPhaseUI();
    updateTimerUI();
    startTicker();
    focusFirstEmptyInput();
    announce("Back to the round. Timer resumed.");
  }

  /* ------------------------------------------------------------------------
     Leaving, resetting, dialogs
     ------------------------------------------------------------------------ */

  function goHome(options) {
    stopTicker();
    el.dieBtn.classList.remove("is-hopping");
    round = null;
    el.mobileHud.hidden = true;
    setScreen("home");
    renderHeader();
    renderListsGrid();
    if (!options || options.focus !== false) {
      window.requestAnimationFrame(() => focusHeading(el.homeScreen));
    }
  }

  function requestExitToHome() {
    if (!round) {
      goHome();
      return;
    }

    if (round.phase === "ready" || (round.phase === "review" && round.saved)) {
      goHome();
      return;
    }

    const inReview = round.phase === "review";
    askConfirm({
      icon: "↩",
      title: inReview ? "Leave without saving?" : "Exit this round?",
      text: inReview
        ? "Your answers haven't been saved yet. You'll lose the stars from this round."
        : "Your answers won't be saved if you leave now. Ready to head home?",
      okLabel: inReview ? "Leave round" : "Exit round",
      cancelLabel: "Stay",
      danger: true,
      onConfirm: () => goHome()
    });
  }

  function handleBrandClick(event) {
    event.preventDefault();
    if (currentScreen === "home") {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth"
      });
      return;
    }
    requestExitToHome();
  }

  function resetProgress() {
    askConfirm({
      icon: "↺",
      title: "Reset your progress?",
      text: "This clears your stars, rounds, and explored lists. If you're in the middle of a round, it will be closed too.",
      okLabel: "Reset everything",
      cancelLabel: "Keep my progress",
      danger: true,
      onConfirm: () => {
        stopTicker();
        round = null;
        el.dieBtn.classList.remove("is-hopping");
        el.mobileHud.hidden = true;
        stats = { ...DEFAULT_STATS, usedLists: [], usedLetters: [] };
        persistStats();
        setScreen("home");
        renderHeader();
        renderListsGrid();
        showToast("Progress reset. Fresh start!");
        announce("Progress reset.");
        window.requestAnimationFrame(() => focusHeading(el.homeScreen));
      }
    });
  }

  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    document.body.classList.add("modal-open");
  }

  function closeDialog(dialog) {
    if (dialog && dialog.open) dialog.close();
  }

  function bindDialogDismiss(dialog) {
    dialog.addEventListener("close", () => {
      if (!document.querySelector("dialog[open]")) {
        document.body.classList.remove("modal-open");
      }
      if (dialog === el.confirmDialog) confirmAction = null;
    });

    dialog.addEventListener("click", (event) => {
      const rect = dialog.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) closeDialog(dialog);
    });
  }

  function askConfirm(options) {
    const config = options || {};
    confirmAction = typeof config.onConfirm === "function" ? config.onConfirm : null;
    el.confirmIcon.textContent = config.icon || "!";
    el.confirmTitle.textContent = config.title || "Are you sure?";
    el.confirmText.textContent = config.text || "";
    el.confirmOk.textContent = config.okLabel || "Confirm";
    el.confirmCancel.textContent = config.cancelLabel || "Cancel";
    el.confirmOk.classList.toggle("is-danger", Boolean(config.danger));
    openDialog(el.confirmDialog);
    el.confirmCancel.focus({ preventScroll: true });
  }

  function openListDialog(index) {
    const list = LISTS[index];
    if (!list) return;

    el.listDialog.dataset.tone = list.tone;
    el.listDialogKicker.textContent = `List ${pad2(index + 1)}`;
    el.listDialogTitle.textContent = list.title;
    el.listDialogBlurb.textContent = list.blurb;
    el.listDialogPlay.textContent = "Start a random round";

    el.listDialogQuestions.innerHTML = "";
    list.questions.forEach((question) => {
      const item = document.createElement("li");
      item.textContent = question;
      el.listDialogQuestions.append(item);
    });

    openDialog(el.listDialog);
    el.listDialogClose.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Events & boot
     ------------------------------------------------------------------------ */

  function bindEvents() {
    window.addEventListener(
      "scroll",
      () => {
        el.header.classList.toggle("is-scrolled", window.scrollY > 8);
      },
      { passive: true }
    );

    el.startBtn.addEventListener("click", startRound);
    el.howBtn.addEventListener("click", () => {
      el.howSection.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    });

    el.listsGrid.addEventListener("click", (event) => {
      const tile = event.target.closest(".list-tile");
      if (!tile) return;
      openListDialog(Number(tile.dataset.listIndex));
    });

    el.brandLink.addEventListener("click", handleBrandClick);

    el.dieBtn.addEventListener("click", rollDie);
    el.rollBtn.addEventListener("click", rollDie);
    el.checkBtn.addEventListener("click", () => openReview(false));
    el.pauseBtn.addEventListener("click", pauseRound);
    el.resumeBtn.addEventListener("click", resumeRound);
    el.hudPauseBtn.addEventListener("click", () => {
      if (!round) return;
      if (round.phase === "playing") pauseRound();
      else if (round.phase === "paused") resumeRound();
    });
    el.quitBtn.addEventListener("click", requestExitToHome);

    el.lengthPicker.addEventListener("click", (event) => {
      const chip = event.target.closest(".length-chip");
      if (!chip || !round || round.phase !== "ready") return;
      const seconds = Number(chip.dataset.seconds);
      if (!ALLOWED_LENGTHS.includes(seconds)) return;
      round.totalSeconds = seconds;
      round.secondsLeft = seconds;
      stats.roundLength = seconds;
      persistStats();
      updateLengthPickerUI();
      updateTimerUI();
      announce(`${seconds / 60} minute round selected.`);
    });

    el.questionList.addEventListener("input", (event) => {
      const input = event.target.closest(".q-input");
      if (!input || !round) return;
      const row = input.closest(".q-row");
      const index = Number(row.dataset.index);
      round.answers[index] = input.value;
      refreshLiveRows();
      updateFilledCount();
    });

    el.questionList.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      const input = event.target.closest(".q-input");
      if (!input || !round || round.phase !== "playing") return;
      event.preventDefault();
      const inputs = Array.from(
        el.questionList.querySelectorAll(".q-input:not(:disabled)")
      );
      const index = inputs.indexOf(input);
      if (index >= 0 && index < inputs.length - 1) {
        inputs[index + 1].focus();
      } else {
        input.blur();
      }
    });

    el.reviewRows.addEventListener("click", (event) => {
      if (!round || round.saved || round.phase !== "review") return;
      const item = event.target.closest(".review-row");
      if (!item) return;
      const index = Number(item.dataset.index);
      const row = round.reviewRows[index];
      if (!row || !row.hasAnswer) return;

      if (event.target.closest(".challenge-btn")) {
        openChallenge(index);
        return;
      }

      const button = event.target.closest(".toggle-btn");
      if (!button || !row.eligible) return;

      const next = !row.included;
      let bumped = null;
      if (next && row.dupKey) {
        const conflict = round.reviewRows.find(
          (other, otherIndex) =>
            otherIndex !== index && other.included && other.dupKey === row.dupKey
        );
        if (conflict) bumped = conflict.index;
      }

      setRowIncluded(index, next, false);
      refreshReviewRows();
      updateScoreUI();

      if (bumped !== null) {
        const message = `Only one repeat can score — #${pad2(bumped + 1)} switched off.`;
        showToast(message);
        announce(`${message} Score ${getScore()} out of 10.`);
      } else {
        announce(
          `${row.included ? "Counted" : "Skipped"}. Score ${getScore()} out of 10.`
        );
      }
    });

    el.finishBtn.addEventListener("click", finishRound);
    el.keepPlayingBtn.addEventListener("click", keepPlaying);
    el.nextRoundBtn.addEventListener("click", startRound);
    el.reviewHomeBtn.addEventListener("click", () => goHome());
    el.resetBtn.addEventListener("click", resetProgress);

    el.listDialogClose.addEventListener("click", () => closeDialog(el.listDialog));
    el.listDialogPlay.addEventListener("click", () => {
      closeDialog(el.listDialog);
      startRound();
    });
    bindDialogDismiss(el.listDialog);

    el.challengeClose.addEventListener("click", () => closeDialog(el.challengeDialog));
    el.challengeCancel.addEventListener("click", () => closeDialog(el.challengeDialog));
    el.challengeCount.addEventListener("click", () => resolveChallenge("accepted"));
    el.challengeReject.addEventListener("click", () => resolveChallenge("rejected"));
    el.challengeDialog.addEventListener("close", () => {
      challengeIndex = null;
    });
    bindDialogDismiss(el.challengeDialog);

    el.confirmCancel.addEventListener("click", () => {
      confirmAction = null;
      closeDialog(el.confirmDialog);
    });
    el.confirmOk.addEventListener("click", () => {
      const action = confirmAction;
      confirmAction = null;
      closeDialog(el.confirmDialog);
      if (action) action();
    });
    bindDialogDismiss(el.confirmDialog);
  }

  function init() {
    renderHeader();
    renderListsGrid();
    bindEvents();
    updateLengthPickerUI();
    document.body.dataset.screen = "home";
  }

  init();
})();
