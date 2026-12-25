# Scatter! — the think-fast category game

A bright, kid-friendly Scattergories-style game for ages 7+. Roll the letter die, race a
2, 3, or 5 minute timer, and fill in 10 prompts from one of 16 randomly picked lists.
No build tools, no dependencies, no accounts — just open and play.

**Play online:** <https://shantanukaprekar.github.io/scattergories/>

## Play

**Option 1 — double-click `index.html`**  
It runs straight from the file (`file://`), no server needed.

**Option 2 — use the tiny local server** (recommended if your browser is strict about
`file://` fonts or storage):

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
# then open http://localhost:5173
```

## How a round works

1. **Roll the dice** — a 20-sided kid-friendly letter set (no Q, U, V, X, Y, Z) is picked at random. Letters don't repeat until the whole set has been used.
2. **Beat the clock** — choose 2, 3, or 5 minutes. The timer can be paused any time while playing.
3. **Fill in 10 prompts** — every answer must start with the rolled letter. A live key
   under the letter banner shows what the check marks mean: ✓ starts with the letter,
   ! wrong letter, ≈ world word (the group votes), = same answer already used. Leading
   "a", "an", and "the" are ignored when reading the key letter, and accents or special
   letters are folded (É → E, ß → SS) so words from any Latin-script language are
   checked fairly.
4. **Referee time** — answers that start with the letter count automatically. Tap Count or
   Skip to change one, and tap **Challenge** to put any answer to a group vote.
5. **Next round** — a fresh list is drawn at random. Lists don't repeat until all 16 have
   been played, then the deck shuffles for a new lap.

Stars, rounds played, explored lists, and your preferred round length are saved in the
browser with `localStorage` (`scatter-kids-v1`). "Reset progress" in the footer clears them.

## Official Scattergories rules in this game

| Rule | How Scatter! handles it |
| --- | --- |
| Answer must start with the rolled letter | Checked live and again in review; wrong-letter answers are locked out of scoring. |
| "A", "An", and "The" never count as the key letter | Stripped (repeatedly) before the first letter is read, so "The Aardvark" counts for A. |
| No duplicate answers in a round | Live "=" warning while typing; in review only one answer in a duplicate group can score. Toggling one on switches its twin off. "Apple" and "apples" count as repeats. |
| Proper nouns may use a first or last name | Multi-word answers whose last word starts with the letter (e.g. "Walt Disney" for D) are offered as a "Vote" row instead of being auto-rejected; the group votes whether it really is a proper noun. |
| Creative answers are challenged and voted on | Every eligible answer has a **Challenge** button that opens the group vote card with the rules and Count it / Skip it buttons. The result is recorded on the row. |
| Other-language words when English has no equivalent | World words pass the letter check automatically (accents fold: É → E). Words the screen can't read — another script, or no A–Z letters at all — are never turned away: they show as ≈ live, then open a group vote where players read the word aloud and decide whether it starts with the letter and fits the prompt. |

The challenge vote is a single-device affair: read the answer aloud, let every player vote
(out loud or by show of hands), and tap the result. A majority decides, and grown-ups can
still override any row with the Count/Skip toggle.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home, game, review, list preview, and challenge-vote dialog |
| `styles.css` | Theme, rules card, die animation, timer ring, review referee, responsive layout |
| `data.js` | 16 lists × 10 prompts + the 20-letter die set (`window.SCATTER_DATA`) |
| `app.js` | Die roll, timer, official-rules referee (letter, repeats, proper nouns), challenge vote, scoring, saved progress |
| `serve.ps1` | Optional zero-dependency local web server for Windows |
| `assets/fonts/` | Local Fredoka + Nunito Sans webfonts |

## Tweaking the content

- **Add or edit lists:** open `data.js` and edit the `LISTS` array. Each list needs a unique `id`, `title`, `blurb`, `tone` (mint, orange, blue, yellow, pink, lilac, lime, sky, coral, teal), and exactly 10 `questions`.
- **Change the die letters:** edit the `LETTERS` string/array in `data.js`.
- **Change round lengths:** edit `ALLOWED_LENGTHS` in `app.js` and the `.length-chip` buttons in `index.html`.
- **Adjust the rules copy:** the rule list lives in the `.rules-card` on the home screen and in the `#challengeDialog` markup in `index.html`. Referee behaviour (article stripping, duplicate keys, proper-noun candidates) is in the helper functions near the top of `app.js` and in `buildReviewRows()`.

Progress saved in an older version stays valid: unknown list or letter ids are ignored on load.

## Accessibility

- Full keyboard support: Enter moves to the next answer, Space/Enter rolls the dice, Escape closes dialogs.
- Focus moves to each new screen, live announcements for rolls, pauses, time-up, and scores.
- Honors `prefers-reduced-motion` (skips confetti and die spin, shortens transitions).
- Responsive from 320 px phones to wide desktops; no horizontal scrolling at any size.
