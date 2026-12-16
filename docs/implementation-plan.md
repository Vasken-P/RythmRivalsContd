# Rhythm Rivals: Issue-Style Implementation Plan

This is a proposed backlog, not a list of existing GitHub issues. It follows the
[project proposal and contract](../README.md#-contract). The current
project now includes a four-lane synthesized timing demo. The full chart
loader, song assets, and the remaining contract features are still planned.
This historical plan predates the removal of octave-up notes.

## Ownership and workflow

- **Xavier Mohammed:** difficulty and note lanes; held and octave-up notes.
- **Vasken Poitras:** boss battle and local 1v1.
- **Unassigned:** all other contract items. Agree on an owner before starting
  each of those issues; the README does not assign them yet.
- Keep the existing browser JavaScript, Canvas, and state-machine approach.
  Gameplay rules in `src/core/` must not depend on rendering or UI.
- Use one branch per feature, keep the Checks workflow green, and follow the
  contract's requirement for commits on at least 10 different days.
- The order below is suggested. Dependencies refer to the issue numbers in this
  document, not GitHub issue numbers. An unchecked item is work still to do.

## Phase 1: Playable foundation

### Issue 01: Define and load song charts

**Assignee:** Unassigned  
**Contract:** Data-driven content  
**Depends on:** None  
**Likely files:** `src/core/chart/`, `src/game/util/`,
`assets/songs/example-song/`, `tests/chart.test.js`

- [ ] Define song metadata, lane notes, and BPM changes with documented timing units.
- [ ] Parse and validate chart files; show a useful error when data is invalid.
- [ ] Add a sample chart and appropriately licensed or original audio.
- [ ] Verify parsing and invalid-data cases with unit tests; adding another
      song must not require changing gameplay logic.

### Issue 02: Build the audio clock

**Assignee:** Unassigned  
**Contract:** Sound & music; prerequisite for timing  
**Depends on:** Issue 01  
**Likely files:** `src/core/audio/`, `src/game/play/`

- [ ] Expose song time from audio playback, with a calibration offset.
- [ ] Account for chart BPM changes when calculating beat positions.
- [ ] Verify pause and resume keep playback time and beat position together.

### Issue 03: Buffer lane input

**Assignee:** Unassigned  
**Contract:** Difficulty and note lanes; collision  
**Depends on:** Issue 02  
**Likely files:** `src/core/input/`, `src/game/play/`

- [ ] Define configurable lane bindings and capture presses and releases
      with song timestamps.
- [ ] Verify rapid presses, simultaneous lanes, and held keys are handled
      without relying on frame duration.

### Issue 04: Implement hit detection and scoring

**Assignee:** Unassigned  
**Contract:** Collision; scoring / rewards; goal structure  
**Depends on:** Issues 01 and 03  
**Likely files:** `src/core/engine/`, `tests/engine.test.js`

- [ ] Judge notes using timing windows, including perfect, good, and miss.
- [ ] Track combo, multiplier, score, health, and meter without rendering dependencies.
- [ ] Test window boundaries, missed notes, combo resets, scoring, and health changes.

### Issue 05: Make one song playable

**Assignee:** Unassigned  
**Contract:** Data-driven content; collision; goal structure  
**Depends on:** Issues 01–04  
**Likely files:** `src/game/play/`, `src/game/highway/`, `src/states/`

- [ ] Connect audio, chart, input, scoring, and a four-lane highway to the
      existing state machine.
- [ ] Position notes from audio playback time, not accumulated frame delta.
- [ ] Verify a player can hit and miss notes through a complete sample song,
      including at different frame rates.

**Checkpoint:** The sample song plays end to end; parsing and engine tests pass.

## Phase 2: Screens and core features

### Issue 06: Complete screen flow and instructions

**Assignee:** Unassigned  
**Contract:** Global state machine; instructions  
**Depends on:** Issue 05  
**Likely files:** `src/game/ui/`, `src/states/`, `src/main.js`

- [ ] Connect title, instructions, song select, play, and results using the
      transitions in the README state diagram.
- [ ] Explain controls, health, scoring, and special notes in instructions.
- [ ] Manually exercise every transition, including returning to title and
      playing again.

### Issue 07: Add difficulty and lane controls

**Assignee:** Xavier Mohammed  
**Contract:** Difficulty and note lanes  
**Depends on:** Issues 03, 05, and 06  
**Likely files:** `src/core/input/`, `src/game/highway/`, `src/game/ui/`

- [ ] Allow selection of standard (four note lanes and two optional percussion
      keys) or hard (seven note lanes and two optional percussion keys).
- [ ] Verify each displayed lane responds to its matching key in both modes.

### Issue 08: Create note types and special notes

**Assignee:** Xavier Mohammed for special notes; inheritance owner unassigned  
**Contract:** Inheritance; special notes; scoring / rewards  
**Depends on:** Issues 04 and 07  
**Likely files:** `src/objects/`, `src/core/chart/`, `src/core/engine/`

- [ ] Create a base note and at least two subclasses with distinct behavior.
- [ ] Require held notes to stay pressed until their end.
- [ ] Award octave-up bonuses for Shift plus the matching lane; apply health
      loss when an octave note is missed.
- [ ] Test successful and failed holds and octave notes.

### Issue 09: Save and display high scores

**Assignee:** Unassigned  
**Contract:** Persistence, minimal  
**Depends on:** Issues 04 and 06  
**Likely files:** `src/core/saving/`, `src/game/ui/`

- [x] Save per-song and per-difficulty top tens in browser storage and display them.
- [x] Verify score ranking, persistence across reloads, and disabled-service behavior.

### Issue 10: Pause and resume gameplay

**Assignee:** Unassigned  
**Contract:** Pause  
**Depends on:** Issues 02, 05, and 06  
**Likely files:** `src/game/play/`, `src/game/ui/PauseOverlay.js`

- [ ] Open a pause overlay that freezes gameplay, timers, and audio.
- [ ] Resume audio and notes together; manually check multiple pauses.

### Issue 11: Build the HUD and gameplay sounds

**Assignee:** Unassigned  
**Contract:** HUD & fonts; sound & music  
**Depends on:** Issues 05 and 06  
**Likely files:** `src/game/highway/`, `src/game/ui/`, `src/assets.js`, `assets/`

- [ ] Show score, health, star gauge, and the current objective; use a
      separate title font.
- [ ] Add UI and gameplay sound effects for at least three actions.
- [ ] Verify assets are credited and permitted for the planned itch.io release.

### Issue 12: Implement the star gauge

**Assignee:** Unassigned  
**Contract:** Star Gauge  
**Depends on:** Issues 04 and 11  
**Likely files:** `src/core/engine/`, `src/game/play/`, `src/game/ui/`

- [ ] Fill the gauge during play and allow activation when full.
- [ ] Grant temporary immunity to damage from missed notes and show its state.
- [ ] Test activation, expiry, and damage before, during, and after immunity.

**Checkpoint:** Solo play, screens, pause, special notes, and persistence work
from start to results.

## Phase 3: Competitive modes

### Issue 13: Implement the boss battle

**Assignee:** Vasken Poitras  
**Contract:** Boss battle  
**Depends on:** Issues 05, 06, and 08  
**Likely files:** `src/objects/Boss.js`, `src/game/play/`, `src/game/ui/`

- [ ] Show the boss's score and compare it with the player's score at the end.
- [ ] Add a distinct attack note that the player can counter.
- [ ] Agree on the missed-attack penalty, then implement and test both outcomes.

### Issue 14: Implement local 1v1

**Assignee:** Vasken Poitras  
**Contract:** Local 1v1; goal structure  
**Depends on:** Issues 05, 06, and 07  
**Likely files:** `src/objects/Player.js`, `src/core/input/`, `src/game/play/`,
`src/game/highway/`, `src/game/ui/`

- [ ] Give two players independent controls, scores, and health on the same chart.
- [ ] Continue both players through the song even when one reaches zero health.
- [ ] Display the winner or a tie; test both control sets and all result cases.

## Phase 4: Quality and submission

### Issue 15: Verify types, documentation, and build

**Assignee:** Unassigned  
**Contract:** Types & JSDoc; Git usage  
**Depends on:** Issues 01–14  
**Likely files:** `src/`, `tests/`, `src/globals.d.ts`

- [ ] Document every function and class with JSDoc; put shared typedefs in
      `src/globals.d.ts`.
- [ ] Run the test suite and the same Biome and CheckJS commands as the
      [Checks workflow](../.github/workflows/checks.yml).
- [ ] Verify the itch.io build includes song assets and works without the
      development server.

### Issue 16: Playtest and ship

**Assignee:** Unassigned  
**Contract:** Final submission and playtest  
**Depends on:** Issue 15 for final submission; the earlier slice milestone is independent  
**Likely files:** `README.md`, game and assets as needed

- [ ] Push the slice tag before class on December 8, as the README specifies.
      The slice is an earlier milestone and does not depend on full completion.
- [ ] Record playtest feedback, amend the contract, and update the README by
      December 11.
- [ ] Complete the final evidence, record the video, credit assets, and
      upload the itch.io build by December 17.

## Decisions to make during implementation

- Assign the unowned contract items and confirm responsibility for shared work.
- Choose the boss attack's missed-note penalty.
- Confirm which recordings, fonts, and other assets are licensed for distribution.
- Decide the test runner and document its command once the first tests exist.
