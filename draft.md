# Guitar Hero-Inspired Game Proposal Draft

This draft is for the team to review. Some choices, especially the controls and multiplayer details, are suggestions and can be changed.

# 🎸 Project Proposal: Rhythm Rivals

*Working title — change this to whatever you like.*

## ✒️ Pitch

**Rhythm Rivals** is a rhythm game inspired by Guitar Hero. Notes move toward a target in time with a song, and players press the matching keys to earn points and keep their health up. Players can challenge a computer-controlled boss or compete against a friend on the same keyboard. The boss can send a special attack note: the player counters it by hitting it, or risks a penalty such as health damage or inverted notes. Held notes, optional percussion notes, and bonus octave-up notes add variety to the gameplay.

## 🎮 How the game works

- **Standard difficulty:** Play with four note keys and one optional percussion key.
- **Hard difficulty:** Play with seven note keys.
- **Health:** Missing required notes lowers health; hitting notes restores it. In solo play, reaching zero ends the run and the player must restart the chart. In 1v1, both players continue until the song ends, even if one reaches zero.
- **Held notes:** Press and hold the matching key until the note ends.
- **Octave-up notes:** Optional notes flash a different color. Hold `Shift` while pressing the matching key to earn bonus points. Missing an optional octave-up or percussion note has no penalty.
- **Boss mode:** Compete against a computer opponent's score. Beat its score to win. The boss can send special attack notes that the player counters by hitting them; the penalty for missing one is still undecided.
- **Local 1v1 mode:** Two players use the same keyboard to play the same song. Both continue through the chart even if one reaches zero health; the player with the higher score at the end wins.

**Controls:** For solo play, use `A S D F` for standard notes, `G` for percussion, and `A S D F G H J` for hard difficulty. For local 1v1, Player 1 uses `A S D F` and Player 2 uses `J K L ;`. Online multiplayer is a possible nice-to-have, not part of the planned contract.

## 📜 Draft contract

For a two-person team, the requirements call for **40 core points, four major features worth 40 points, and 50 technique points**. Each person owns two major features.

