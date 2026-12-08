# Now depracated

# Rhythm Game Song Setup Guide

## Overview

Your rhythm game uses a **chart-based system** where each song has:

- **Audio file** (`.mp3`) - The music to play
- **Chart files** (`.chart`) - Note patterns and timing for different difficulties
- **Metadata** - Song info, BPM, timing offset

## Directory Structure

Place all songs in `assets/songs/` with this structure:

```
assets/songs/
  Aloe Lite/
    song.mp3           # Audio file (renamed from ogg or add mp3)
    vocals-easy.chart  # Easy difficulty chart
    vocals.chart       # Hard difficulty chart (optional)
  Your Song Name/
    song.mp3           # Main audio
    easy.chart         # Easy difficulty
    medium.chart       # Medium difficulty (optional)
    hard.chart         # Hard difficulty (optional)
```

## Adding a New Song (Step by Step)

### Step 1: Organize Your Song Files

Create a folder for your song in `assets/songs/`:

```
assets/songs/
  My New Song/
    song.mp3          # Required: Audio file
    easy.chart        # Required: Easy chart
```

### Step 2: Prepare Your Chart File

The `.chart` file contains timing and difficulty data. Here's the format:

```ini
[Song]
{
  Name = "My Song Title"
  Artist = "Artist Name"
  Charter = "Your Name"
  Album = "Album Name"
  Year = ", 2024"
  Offset = 0              # Milliseconds to delay notes (0-based)
  Resolution = 192        # Ticks per beat (standard: 192)
  Difficulty = 0          # 0-6 scale (0=easy, 6=expert)
  PreviewStart = 0        # Preview start time (ms)
  PreviewEnd = 30000      # Preview end time (ms)
  Genre = "rock"
  MediaType = "cd"
  MusicStream = "song.mp3"
}

[SyncTrack]
{
  0 = TS 4              # Time signature (4/4 is standard)
  0 = B 120000          # BPM (this is 120 BPM in millibpm)
  5760 = B 140000       # BPM change at tick 5760
}

[Events]
{
  0 = E "section Intro"
  5760 = E "section Verse"
  11520 = E "section Chorus"
}

[Easy]
{
  0 = N 0 192          # Note: lane 0, duration 192 ticks (1 beat)
  960 = N 1 192        # Note: lane 1, duration 192 ticks
  1920 = N 2 192       # Note: lane 2, duration 192 ticks
  2880 = N 3 192       # Note: lane 3, duration 192 ticks
  3840 = N 0 192
  ...
}
```

**Key Fields:**

- `Offset` = Time delay (in ms) before notes appear. Use 0 if audio and chart are synced.
- `Resolution` = Chart precision (192 = standard, higher = more precise)
- `Difficulty` = 0 (easy) to 6 (expert)
- `MusicStream` = Relative path to audio file within the song folder
- `[Easy]` = Note data section (can also be `[Medium]`, `[Hard]`, etc.)

**Note Format:**

```
<tick> = N <lane> <duration>
```

- `<tick>` = Position in ticks (depends on BPM and Resolution)
- `<lane>` = 0-3 (four playable lanes: A, S, D, F keys)
- `<duration>` = How long the note holds (in ticks, usually 192 = one beat)

### Step 3: Register the Song

In `src/assets.js`, add your song to the registry:

```javascript
export const songDefinitions = [
	{
		name: "aloe-lite",
		path: "./assets/songs/Aloe Lite/",
		difficulty: "easy",
		chart: "vocals-easy.chart",
		audio: "song.mp3",
	},
	{
		name: "my-new-song",
		path: "./assets/songs/My New Song/",
		difficulty: "easy",
		chart: "easy.chart",
		audio: "song.mp3",
	},
];
```

### Step 4: Implement ChartParser.js

The `ChartParser` needs to parse your `.chart` files. Here's the basic structure:

```javascript
// src/core/chart/ChartParser.js

import { Note } from "./Chart.js";

export default class ChartParser {
	/**
	 * Parses a .chart file and extracts note data
	 * @param {string} chartText Raw .chart file content
	 * @param {number} [sampleRate=48000] Audio context sample rate
	 * @returns {{ notes: Note[], metadata: Object }}
	 */
	static parse(chartText, sampleRate = 48000) {
		const sections = this.splitSections(chartText);
		const metadata = this.parseSection(sections.Song);
		const syncTrack = this.parseSection(sections.SyncTrack);
		const easyChart = this.parseSection(sections.Easy);

		// Convert chart ticks to milliseconds
		const notes = this.ticksToNotes(easyChart, syncTrack, metadata);

		return { notes, metadata, syncTrack };
	}

	/**
	 * Splits .chart file into sections
	 * @private
	 */
	static splitSections(text) {
		const sections = {};
		const regex = /\[(\w+)\]\s*\{([\s\S]*?)\}/g;
		let match;

		while ((match = regex.exec(text)) !== null) {
			sections[match[1]] = match[2];
		}

		return sections;
	}

	/**
	 * Parses a section into key-value pairs
	 * @private
	 */
	static parseSection(sectionText) {
		const result = {};
		if (!sectionText) return result;

		const lines = sectionText.split("\n");
		for (const line of lines) {
			const match = line.match(/(\d+)\s*=\s*([NE])\s+(\d+)\s+(\d+)?/);
			if (match) {
				const [, tick, type, val1, val2] = match;
				if (!result[tick]) result[tick] = [];
				result[tick].push({
					type,
					val1: parseInt(val1),
					val2: val2 ? parseInt(val2) : 0,
				});
			}
		}

		return result;
	}

	/**
	 * Converts ticks to milliseconds using BPM and resolution
	 * @private
	 */
	static ticksToNotes(chartData, syncTrack, metadata) {
		const notes = [];
		const resolution = parseInt(metadata.Resolution) || 192;

		// Get initial BPM (in millibpm)
		const initialBpm = syncTrack[0]?.[0]?.val1 / 1000 || 120;

		for (const [tick, events] of Object.entries(chartData)) {
			for (const event of events) {
				if (event.type === "N") {
					// Convert tick to milliseconds
					const ms = (parseInt(tick) / resolution) * (60000 / initialBpm);
					notes.push(new Note(event.val1, ms));
				}
			}
		}

		return notes.sort((a, b) => a.strumTime - b.strumTime);
	}
}
```

