# Rhythm Rivals

> A Guitar Hero–style rhythm game for the browser: play community-made charts to 8-bit covers, survive a Boss Rush, or race a friend online.

## Who it's for

Anyone who likes rhythm games and wants to jump in from a browser, from beginners (there's a "beginner on easy" collection) to players chasing high scores on Hard.

## Background

Rhythm Rivals is our **Game Programming** final project at John Abbott College, built by a team of two. It runs on the course's JavaScript canvas engine, with a Node.js server for online play.

## Features

- **Singleplayer:** choose a song and difficulty from a tweened carousel, with hold notes, optional bonus notes, a health bar and a song progress bar.
- **Charts:** songs use the `.chart` format from the Clone Hero community, so new songs need no code. The highway only draws the lanes a chart uses, up to eight.
- **Boss Rush:** three shuffled songs in a row with score carried across them. A boss appears in the final song and throws notes you have to counter.
- **Online multiplayer:** create a room, share the six-character code, and play the same song at the same moment as a friend while watching each other's stats.
- **Leaderboards and options:** high scores per song and difficulty, rebindable keys, master volume, and song collections.

## Built with

JavaScript (ES modules) · HTML5 Canvas · Node.js · WebSockets (`ws`) · `node:test` · Biome

## How to run

```sh
npm install
npm start          # serves the game and the multiplayer rooms at http://localhost:3000
npm test           # runs the automated tests
```

For singleplayer only, any local web server pointed at the repository root also works.

## Team

- **Vasken Poitras** ([@Vasken-P](https://github.com/Vasken-P)): song import and audio syncing, procedural lanes, song select with its tweened carousel, pause screen and volume, leaderboards, health and progress bars, song collections, the Boss Rush mode, and online multiplayer.
- **Xavier Mohammed** ([@PolaricksX](https://github.com/PolaricksX)): the original proposal, the base game and `Conductor` timing, the layered visual style and note and lane sprites, note input and judging, optional notes, hold notes, rebindable keys and the countdown timer, and the Good Kid boss (sprites, throwing animation and the fight mechanic).

See [`.devlog.md`](.devlog.md) for how each feature was built, including how AI tools were used.

---

## Singleplayer gameplay

Open the game with a local web server and focus the canvas. Use the arrow keys
and Enter (or click) to choose **Play**, then **Singleplayer**, and select a
song and difficulty. Press `Q W E R T Y U I` as notes cross
the line; `P` or Escape pauses and resumes. A three-second countdown precedes
the start and each resume, keeping the chart and audio frozen until it ends.
It ends with both scores, a win, loss or tie, and a miss count. If Play is
entered without song data, it uses the built-in synthesized timing demo.
The highway shows only the lanes needed by the selected chart, up to eight
supported lanes.

Standard singleplayer runs have no Good Kid opponent. Boss Rush offers GK Set 1
(Tell Me You Know, Witches and Cicada) and GK Set 2 (Aloe Lite, Drifting and
Bubbly). Choose Easy, Medium or Hard, then play the set's songs in a shuffled
order. Score and misses carry across songs; press Enter after each song to
continue. Good Kid appears only in the final song of the rush. It periodically
throws a yellow note into the chart, replacing a regular tap note. Hit it with
its usual lane key at the target line to start a bounce chain. Then press
`Space` as each percussion note reaches its target outside the highway. After
each counter it flips across to the other side, then falls a little faster
each time until five successful counters end the volley. Missing the yellow
note or a bounce costs 50 health, resets combo and ends the volley. Good Kid
then waits eight seconds before the next throw. The attack and cooldown freeze
when paused; empty Space presses are harmless. If Space is also bound to a
lane, it judges both that lane and the boss note.

Each lane uses its own colored music-note sprite for both notes and targets;
the target lights up while its lane key is held. Muted bonus-note sprites
match their lanes and appear only in sparse gaps and empty lanes; hit them for
extra points, or ignore them without losing health or combo. There may be no
bonus notes in very dense sections.
Hold notes with tails as they pass the line. Releasing a held note breaks its
remaining sustain: later presses cannot recover it. Missed sustain pieces do
not affect health or score; a missed note head costs 10 health and resets combo.
Successful required-note presses and held sustain pieces restore 1 health, up
to 100. At zero health the solo run ends. Pausing freezes holds; keep or
re-press their lanes when resuming.

In **Options**, select a lane with Left/Right or click its numbered box, then
select the lane button and press its new key. Escape cancels; assigning a key
already in use swaps the two lanes. Bindings are saved in browser storage.
P, Escape, F, and modifier keys remain reserved for controls. If browser storage is unavailable, the menu warns that changes
will not persist.

## Highscores

Highscores are stored as JSON in this browser's `localStorage`, separately for
each song and difficulty. They persist across reloads in the same browser
profile and game origin, but are not shared with other browsers or copied with
the game folder. Open the game through a local web server and choose **Yes** on
the startup highscores prompt.

Use **Options → Highscores** to turn score tracking off or on. Turning it off
stops score registration without deleting saved scores; turning it back on
reloads them from browser storage.

## Online co-op

Run the game and its room service from the repository root:

```sh
npm install
npm start
```

Open `http://localhost:3000` in two browsers on the same machine, or use the
server machine's LAN/public address on another device. Choose **Play → Multiplayer**;
one player creates a room and selects a song, and the other joins with the
six-character room code. Both players prepare the same chart/audio locally and
select **Ready**. The room server schedules a shared start time; note judgments
and audio playback remain local to each device. Score, combo, misses, health,
and final results are relayed through the room service. Pausing is disabled
during online play so one player's clock cannot drift from the other. The
results screen always shows two podium columns, including ties and disconnects.

The Node service serves the game and handles WebSocket rooms on the same origin.
Rooms are in-memory, limited to two players, and are lost when the service
restarts. The service has no account/authentication layer; deploy it only behind
an appropriate trusted hosting setup. The client connects to `/multiplayer` on
the same origin, so the Node service must serve the game page as well as WebSocket
traffic (a static itch.io upload alone cannot host online rooms). The current co-op mode does not generate
player attacks, but the room protocol can relay attack events for a future mode.
Press Escape to leave a submenu or room.

The menus use layered beach, cloud and ocean backgrounds registered in
`src/assets.js`. Options and Instructions preview their own backgrounds on
selection, as does Multiplayer in the mode chooser. Layers are drawn at their
native pixel size with gentle independent motion.
The background assets include a [CraftPix license notice](assets/Images/Backgrounds/license.txt);
check the license and source for each pack before distributing the project.

The canvas renders at 640×360 and scales by a whole number of device pixels;
a window smaller than 640×360 device pixels will crop it. UI text uses a
built-in bitmap font drawn at whole-pixel sizes, rather than a system font.

Navigation uses one transition manager. The selected chart and audio are loaded
after the 700 ms gameplay transition and the countdown begins once both are ready.
Song metadata lives in `src/config/songs.js`; menu transitions pass a song ID,
and gameplay loads that song's chart and audio. The chart clock starts first.
Each song's `audioStartOffset` is added to the first note's hit time to determine
when its audio starts. A positive offset makes the chart lead the audio; a
negative offset makes the audio lead the chart. If the calculated delay is
negative, audio starts immediately and the chart waits by the corresponding
amount before its clock begins, without changing note timestamps.
P or Escape pauses the song, chart, scenery, and shared animations together.

Successful hits produce a short synthesized click and a lane flash. Input is
judged against the chart clock at the key event's timestamp, with up to 100 ms
of allowance for delayed browser events. Like [Psych Engine's input handling](https://github.com/ShadowMario/FNF-PsychEngine/blob/main/source/states/PlayState.hx),
the game selects the earliest hittable note in that lane and permits harmless
empty presses; it does not copy Psych Engine's scoring or timing settings.

Gameplay uses the layered beach assets with a slow, depth-dependent camera pan
driven by playback position. The scenery freezes with the song, and each lane
uses a background sprite matching its note color. A light texture adds a subtle glow to gameplay
and menu scenery. Check the images' licenses and credit their creators before
distributing the game.

The conductor reads playback time in seconds from its audio clock and exposes
`songPosition`, `strumTime`, timing windows and BPM-change times in milliseconds.
Its `offset` is **added** to playback time; a positive offset judges input later.
Tempo changes are ordered `{ time, bpm }` entries, and `beat`/`step` are
continuous positions across changes. The default hit window is ±1000/6 ms;
within ±45 ms is perfect (350 points), otherwise a hit is good (150 points).
One keydown hits the earliest eligible note in its lane, and empty presses
have no penalty. Notes are judged at the key event's audio time, not at the
next frame; the existing game loop uses delta seconds for other animation.

Run the tests with `npm test` (or `node --test tests/*.test.js`).

## 🕹️ itch.io Build

Every push to `main` runs the **Build for itch.io** workflow, which bundles and minifies your game. To get the build:

1. Open the **Actions** tab of your repo on GitHub and click the latest **Build for itch.io** run.
2. Under **Artifacts**, download **itch-build**. It's a zip with `index.html` at its root.
3. On your itch.io game page, set **Kind of project** to **HTML** and upload the zip.

Using Matter.js? Uncomment its `<script>` tag in `index.html` and the build will include it.

---

# 🎸 Project Proposal: Rhythm Rivals

The proposal and contract below are historical; octave-up notes were removed
from the game.

## ✒️ Pitch

**Rhythm Rivals** is a rhythm game inspired by Guitar Hero. Notes move toward a target in time with a song, and players press the matching keys to earn points and keep their health up. Players can challenge a computer-controlled boss or play cooperatively with a friend. The boss can send a special attack note: the player counters it by hitting it, or risks a penalty such as health damage or inverted notes. Held notes, optional percussion notes, and bonus octave-up notes add variety to the gameplay.

## 🎮 How the game works

- **Standard difficulty:** Play with four note keys and two optional percussion keys.
- **Hard difficulty:** Play with seven note keys and two optional percussion keys.
- **Health:** Missing required notes lowers health; hitting notes restores it. In solo play, reaching zero ends the run. In online co-op, each player's local run ends at zero health and the result screen waits for both players.
- **Held notes:** Hold the matching key through the tail. Releasing breaks the remaining sustain, which cannot be recovered; missed sustain pieces do not affect score or health.
- **Octave-up notes:** Optional notes flash a different color. Hold `Shift` while pressing the matching key to earn bonus points. Missing an octave-up note causes health loss.
- **Star gauge:** Accumulate a star meter during gameplay. When full, activate it for brief immunity to damage from missed notes.
- **Boss Rush:** Play GK Set 1 or GK Set 2 at Easy, Medium or Hard in shuffled order. Score carries across songs, and Good Kid appears only in the set's final song.
- **Co-op multiplayer:** Two online players play the same song against the same scheduled start time. Each device judges its own chart and audio; score/combo updates and final results are shared through the room service.

**Controls:** Use `A S D F` for standard notes, `G` for percussion, and `A S D F G H J` for hard difficulty. Online players use their locally configured lane bindings. Pause is disabled in multiplayer.

## 📜 Contract

[Open in the contract builder](https://game.singh.gg/docs/project/contract#c=rVjbcuS2Ef2VLj7tVqiR9Co9eeNUdlNZ27VaO6mK_dAEmiQsEKDRwIxllz_Kv5AvSzUAci6Sox2t36Qh0ABOd59zgF-bLQU23jU3120TTbTU3DQfTN9ffMA-Nm0z0dRR4ObmP82_cWsowHs_4jSRbtrmO-R7cvCNNzEgNz-0zdZo8s1N07RN8DuZ9mtjIk3NTTPw1LSNw4nKd79zFJqbi-u2mb1xkZubq7bZjRRkAAd1yREj8WXTNto7-tdIrrlp_ral8AAxoGMTjXdgHMSRIA8GbXAIOIFCBx1BDGYYKJDeNG0zY4gGbXPTfO3oKALDZJiNG2RYNBNxxGku21Re1w0z2V7--q1dz2Qcv-xM7xzHkJQsz3fy0-ZHPj7nNxYfKHA-iZ9JzrmfAvTzbNE444Z8eOVdDN5yCyOhjWMLrHwwbmgBnQaeSRm04HwkPobicCPAo99Bh2zUGhG6FGXe4xjn4DSYeAZOx0BIsrqATo0wU4CeMKZAMFEYSINx0cOExrWwM3EE5afJRAbvACNYQo5wfQXa9D0FchE0PpxA8CYHJwYMBIlJt_nQk-e4hpNPtdCshNwR3Z9fLOOZxeK7H0lFvvzKP1Eg38cvJFeUMwLKIksCMRCXXzoacWt8uN0DEXceOHV5rJxX6wNglvHH4Hw8nkI_G44FH-8ItC-rgZlmS5OEEbS04WicOo55DlTxYX5xvXwcCf46krpn2Plw31u_g7ns3pcM9sahraltgTKh9MnlJsj9UsAckQHhH3dfegWd9eq-NFN8mElTX8HW0D3A5ANBHKVTnYS3BNZsc8VIGgfrO7S80Zt4Unp_vNeCMfuJ1q0x-ABLIkbcSuYPt3cuyLWT9kB_afreqGTjQz5oriKLjnifgavniO3Ou-GOLKm40FoLz5aywDBnvst0p0bvOTO60xg0vOp9CoV44C-5iGcKKrEI12sBZcyjmLbk_nCYnGg0sX5PvFDnhFGN8s89nRLD3bKByWvKCappGdcfDUNyuEVjsbP02Rm4OyTZT0F9gfWtt7pCe4z31yrilp5E_S1ZXeEI9FMyuYZJcIDoRT1HGZBcNBYCCYPQBkq8izTXmbgTLDrvEkPZI-xGchnqTMh3o-ljaZwTtG8X1ZUvItkpF3YWMLCeT7JxsF1JRSWhvB3QOOFAMJNDqd6Flj47H288M3QYxRet2XhW3EW6n65-ifdk9XeyEGFwQjlbw6azlDWcioCT0_JlJVaMEdV9hmMDb02MSzkffADlk4viIUzcY23i4ookIOdWJb1A1wInNQKueajI-gDGbSnI0OIAQLYdiJON0gViHbLkyibIafB9sWW-uKpjzsvH3R9PxtdQ-9Q-Og06UZoHEllZzlac3Wfl-J9eoYXr7fX38U_JcTFuj7MsfFQ9XRJ2oxkDxr13W9SJccpN2HnprFhm7b-oEYOAE3waRvlcAW-BKTewCQVZLnIVSJFoEcLOOEdBUhnNmjpxEFqWznNOjJGP47pnIeY9f-ailBltNYhLdJPVP086OzUaz3GJORneDXz5CQojssR7VYtmMvKD9aihD34CjRGzcvOt-CLpFMzFWwFfnc5ClQNOdCHHkQFuOPXV4lrLTFmDyyK4X6bgtqzkfBwpLLEZTuOe5bU9vuxOcnZJv6-UUre9FxOd1MrkrVRNpqflK0epThDvVQoUiyT8QsEvtFP5jr31EJLbwDsnLdpCd1iTvXGGx3IDEqxvD-xdYRdNkcJkHHH-VIr0VFfyihXtvKX_s5OSt7Lwwrm5TMQtOl_b6tycsfIvvBqsqSkZeyKVJ42QlCLmPtmlk7VeBaesVdJSlfVQ5bHo_DF8H2hIFhd7JhL2KNyBUOcAxKB9biZh-3Oxms9-Rshs-AiJN8SxMmW-3jFuSRdii8ba9RTYRwqAMIsOBpJ2PrGJJYbMr10dMm57IqwxyuQXPDPMmD6_pY9P_wXM4rey2-sD0S_12sitkCOFWgVTYqNuc1ULY2axMi7VdsqFv5AqQ_QDCY8dw_NV_lbWqDdrCVp0aMrSUoOe3TVOnwmL3J2ilELetVB4FteC1lOKkT_rJE8p6_D60vDtO2CfMjuIhel76UfofTi4b4-BaL8MlmvcMTzvMxgHl4uedhTKbfJkfl5uXeklvTOmcxF7nlCKC1jfnSIGGDAN1K6mX6WQXxgKZ2UzEmjpr4om7g1R713MOMrc_Cb5RL-V-1yh6KNoAmFdf12vLcUWbQ3-8gc_5e2fDWDpD6xilc14vkHV56ZykXLa7-AVbYZNC__9_frqauLFYUcMA8XXG_iYTQ2gUimgejjUviKGr2YKUjuXg_f6UhB4_VSrBhoMC1_57PiqG8_BL4pdrI-LguPR409-FD4LzsTRH_D5nVTP3yV7T2N7_ZwKnpJcLseJMoMrlaZkJRtLR0tXbUAGQ5-sbTOeBw8R0rBbKUlTCrILhnow05ScifmWXK9H2d0JoOv16PQhYdlFb6ytjb7GWb3lst6nVeUPv_0P) · Fingerprint `00cc8b`

**Team**: Xavier Mohammed, Vasken Poitras · **Total**: 140 / 130

The linked contract builder reflects the earlier proposal and needs to be updated to match the changes below.

| Type      | Item                      | Pts | Owner                              | Where                                                | Done when                                                                                                                                                                                                                          | Partial                                                                               |
| --------- | ------------------------- | --- | ---------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Core      | Global state machine      | 10  |                                    | `src/states/`                                        | Every transition in the state diagram can be triggered.                                                                                                                                                                            | One transition is missing.                                                            |
| Core      | Instructions              | 5   |                                    | `src/states/InstructionsState.js`                    | Players can open instructions explaining the controls, health, scoring, and special notes.                                                                                                                                         | Instructions show basic controls but not special notes.                               |
| Core      | Git usage                 | 5   |                                    |                                                      | One branch per feature merged into main, with commits on at least 10 different days.                                                                                                                                               | Branches are used, but most commits are in the last week.                             |
| Core      | Inheritance               | 10  |                                    | `src/objects/Note.js`                                | A base note class shares note behavior; at least two subclasses add different behavior.                                                                                                                                            | Two subclasses exist, but one does not implement its distinct behavior.               |
| Core      | Types & JSDoc             | 10  |                                    |                                                      | The Checks workflow passes on the final commit, every function and class has a JSDoc block, and typedefs shared by more than one file live in src/globals.d.ts.                                                                    | The Checks workflow passes, but some functions or classes have no JSDoc block.        |
| Feature   | Difficulty and note lanes | 10  | Vasken Poitras                     | `src/states/SongSelectState.js, src/states/PlayState.js` | The player selects a song and difficulty, then hits notes using the keys for the lanes required by the chart.                                                                                                                     | Song selection works, but a difficulty or its lane controls do not.                   |
| Feature   | Special notes             | 10  | Xavier Mohammed                    | `src/objects/HoldNote.js, src/objects/OctaveNote.js` | Held notes require the key to be held until release. Octave-up notes award bonus points when hit with Shift and the matching key; missing them causes health loss.                                                                 | Held notes work, but octave damage penalty does not.                                  |
| Feature   | Boss battle               | 10  | Xavier Mohammed and Vasken Poitras | `src/states/PlayState.js, src/objects/Boss.js`       | The boss earns a visible score and sends a distinct attack note. Hitting the attack note counters it; missing it triggers a selected penalty, such as health damage or inverted notes. The result is shown at the end of the song. | The boss score and end result work, but the attack note cannot yet be countered.      |
| Feature   | Co-op multiplayer         | 10  | Xavier Mohammed and Vasken Poitras | `src/states/PlayState.js, src/objects/Player.js`     | Two players play the same chart cooperatively through to the end and see their scores and a shared result.                                                                                                                         | Both players can hit notes and score, but no shared result is displayed.              |
| Technique | Data-driven content       | 10  |                                    | `src/songs/, src/objects/Note.js`                    | Songs and note timings load from data files; adding a song chart does not require game-code changes.                                                                                                                               | One chart loads from a data file, but adding another requires code changes.           |
| Technique | Goal structure            | 5   |                                    | `src/states/PlayState.js, src/objects/Player.js`     | Missing required notes reduces health, hitting notes restores it, and reaching zero health ends a solo run. Co-op players work together and receive a shared result.                                                               | Health changes and zero health ends a solo run, but finishing the song has no result. |
| Technique | Scoring / rewards         | 5   |                                    | `src/objects/Player.js, src/states/PlayState.js`     | Successful notes add visible points, and octave notes award a bonus.                                                                                                                                                               | Regular notes earn visible points, but octave bonuses do not work.                    |
| Technique | Persistence, minimal      | 5   |                                    | `src/scores.js`                                      | Best scores are saved and still visible after a page reload.                                                                                                                                                                       | Scores save, but are not displayed after reloading.                                   |
| Technique | Pause                     | 5   |                                    | `src/states/PlayState.js`                            | A pause key freezes notes, timers, and music; resuming continues the song and notes together.                                                                                                                                      | Notes freeze, but music or timers continue.                                           |
| Technique | Sound & music             | 5   |                                    | `src/assets.js and gameplay states`                  | Songs play during gameplay, with UI sounds and effects for at least three gameplay actions.                                                                                                                                        | Music works, but fewer than three gameplay sound effects work.                        |
| Technique | HUD & fonts               | 5   |                                    | `src/states/PlayState.js`                            | Score, health, star gauge, and the current objective are visible, with a separate font for the title.                                                                                                                              | Score and health are visible, but gauge, objective, or title font is missing.         |
| Technique | Collision                 | 10  |                                    | `src/states/PlayState.js`                            | Notes are detected when in the hit window (e.g., ±100ms of the target). Timing accuracy determines score (perfect/good/miss).                                                                                                      | Notes register on hit, but timing-based scoring is not implemented                    |
| Technique | Star Gauge                | 10  |                                    | `src/objects/Player.js`                              | A star meter accumulates during play. When full, the player can activate it for brief immunity to damage from missed notes.                                                                                                        | Star meter fills, but immunity does not activate.                                     |

## 🤖 Game state diagram

```mermaid
stateDiagram-v2
    [*] --> Title
    Title --> Instructions: Select Instructions
    Instructions --> Title: Back
    Title --> SongSelect: Select Play
    SongSelect --> Title: Back
    SongSelect --> Play: Choose song and mode
    Play --> Results: Song ends
    Play --> Results: Player loses all health
    Results --> SongSelect: Play again
    Results --> Title: Return to title
```

The pause menu could be an overlay during `Play` rather than a separate game state.

## 🗺️ Types table

| Thing with types | Base class  | Subclasses                          | What the base class shares                                                                        |
| ---------------- | ----------- | ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| Note             | `Note`      | `TapNote`, `HoldNote`, `OctaveNote` | Lane, timing, position, drawing, and common hit-checking behavior                                 |
| Player           | —           | —                                   | Solo and co-op players use the same class with their own controls, scores, health, and star gauge |
| StarGauge        | `StarGauge` | —                                   | Tracks meter fill, activation, and immunity duration                                              |

## 🧵 Gameplay wireframe

A rough sketch is enough for the proposal. Here's a starting point for the main screen:

```text
+------------------------------------------------+
| Song: __________      Score: ______            |
| Health: [############--------]   Boss: ______  |
|                                                |
|        |      |      |      |      |           |
|        |  O   |      |  O   |      |           |
|        |      |  O   |      |  O   |           |
|        |      |  |   |      |      |           |
|        |      |  |   |      |      |           |
|        +------+------+------+------+           |
|           A      S      D      F               |
|                                                |
| Optional percussion: G       Pause: P          |
+------------------------------------------------+
```

![Title screen](Screenshot%202026-12-07%20225120.png)
The main menu provides access to play, options, instructions and credits.

![Song select](Screenshot%202026-12-07%20225159.png)
The song selection screen lets the player choose a song and difficulty.

![Game screen](Screenshot%202026-12-07%20225206.png)
For co-op, you could show two smaller sets of lanes side by side.
a boss sprite may sit on the right, with a health bar mirroring the player

![Instructions screen](Screenshot%202026-12-07%20225138.png)
The instructions explain the gameplay controls and note types.

![Options screen](Screenshot%202026-12-07%20225145.png)
The options screen shows controls and the fullscreen setting.

![Credits page](Screenshot%202026-12-07%20225127.png)
Credits are accessible from the main menu.

## 🎨 Assets

_To be decided and credited before submission. The current song-chart candidates are "Aloe Lite" and "Through the Fire and Flames." Not monetizing the game does not by itself establish permission to share those recordings; the course README calls for an itch.io upload. Use either track only if you have the necessary permission, or choose original or appropriately licensed music instead._

### 🖼️ Images

- Note sprites, backgrounds, menus, and boss art — include the creator and source link for each.

### ✏️ Fonts

- [Joystix](https://www.dafont.com/joystix.font) by Typodermic Fonts for all the text.

### Music and sound effects:

Songs, note-hit sounds, miss sounds, and menu sounds — include creators and sources. Check that you have permission to use and publish them. (we do, so long as we dont monetise the game) (plus, good kid music is free range)

## 📦 Code packages

_To be decided._ List any outside libraries or packages you use and what each does. The course's `lib/` folder does not need to be listed.

The level and score sit in the top corners, with the hearts next to the score, so the middle of the screen stays clear for the ball and the falling power-ups.

---

## 🎬 Final Submission

> [!note]
> For the final, fill in the **Final evidence** tab of the Contract Builder (video timestamp, code link, and self-assessment for each row), then replace your contract section with the updated Markdown.

Video shared with Vik in Teams on _date_. Our itch.io page is _link_.

## 🧪 Playtest

> [!note]
> Fill this in with your contract amendment by December 11.

What our playtesters told us:

-

What we're changing because of it:

-


## Development notes

The checks cover the game, not editor history in `.history/` or the bundled
third-party skills. New `.history/` files are ignored by Git; files already
tracked there remain tracked until explicitly removed from the index.
Biome-checked files use LF line endings, including on Windows. If an existing
checkout still has CRLF endings, run `npx --yes @biomejs/biome@2.5.7 format --write .`
and review the formatting changes before committing.

Implementation tasks and ownership: [Project implementation plan](docs/implementation-plan.md).
