# Special notes and gameplay feedback: code walkthrough

This guide explains the recent singleplayer changes, from loading a chart to
drawing a note and responding to a key press. It describes the current code,
not the planned multiplayer or boss features.

## The big picture

1. The menu starts **Aloe Lite** on Medium. The choice is hard-coded in
   [Menu.js](../src/game/ui/Menu.js); song file paths and difficulty are in
   [songs.js](../src/config/songs.js). There is not yet a song-selection menu.
2. [PlayState.js](../src/states/PlayState.js) loads the chart and audio.
   [ChartParser.js](../src/core/chart/ChartParser.js) converts chart entries
   into notes with times in milliseconds.
3. [OptionalNotes.js](../src/core/chart/OptionalNotes.js) adds bonus notes in
   gaps. The original chart file is not changed by this step.
4. [PlaySession.js](../src/game/play/PlaySession.js) connects keyboard events,
   the chart clock and the [RhythmEngine](../src/core/engine/RhythmEngine.js).
   The engine decides whether notes are hit or missed and updates the score.
5. PlayState draws the notes, hold tails and targets using
   [NoteRenderer.js](../src/game/play/NoteRenderer.js). Successful presses
   also produce a brief flash and a synthesized click.

For example, this line in [Menu.js](../src/game/ui/Menu.js) selects the song:

```js
const SINGLEPLAYER_SONG_ID = SongName.AloeLite;
```

The matching entry in [songs.js](../src/config/songs.js) specifies the chart
and audio files and chooses `"MediumSingle"`:

```js
[SongName.AloeLite]: Object.freeze({
	name: "Aloe Lite",
	coverPath: "./assets/songs/Aloe Lite/album.jpg",
	chartPath: "./assets/songs/Aloe Lite/notes.chart",
	audioPath: "./assets/songs/Aloe Lite/good-kid-aloe-lite-8-bit.mp3",
	difficulty: "MediumSingle",
	audioStartOffset: -0.65,
}),
```

The menu passes the ID to PlayState, which looks up this entry. The offset
helps align the chart with the audio; it does not change note timestamps.

## 1. What a note stores

[Note.js](../src/core/chart/Note.js) defines the data for one note:

```js
/** @type {"pending" | "holding" | "hit" | "missed"} */
status = "pending";

/** @type {boolean} Whether Shift is required for a bonus. */
octave;

/** @type {boolean} Whether this note is a penalty-free bonus. */
optional = false;
```

These are fields on the `Note` class. Each note starts pending and is required
unless its `optional` flag is set. Its other fields include:

| Property    | Meaning                                                            |
| ----------- | ------------------------------------------------------------------ |
| `lane`      | Zero-based column: 0 is Q, 1 is W, and so on through I.            |
| `strumTime` | When the note reaches the hit line, in milliseconds of chart time. |
| `duration`  | Hold length in milliseconds; zero means a tap.                     |
| `tick`      | Original chart position, before conversion to milliseconds.        |
| `status`    | `pending`, `holding`, `hit` or `missed`.                           |
| `octave`    | Whether the player must press Shift with the lane key.             |
| `optional`  | Whether this is a penalty-free bonus note.                         |

For example, `new Note(0, 1000, 500)` is a Q-lane hold starting at
1,000 ms and ending at 1,500 ms. A normal note starts as `pending`.

## 2. Chart parsing and octave notes

In [ChartParser.js](../src/core/chart/ChartParser.js), `parse()` reads the
requested difficulty section, the initial BPM and the chart resolution.
`ticksToNotes()` converts ticks to milliseconds using:

```js
const millisecondsPerTick = 60000 / (bpm * resolution);
```

For example, if the resolution is 192 ticks per beat, multiplying a note's
tick by this value gives its scheduled time in milliseconds.

The current parser uses the **initial BPM** for the whole chart. It does not
apply later BPM changes when converting note times.

An octave note is a normal chart note accompanied by an event in the same
difficulty section:

```text
1536 = N 1 0
1536 = E "octave 1"
```

Both lines have the same tick and lane. The parser sets `octave` on the matching
note and reports an error if the marker does not match exactly one unmarked
note. This is the matching check in [ChartParser.js](../src/core/chart/ChartParser.js):

