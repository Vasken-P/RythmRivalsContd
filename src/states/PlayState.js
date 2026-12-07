import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { songDefinitions } from "@src/config/songs.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, DEBUG_TOGGLE_KEY } from "@src/config.js";
import ChartParser from "@src/core/chart/ChartParser.js";
import { ImageName, StateName } from "@src/enums.js";
import PlaySession from "@src/game/play/PlaySession.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "@src/game/ui/ScreenBackground.js";
import { drawHint, drawText } from "@src/game/ui/UiStyle.js";

const LANE_LABELS = ["Q", "W", "E", "R", "T", "Y", "U", "I"];
const LANE_COLORS = [
	"#ff0000",
	"#ff7f00",
	"#ffff00",
	"#00c853",
	"#0066ff",
	"#4b0082",
	"#8f00ff",
	"#a6a6a6",
];
const LANE_WIDTH = 52;
const TARGET_Y = 280;
const NOTE_TRAVEL_TIME = 1500;

/**
 * @typedef {object} SongSelection
 * @property {string} songId ID from the song catalog.
 */

/**
 * @param {unknown} props Transition data.
 * @returns {props is SongSelection} Whether the transition contains a full song selection.
 */
function isSongSelection(props) {
	return (
		typeof props === "object" &&
		props !== null &&
		"songId" in props &&
		typeof props.songId === "string" &&
		props.songId.length > 0
	);
}

/**
 * @param {unknown} props Transition data.
 * @returns {boolean} Whether a partial song selection was supplied.
 */
function hasSongSelection(props) {
	return (
		typeof props === "object" &&
		props !== null &&
		("songId" in props || "chartPath" in props || "audioPath" in props)
	);
}

/**
 * Runs a chart-driven rhythm session or the built-in timing demo.
 *
 * @extends {State<unknown>}
 */
export default class PlayState extends State {
	/** @type {PlaySession | null} */
	session = null;

	/** @type {string | null} */
	error = null;

	/** @type {boolean} */
	loading = false;

	/** @type {GainNode | null} */
	output = null;

	/** @type {number} */
	loadGeneration = 0;

	/** @type {string | null} */
	difficulty = null;

	/** @type {number} */
	laneCount = LANE_LABELS.length;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.loadGeneration++;
		this.session = null;
		this.loading = false;
		this.error = null;
		this.difficulty = null;
		this.laneCount = LANE_LABELS.length;
		this.output = this.game.sounds.getOutput();

		if (!this.output) {
			this.error = "Audio unavailable. Return to title and try again.";
			return;
		}

		if (isSongSelection(props)) {
			const song = songDefinitions[props.songId];
			if (!song) {
				this.error = `Song "${props.songId}" is not configured. Return to title and try again.`;
				return;
			}
			this.loading = true;
			void this.loadSong(this.output, song, this.loadGeneration);
			return;
		}

		if (hasSongSelection(props)) {
			this.error = "Song selection is invalid. Return to title and try again.";
			return;
		}