**This is a planning draft, not the official contract.** Enter your agreed choices into the [Contract Builder](http://game.singh.gg/docs/project/contract), then paste its generated link and Markdown into the README. Vik will need to approve the proposal.

### Core — 40 points

| Item | Points | Planned location | Done when | Partial |
|---|---:|---|---|---|
| Global state machine | 10 | `src/states/` | Every transition in the state diagram can be triggered. | One transition is missing. |
| Instructions | 5 | `src/states/InstructionsState.js` | Players can open instructions explaining the controls, health, scoring, and special notes. | Instructions show basic controls but not special notes. |
| Git usage | 5 | — | One branch per feature is merged into `main`, with commits on at least 10 different days. | Branches are used, but most commits are in the last week. |
| Inheritance | 10 | `src/objects/Note.js` | A base note class shares note behavior; at least two subclasses add different behavior. | Two subclasses exist, but one does not implement its distinct behavior. |
| Types & JSDoc | 10 | `src/globals.d.ts` and project code | Checks pass, every function and class has JSDoc, and shared typedefs are in `src/globals.d.ts`. | Checks pass, but some functions or classes lack JSDoc. |

### Major features — 40 points

Xavier Mohammed and Vasken Poitras each own two major features, as listed below.

| Feature | Points | Owner | Planned location | Done when | Partial |
|---|---:|---|---|---|---|
| Difficulty and note lanes | 10 | Xavier Mohammed | `src/states/SongSelectState.js`, `src/objects/Note.js` | The player can choose standard four-note play with an optional percussion lane or hard seven-note play, and hit notes using the matching keys. | Standard mode works, but hard mode is unavailable. |
| Special notes | 10 | Xavier Mohammed | `src/objects/HoldNote.js`, `src/objects/OctaveNote.js` | Held notes require the key to be held; optional flashing octave notes award bonus points when hit with `Shift` and the matching key. | Held notes work, but octave notes do not. |
| Boss battle | 10 | Vasken Poitras | `src/states/PlayState.js`, `src/objects/Boss.js` | The boss earns a visible score and sends a distinct attack note. Hitting the attack note counters it; missing it triggers a selected penalty, such as health damage or inverted notes. The result is shown at the end of the song. | The boss score and end result work, but the attack note cannot yet be countered. |
| Local 1v1 | 10 | Vasken Poitras | `src/states/PlayState.js`, `src/objects/Player.js` | Two players use separate controls on the same keyboard to play the same chart through to the end, see their scores, and receive a winner or tie result based on score. | Both players can hit notes and score, but no winner is displayed. |

### Suggested techniques — 50 points

| Technique | Points | Planned location | Done when | Partial |
|---|---:|---|---|---|
| Data-driven content | 10 | `src/songs/`, `src/objects/Note.js` | Songs and note timings load from data files; adding a song chart does not require game-code changes. | One chart loads from a data file, but adding another requires code changes. |
| Goal structure | 5 | `src/states/PlayState.js`, `src/objects/Player.js` | Missing required notes reduces health, hitting notes restores it, and reaching zero health ends a solo run. In 1v1, both players finish the chart; the final score determines the winner. | Health changes and zero health ends a solo run, but finishing the song has no result. |
| Scoring / rewards | 5 | `src/objects/Player.js`, `src/states/PlayState.js` | Successful notes add visible points, and octave notes award a bonus. | Regular notes earn visible points, but octave bonuses do not work. |
| Persistence, minimal | 5 | `src/scores.js` | Best scores are saved and still visible after a page reload. | Scores save, but are not displayed after reloading. |
| Pause | 5 | `src/states/PlayState.js` | A pause key freezes notes, timers, and music; resuming continues the song and notes together. | Notes freeze, but music or timers continue. |
| Juice | 10 | `src/objects/Note.js`, `src/states/PlayState.js` | At least three feedback effects appear, such as a hit flash, particles, and a miss effect. | Only one or two effects work. |
| Sound & music | 5 | `src/assets.js` and gameplay states | Songs play during gameplay, with UI sounds and effects for at least three gameplay actions. | Music works, but fewer than three gameplay sound effects work. |
| HUD & fonts | 5 | `src/states/PlayState.js` | Score, health, and the current objective are visible, with a separate font for the title. | Score and health are visible, but the objective or title font is missing. |

**Total: 130 points.**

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

| Thing with types | Base class | Subclasses | What the base class shares |
|---|---|---|---|
| Note | `Note` | `TapNote`, `HoldNote`, `OctaveNote` | Lane, timing, position, drawing, and common hit-checking behavior |
| Player | — | — | Solo and 1v1 players can use the same class with different controls and scores |

## 🧵 Gameplay wireframe

A rough sketch is enough for the proposal. Here's a starting point for the main screen:

```text
+------------------------------------------------+
| Song: __________      Score: ______             |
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
| Optional percussion: G       Pause: P           |
+------------------------------------------------+
```

For 1v1, you could show two smaller sets of lanes side by side.

## 🎨 Assets

*To be decided and credited before submission. The current song-chart candidates are “Thunderstruck” and “Through the Fire and Flames.” Not monetizing the game does not by itself establish permission to share those recordings; the course README calls for an itch.io upload. Use either track only if you have the necessary permission, or choose original or appropriately licensed music instead.*

- **Images:** Note sprites, backgrounds, menus, and boss art — include the creator and source link for each.
- **Fonts:** Title and gameplay fonts — include names and source links.
- **Music and sound effects:** Songs, note-hit sounds, miss sounds, and menu sounds — include creators and sources. Check that you have permission to use and publish them.

## 📦 Code packages

*To be decided.* List any outside libraries or packages you use and what each does. The course's `lib/` folder does not need to be listed.

## Decisions for you two to review

1. **1v1:** Confirmed as local play on the same keyboard. Online multiplayer is only a nice-to-have and is not included in the contract.
2. **Match end:** Confirmed: both 1v1 players continue through the chart even if one reaches zero health; the higher score at the end wins.
3. **Optional notes:** Confirmed: missing percussion or octave-up notes has no penalty.
4. **Boss special note:** The player counters the boss's attack by hitting its special note. Choose one visible penalty for missing it (for example, health damage or temporarily inverted notes); this is still undecided.
5. **Scope:** Four features plus 50 technique points is the required duo contract size, but assess whether all four features are feasible before committing.
6. **Songs and rights:** The preferred songs are “Thunderstruck” and “Through the Fire and Flames.” Confirm permission before including the recordings in a shareable build; otherwise use music you have permission to publish.

The course requirements say to **cite AI assistance in your devlog** and carefully review any AI-written contract before submitting it.