### Step 5: Load the Song in PlaySession

Modify `src/game/play/PlaySession.js` to load actual songs:

```javascript
export default class PlaySession {
	/**
	 * @param {HTMLCanvasElement} canvas
	 * @param {GainNode} output
	 * @param {string} songName Song identifier from registry
	 * @param {Object} onPauseChange
	 */
	static async loadSong(canvas, output, songName, onPauseChange = () => {}) {
		const songDef = songDefinitions.find((s) => s.name === songName);
		if (!songDef) throw new Error(`Song not found: ${songName}`);

		// Fetch and parse chart
		const chartResponse = await fetch(songDef.path + songDef.chart);
		const chartText = await chartResponse.text();
		const { notes, metadata } = ChartParser.parse(chartText);

		// Load audio
		const audioResponse = await fetch(songDef.path + songDef.audio);
		const audioBuffer = await output.context.decodeAudioData(
			await audioResponse.arrayBuffer(),
		);

		// Create session
		return new PlaySession(canvas, output, notes, audioBuffer, onPauseChange);
	}

	constructor(canvas, output, notes, audioBuffer, onPauseChange = () => {}) {
		this.canvas = canvas;
		this.onPauseChange = onPauseChange;
		this.clock = new AudioClock(output, audioBuffer);
		this.conductor = new Conductor(this.clock, 120); // Extract BPM from chart
		this.engine = new RhythmEngine(notes, this.conductor.safeZoneOffset);
		this.paused = false;
		this.feedback = "Hit the notes at the line!";

		// ... rest of constructor
	}
}
```

## Example: Complete Setup

### File Structure:

```
assets/songs/
  My Song/
    song.mp3
    easy.chart
```

### My Song/easy.chart:

```ini
[Song]
{
  Name = "My Song"
  Artist = "My Artist"
  Charter = "Me"
  Album = "My Album"
  Year = ", 2024"
  Offset = 0
  Resolution = 192
  Difficulty = 0
  MusicStream = "song.mp3"
}

[SyncTrack]
{
  0 = TS 4
  0 = B 120000
}

[Events]
{
  0 = E "section Intro"
  5760 = E "section Verse"
}

[Easy]
{
  1920 = N 0 192
  2880 = N 1 192
  3840 = N 2 192
  4800 = N 3 192
  5760 = N 0 384
  7680 = N 1 192
  8640 = N 2 192
}
```

### src/assets.js:

```javascript
export const songDefinitions = [
	{
		name: "my-song",
		path: "./assets/songs/My Song/",
		difficulty: "easy",
		chart: "easy.chart",
		audio: "song.mp3",
	},
];
```

### Usage in a State:

```javascript
import PlaySession from "./PlaySession.js";

export default class PlayState extends State {
	async enter() {
		const session = await PlaySession.loadSong(
			this.game.canvas,
			this.game.sounds.getOutput(),
			"my-song",
		);
		this.session = session;
	}

	update() {
		this.session?.update();
	}

	dispose() {
		this.session?.dispose();
	}
}
```

## Key Differences from Original Setup

| Aspect           | Background Music                | Rhythm Game Songs                                   |
| ---------------- | ------------------------------- | --------------------------------------------------- |
| **Storage**      | `assets/songs/filename.mp3`     | `assets/songs/SongName/song.mp3`                    |
| **Audio Format** | .mp3, .ogg, .wav                | Usually .mp3 or .ogg                                |
| **Chart Files**  | None                            | `.chart` files (`.easy.chart`, `.hard.chart`, etc.) |
| **Registration** | `soundDefinitions` in assets.js | `songDefinitions` in assets.js                      |
| **Loading**      | `music.play("name")`            | `PlaySession.loadSong("name")`                      |
| **Parsing**      | Web Audio API (built-in)        | Custom `ChartParser`                                |
| **Timing**       | Audio loop points               | Chart tick → milliseconds                           |

## Tips

1. **Audio Sync**: If notes don't line up with audio, adjust the `Offset` value in the chart
2. **Resolution**: 192 ticks per beat is standard. Higher = more precise note placement
3. **BPM Changes**: Add multiple BPM entries to `[SyncTrack]` for songs that change tempo
4. **Testing**: Start with simple charts (fewer notes) to verify sync before complex ones
5. **Chart Tools**: Consider using Clone Hero's in-game editor or Moonscraper to create/edit charts

Ready to implement the ChartParser and update PlaySession?