		this.startSession(this.output, {});
	}

	/** @returns {void} */
	exit() {
		this.loadGeneration++;
		this.session?.dispose();
		this.session = null;
		this.output = null;
		this.loading = false;
		this.difficulty = null;
		this.laneCount = LANE_LABELS.length;
		this.game.animationsPaused = false;
		super.exit();
	}

	/**
	 * Loads the selected chart and audio, then starts gameplay once both are ready.
	 * @param {GainNode} output Shared audio output.
	 * @param {import("@src/config/songs.js").SongDefinition} song Selected song configuration.
	 * @param {number} generation Current state-entry generation.
	 * @returns {Promise<void>}
	 */
	async loadSong(output, song, generation) {
		try {
			const [chartResponse, audioResponse] = await Promise.all([
				fetch(song.chartPath),
				fetch(song.audioPath),
			]);
			if (!chartResponse.ok) {
				throw new Error(
					`Chart request failed (${chartResponse.status} ${chartResponse.statusText}).`,
				);
			}
			if (!audioResponse.ok) {
				throw new Error(
					`Audio request failed (${audioResponse.status} ${audioResponse.statusText}).`,
				);
			}

			const [chartText, audioData] = await Promise.all([
				chartResponse.text(),
				audioResponse.arrayBuffer(),
			]);
			const chart = ChartParser.parse(chartText, song.difficulty);
			const audioBuffer = await output.context.decodeAudioData(audioData);

			if (generation !== this.loadGeneration) return;
			const firstNoteTime = (chart.notes[0]?.strumTime ?? 0) / 1000;
			this.difficulty = song.difficulty.replace(/Single$/, "");
			this.laneCount = chart.maxLane + 1;
			this.startSession(output, {
				notes: chart.notes,
				bpm: chart.bpm,
				audioBuffer,
				audioStartDelay: firstNoteTime + (song.audioStartOffset ?? 0),
				timer: this.game.timer,
			});
		} catch (error) {
			if (generation !== this.loadGeneration) return;
			this.loading = false;
			this.error =
				error instanceof Error
					? `Could not load song: ${error.message}`
					: "Could not load song. Check the chart and audio files.";
			console.error("Could not load selected song:", error);
		}
	}

	/**
	 * Creates a session from the prepared song data or demo defaults.
	 * @param {GainNode} output Shared audio output.
	 * @param {{ notes?: import("@src/core/chart/Note.js").Note[], bpm?: number, audioBuffer?: AudioBuffer, audioStartDelay?: number, timer?: import("@lib/Timer.js").default }} options Prepared gameplay data.
	 * @returns {void}
	 */
	startSession(output, options) {
		this.session = new PlaySession(
			this.game.canvas.element,
			output,
			options,
			(paused) => {
				this.game.animationsPaused = paused;
			},
		);
		this.loading = false;
		this.error = null;
	}

	/** @param {number} _dt Elapsed seconds. @returns {void} */
	update(_dt) {
		const { debug, input, transitions } = this.game;
		if (input.isKeyPressed(DEBUG_TOGGLE_KEY)) {
			debug.setVisible(!debug.isVisible);
		}

		if (
			this.error &&
			(input.isKeyPressed(Input.KEYS.ESCAPE) ||
				input.isKeyPressed(Input.KEYS.ENTER))
		) {
			transitions.change(StateName.TitleScreen, "back");
			return;
		}

		if (!this.session) return;
		this.session.update();
		if (this.session.done) {
			transitions.change(StateName.GameOver, "forward", {
				score: this.session.engine.score,
				misses: this.session.engine.misses,
			});
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. @returns {void} */
	render(context) {
		const songTime = Math.max(
			0,
			(this.session?.conductor.songPosition ?? 0) / 1000,
		);
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.Menu,
			songTime,
			true,
		);
		renderSunlight(context, this.game.images, songTime);

		if (!this.session) {
			if (this.error) {
				drawText(context, this.error, 24, CANVAS_HEIGHT / 2, 8, "#fff4d6");
				drawHint(context, "ENTER OR ESCAPE  RETURN TO TITLE");
			} else {
				drawText(
					context,
					this.loading ? "LOADING SONG..." : "PREPARING AUDIO...",
					40,
					CANVAS_HEIGHT / 2,
					16,
					"#fff4d6",
				);
			}
			return;
		}

		const session = this.session;
		const laneLeft = (CANVAS_WIDTH - LANE_WIDTH * this.laneCount) / 2;
		if (this.difficulty) {
			drawText(
				context,
				`DIFFICULTY: ${this.difficulty.toUpperCase()}`,
				12,
				12,
				8,
				"#fff4d6",
			);
		}
		drawText(
			context,
			`Score: ${session.engine.score}    Combo: ${session.engine.combo}    Misses: ${session.engine.misses}`,
			12,
			30,
			16,
			"#fff4d6",
		);

		context.fillStyle = "rgba(0, 0, 0, 0.82)";
		context.fillRect(
			laneLeft,
			39,
			LANE_WIDTH * this.laneCount,
			TARGET_Y + 31 - 39,
		);
		for (let lane = 0; lane < this.laneCount; lane++) {
			const x = laneLeft + lane * LANE_WIDTH;
			context.strokeStyle = "#555";
			context.strokeRect(x, 39, LANE_WIDTH, TARGET_Y + 31 - 39);
			drawText(
				context,
				LANE_LABELS[lane],
				Math.round(x + LANE_WIDTH / 2 - 5),
				307,
				16,
				"#fff4d6",
			);
		}

		context.save();
		context.globalAlpha = 0.5;
		for (let lane = 0; lane < this.laneCount; lane++) {
			context.fillStyle = LANE_COLORS[lane];
			context.fillRect(
				laneLeft + lane * LANE_WIDTH + 6,
				TARGET_Y - 8,
				LANE_WIDTH - 12,
				16,
			);
		}
		context.restore();

		context.fillStyle = "#ffffff";
		context.fillRect(laneLeft, TARGET_Y - 2, LANE_WIDTH * this.laneCount, 4);
		for (const note of session.engine.notes) {
			if (note.status !== "pending") continue;
			const y =
				TARGET_Y -
				((note.strumTime - session.conductor.songPosition) / NOTE_TRAVEL_TIME) *
					(TARGET_Y - 45);
			if (y < 45 || y > TARGET_Y + 25) continue;

			context.fillStyle = LANE_COLORS[note.lane] ?? "#ffffff";
			context.beginPath();
			context.roundRect(
				laneLeft + note.lane * LANE_WIDTH + 8,
				Math.round(y - 6),
				LANE_WIDTH - 16,
				12,
				4,
			);
			context.fill();
		}

		const feedback = session.paused
			? "PAUSED - P OR ESCAPE TO RESUME"
			: session.feedback;
		drawHint(context, `${feedback}    SHIFT+F FULLSCREEN`);
		if (session.clock.output.context.state !== "running") {
			drawText(
				context,
				"Audio is suspended; pause and resume to retry.",
				40,
				65,
				8,
				"#fff4d6",
			);
		}
	}
}