```js
const matching = notes.filter(
	(note) => note.tick === marker.tick && note.lane === marker.lane,
);
if (matching.length !== 1 || matching[0].octave) {
	throw new Error(
		`Octave marker at tick ${marker.tick}, lane ${marker.lane} must match exactly one unmarked note.`,
	);
}
```

`filter()` finds notes at that tick and lane. The `if` rejects a missing,
duplicate or already-marked match. [Tell Me You Know's Expert chart](../assets/songs/TMYK/notes.chart)
contains three examples. **Aloe Lite Medium is currently selected and does not
contain those examples**, so switch songs in the menu code to try them.

## 3. Generating optional notes

`createOptionalNotes()` in [OptionalNotes.js](../src/core/chart/OptionalNotes.js)
tries positions on a half-beat grid between the chart's first and last note.
It uses the initial BPM and checks each candidate before adding it:

These constants in [OptionalNotes.js](../src/core/chart/OptionalNotes.js)
control the spacing, in milliseconds:

```js
const REQUIRED_CLEARANCE = 400;
const LANE_CLEARANCE = 1500;
const OPTIONAL_SPACING = 1500;
```

- It must be more than **400 ms** from a required note or any part of a hold.
- Its lane must be more than **1,500 ms** from a required note or hold in that
  lane, so they do not crowd the same column.
- It must be at least **1,500 ms** after the previous optional note.
- The generator rotates through available lanes when choosing an open one.

Here is the check that rejects a candidate near a required note or hold:

```js
if (
	required.some(
		(note) =>
			time >= note.strumTime - REQUIRED_CLEARANCE &&
			time <= note.strumTime + note.duration + REQUIRED_CLEARANCE,
	)
)
	continue;
```

`some()` returns true if any required note is too close. `continue` skips that
candidate; the loop tries the next half-beat. A separate check applies the
longer lane-specific clearance.

The function returns new notes with `optional = true`; it does not edit the
`.chart` file. Dense sections may have no suitable gaps. Bonus-note placement
therefore depends on the chart and the initial BPM, rather than a fixed count.
Aloe Lite Medium currently generates seven bonus notes under these rules.

[PlayState.js](../src/states/PlayState.js) combines the chart notes and the
new bonus notes when it starts the session:

```js
notes: [
	...chart.notes,
	...createOptionalNotes(chart.notes, chart.bpm, this.laneCount),
],
```

The `...` syntax copies both sets of notes into one array; it does not write
them back to the chart file.

## 4. Input, timing and judgement

The keyboard-to-lane mapping is the `LANES` array in
[PlaySession.js](../src/game/play/PlaySession.js). When a lane key is pressed:

1. The session records the lane in `heldLanes`. This also lets the target stay
   lit until the key is released.
2. `eventSongPosition()` estimates the chart time at which the keyboard event
   occurred. It uses the event timestamp to compensate for up to **100 ms**
   of processing delay, without going back before the latest chart start or
   resume.
3. `engine.press()` looks for the earliest pending note in that lane within
   the hit window. Empty presses do not count as misses. For an octave note,
   Shift must be held; otherwise the note remains pending until hit or missed.
4. A successful press records its judgement and creates the visual and sound
   feedback. On key release, `engine.release()` updates the sustain pieces and
   stops holding that lane. Losing canvas focus clears held keys and pauses the game.

In [PlaySession.js](../src/game/play/PlaySession.js), these lines turn a key
code into a lane and ask the engine to judge it:

```js
const lane = LANES.indexOf(event.code);
if (lane >= 0) this.heldLanes.add(lane);
```

```js
const judgement = this.engine.press(
	lane,
	this.eventSongPosition(event),
	event.shiftKey,
);
```

The actual handler checks that the session can accept input between these
excerpts. The final argument tells the engine whether Shift was held.

The event-time adjustment is calculated here:

```js
const age = performance.now() - event.timeStamp;
const elapsed = Math.max(
	0,
	(this.chartClock.context.currentTime - this.chartClock.startedAt) * 1000,
);
const adjustment =
	Number.isFinite(age) && age > 2 ? Math.min(age, INPUT_GRACE, elapsed) : 0;
return this.conductor.songPosition - adjustment;
```

`age` estimates how long the event waited. `Math.min()` caps the correction at
`INPUT_GRACE` and the time elapsed since the chart started or resumed.

The default hit window comes from [Conductor.js](../src/core/audio/Conductor.js):
approximately **±166.7 ms**. A press within **±45 ms** is `perfect`; another
valid press is `good`. The 100 ms delay allowance is for processing delayed
events, **not** an extra 100 ms added to the player's hit window. The session
also delays automatic note and sustain checks by that allowance so a
queued event has time to arrive.

This approach was informed by [Psych Engine's input code](https://github.com/ShadowMario/FNF-PsychEngine/blob/main/source/states/PlayState.hx):
it checks eligible notes by lane at key-press time, prioritizes earlier notes,
and supports harmless empty presses. This game does not copy all of Psych
Engine's scoring, hit windows or input options.

## 5. Holds, score and health

[RhythmEngine.js](../src/core/engine/RhythmEngine.js) is independent of drawing
and audio. Its `press()`, `release()` and `update()` methods change note
statuses and gameplay values.

This excerpt from `press()` finds the earliest eligible note. The notes were
sorted by time in the engine's constructor:

```js
const note = this.notes.find(
	(candidate) =>
		candidate.status === "pending" &&
		candidate.lane === lane &&
		Math.abs(candidate.strumTime - time) <= this.safeZoneOffset,
);
if (!note || (note.octave && !shift)) {
	this.update(time);
	return null;
}
note.status = this.hasPendingSustain(note) ? "holding" : "hit";
```

`find()` returns the first matching note. `Math.abs()` checks the time
difference on either side of the hit line. A hold starts as `holding` instead
of being marked complete immediately.

The next excerpt handles bonus scoring separately from required notes:

```js
const judgement =
	Math.abs(note.strumTime - time) <= 45 ? "perfect" : "good";
if (note.optional) {
	this.score += judgement === "perfect" ? 200 : 100;
	this.update(time);
	return judgement;
}
this.combo++;
this.health = Math.min(100, this.health + 2);
this.score +=
	(judgement === "perfect" ? 350 : 150) + (note.octave ? 200 : 0);
```

The early `return` means optional notes skip the combo and health changes
below it. `Math.min()` keeps health at or below 100.

| Action                         | Current result                                                               |
| ------------------------------ | ---------------------------------------------------------------------------- |
| Hit a required note            | 350 points for perfect, 150 for good; combo +1 and health +1, capped at 100. |
| Hit an octave note with Shift  | Required-note points plus 200 bonus points.                                  |
| Miss a required or octave note | Misses +1, combo resets and health -5.                                       |
| Hit an optional note           | 200 points for perfect or 100 for good; health and combo stay unchanged.     |
| Ignore an optional note        | It becomes missed internally, but does not change misses, combo or health.   |
| Hit a sustain piece            | Health +1, capped at 100; no extra score or combo.                           |
| Miss a sustain piece           | No score, health, miss-count or combo penalty.                               |

A hold is divided into sustain pieces spaced one quarter of a beat apart,
using the chart's initial BPM. The head scores once; each piece is checked
separately. Releasing the key permanently breaks the remaining pieces, so
pressing again cannot recover the hold or retrigger its head. Missed pieces
have no score or health penalty.

The constructor creates those pieces in [RhythmEngine.js](../src/core/engine/RhythmEngine.js):

```js
const step = 60000 / bpm / 4;
for (const note of this.notes) {
	const count = Math.round(note.duration / step);
	if (count === 0) continue;
	this.remainingSustains.set(note, count);
	for (let index = 0; index < count; index++) {
		this.sustains.push({
			note,
			time: note.strumTime + index * step,
			resolved: false,
		});
	}
}
```

On release, the engine judges pieces up to the release time and records that
the lane is no longer held and the active hold is broken:

```js
this.update(time);
this.heldSince.delete(lane);
for (const note of this.notes) {
	if (
		note.lane === lane &&
		note.status === "holding" &&
		this.hasPendingSustain(note)
	) {
		this.brokenSustains.add(note);
	}
}
```

Missed note heads use the health penalty method. Missed sustain pieces do not
change health or score, and optional notes remain penalty-free:

```js
if (note.optional) return;
this.combo = 0;
this.misses++;
this.health = Math.max(0, this.health - 5);
```

At zero health, the solo session ends and
[GameOverState.js](../src/states/GameOverState.js) shows an out-of-health
message. Pausing freezes chart time and preserves held lanes when resuming.

## 6. Sprites and hit-line targets

[assets.js](../src/assets.js) registers the image paths using stable names
from [enums.js](../src/enums.js). The PNG files are in
[Music notes](../assets/Images/Music%20notes/) and
[Grayed out notes](../assets/Images/Grayed%20out%20notes/).

`NOTE_LANES` in [NoteRenderer.js](../src/game/play/NoteRenderer.js) maps each
lane to its normal sprite, matching muted sprite and hold-tail color. PlayState
uses the muted PNG for an optional note and the normal PNG for a required note.
Octave notes have a flashing white/pink border.

For example, this entry is the first lane, Q:

```js
{
	image: ImageName.MusicNoteMaroon,
	optionalImage: ImageName.MusicNoteMaroonDisabled,
	color: "#722b37",
},
```

PlayState chooses between the two images when drawing a note:

```js
note.optional ? optionalImages[note.lane] : noteImages[note.lane];
```

That expression is one argument to `renderNoteHead()`: optional notes use the
muted PNG; other notes use the normal PNG for the same lane.

The note's vertical position depends on the difference between `strumTime`
and the current chart time. `NOTE_TRAVEL_TIME` is 1,500 ms: that controls how
long the head takes to travel toward the hit line. Holds draw a colored tail
behind the head.

`renderNoteTarget()` draws the lane's normal sprite at the hit line. It uses
half opacity when idle and full opacity with a light outline while its key is
held. This key-state feedback happens even on an empty press; the separate
short flash happens only after a successful hit.

The target brightness is controlled by these lines in
[NoteRenderer.js](../src/game/play/NoteRenderer.js):

```js
context.globalAlpha = pressed ? 1 : 0.5;
if (pressed) {
	context.strokeStyle = "#fff4a8";
	context.lineWidth = 2;
	context.strokeRect(x - 19, y - 19, 38, 38);
}
```

`pressed` comes from `session.heldLanes.has(lane)` in PlayState. The
conditional expression picks full opacity while held and half opacity otherwise.

## 7. Hit feedback

On a successful press, PlaySession stores the lane's latest hit time and
judgement in `recentHits`. PlayState uses those values to draw a brief
expanding, fading outline around that target.

```js
this.recentHits[lane] = {
	time: this.conductor.songPosition,
	judgement,
};
this.onHit?.(judgement);
```

PlayState reads `recentHits` when drawing the flash. `?.` calls the optional
sound callback only if one was supplied.

[HitSound.js](../src/core/audio/HitSound.js) creates a short triangle-wave
sound with the Web Audio API. An oscillator produces the tone; a gain node
quickly fades its volume in and out. Perfect and good hits start at different
pitches. This is audio/visual feedback, **not physical vibration**.

```js
oscillator.type = "triangle";
oscillator.frequency.setValueAtTime(judgement === "perfect" ? 1200 : 850, now);
oscillator.frequency.exponentialRampToValueAtTime(500, now + 0.035);
gain.gain.setValueAtTime(0.0001, now);
gain.gain.exponentialRampToValueAtTime(0.035, now + 0.002);
gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
```

The oscillator starts higher for a perfect hit. The gain ramps up and back
down quickly to make the short click; the rest of the function connects,
starts and cleans up the audio nodes.

## 8. Tests and where to experiment

The tests are useful examples of expected behavior:

- [chart.test.js](../tests/chart.test.js): chart parsing and octave markers.
- [optional-notes.test.js](../tests/optional-notes.test.js): spacing rules,
  including the real Witches chart and dense/held-note cases.
- [engine.test.js](../tests/engine.test.js): scoring, holds, misses and bonus
  notes.
- [session.test.js](../tests/session.test.js): input, pause, key state and
  delayed events.
- [note-renderer.test.js](../tests/note-renderer.test.js): sprite mappings and
  lit targets.
- [hit-sound.test.js](../tests/hit-sound.test.js): click creation and cleanup.

From the repository root in PowerShell, run these focused tests with:

```powershell
node --test tests\chart.test.js tests\optional-notes.test.js tests\engine.test.js tests\session.test.js tests\note-renderer.test.js tests\hit-sound.test.js
```

Good starting points for experimenting are the spacing constants in
`OptionalNotes.js`, the score and health values in `RhythmEngine.js`, and the
sprite mapping in `NoteRenderer.js`. After changing one, run the relevant
tests and play the game to check how it feels.
