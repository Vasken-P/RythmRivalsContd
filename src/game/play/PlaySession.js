import AudioClock from "../../core/audio/AudioClock.js";
import Conductor from "../../core/audio/Conductor.js";
import { Note } from "../../core/chart/Note.js";
import RhythmEngine from "../../core/engine/RhythmEngine.js";

const LANES = ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY"];
const BPM = 120;
const DURATION = 11;

/**
 * @typedef {object} PlaySessionOptions
 * @property {Note[]} [notes] Notes to use instead of the demo pattern.
 * @property {number} [bpm] Song tempo.
 * @property {AudioBuffer} [audioBuffer] Song audio to play instead of demo audio.
 * @property {number} [audioStartDelay] Seconds from chart start until audio starts.
 * @property {import("@lib/Timer.js").default} [timer] Timer used for delayed audio.
 */

/**
 * Creates a short original metronome track for the playable timing demo.
 * @param {BaseAudioContext} context Audio context.
 * @returns {AudioBuffer} Synthesized track.
 */
function createDemoAudio(context) {
	const buffer = context.createBuffer(
		1,
		context.sampleRate * DURATION,
		context.sampleRate,
	);
	const samples = buffer.getChannelData(0);
	for (let beat = 0; beat < DURATION * 2; beat++) {
		const start = Math.floor((beat * context.sampleRate) / 2);
		for (
			let i = 0;
			i < context.sampleRate * 0.05 && start + i < samples.length;
			i++
		) {
			samples[start + i] =
				0.25 *
				Math.exp(-i / (context.sampleRate * 0.012)) *
				Math.sin(
					(2 * Math.PI * (beat % 4 === 0 ? 880 : 660) * i) / context.sampleRate,
				);
		}
	}
	return buffer;
}

/** A pausable chart timeline that can advance before the audio transport starts. */
class ChartClock {
	/** @param {BaseAudioContext} context Audio context used as the time source. */
	constructor(context) {
		this.context = context;
		this.position = 0;
		this.startedAt = context.currentTime;
		this.paused = false;
	}

	/** @returns {number} Chart position in seconds. */
	get currentTime() {
		return this.paused
			? this.position
			: this.position + this.context.currentTime - this.startedAt;
	}

	/** @returns {void} Freeze chart time at its current position. */
	pause() {
		if (this.paused) return;
		this.position = this.currentTime;
		this.paused = true;
	}

	/** @returns {void} Resume chart time without including paused time. */
	play() {
		if (!this.paused) return;
		this.startedAt = this.context.currentTime;
		this.paused = false;
	}
}

/** Coordinates the audio clock, keyboard events, and note judgement. */
export default class PlaySession {
	/** @type {TimerHandle | null} */
	audioStartTimer = null;

	/** @type {boolean} */
	audioStarted = false;

	/** @type {boolean} */
	disposed = false;

	/** @type {number} */
	audioStartRemaining = 0;

	/** @type {number | null} */
	audioStartDeadline = null;

	/** @type {import("@lib/Timer.js").default | null} */
	timer = null;

	/**
	 * @param {HTMLCanvasElement} canvas Focused game canvas.
	 * @param {GainNode} output Audio output.
	 * @param {PlaySessionOptions | ((paused: boolean) => void)} [options] Session data or legacy pause callback.
	 * @param {(paused: boolean) => void} [onPauseChange] Synchronize presentation immediately.
	 */
	constructor(canvas, output, options = {}, onPauseChange = () => {}) {
		if (typeof options === "function") {
			onPauseChange = options;
			options = {};
		}

		this.canvas = canvas;
		this.onPauseChange = onPauseChange;
		const audioBuffer = options.audioBuffer ?? createDemoAudio(output.context);
		this.clock = new AudioClock(output, audioBuffer);
		this.chartClock = new ChartClock(output.context);
		this.conductor = new Conductor(this.chartClock, options.bpm ?? BPM);
		const notes =
			options.notes ??
			Array.from(
				{ length: 16 },
				(_, index) => new Note(index % 6, 1500 + index * 500),
			);

		this.engine = new RhythmEngine(notes, this.conductor.safeZoneOffset);
		this.paused = false;
		this.timer = options.timer ?? null;
		this.audioStartRemaining = Math.max(0, options.audioStartDelay ?? 0);
		if (this.audioStartRemaining > 0) {
			if (!this.timer) {
				throw new Error("A timer is required to delay audio playback.");
			}
			this.scheduleAudioStart(this.audioStartRemaining);
		} else {
			this.startAudio();
		}
		/** @type {string} */
		this.feedback = this.audioStarted
			? "Hit the notes at the line!"
			: "Chart is starting; music begins at the first note.";
		/** @param {KeyboardEvent} event Key press. */
		this.onKeyDown = (event) => {
			if (event.repeat) return;
			if (event.code === "KeyP" || event.code === "Escape") {
				event.preventDefault();
				if (this.paused && output.context.state !== "running") {
					void (
						/** @type {AudioContext} */ (output.context)
							.resume()
							.catch((error) => {
								this.feedback = `Could not resume audio: ${error.message}`;
								console.error("Could not resume audio:", error);
							})
					);
				}
				this.togglePause();
				return;
			}
			const lane = LANES.indexOf(event.code);
			if (
				lane < 0 ||
				this.paused ||
				this.done ||
				output.context.state !== "running"
			)
				return;
			event.preventDefault();
			const judgement = this.engine.press(lane, this.conductor.songPosition);
			if (judgement) this.feedback = judgement.toUpperCase();
		};
		this.onBlur = () => {
			if (!this.paused && !this.done) this.togglePause();
		};
		canvas.addEventListener("keydown", this.onKeyDown);
		canvas.addEventListener("blur", this.onBlur);
	}

	/**
	 * Schedule the audio to begin after the chart's pre-roll.
	 * @param {number} delay Seconds until audio playback begins.
	 * @returns {void}
	 */
	scheduleAudioStart(delay) {
		if (delay <= 0) {
			this.startAudio();
			return;
		}
		if (!this.timer) {
			throw new Error("A timer is required to delay audio playback.");
		}
		this.audioStartDeadline = this.chartClock.currentTime + delay;
		this.audioStartTimer = this.timer.after(delay, () => this.startAudio());
	}

	/** @returns {void} Start the song once the chart reaches its first note. */
	startAudio() {
		this.audioStartTimer = null;
		if (this.disposed || this.paused || this.audioStarted) return;
		this.clock.play();
		this.audioStarted = true;
		this.audioStartRemaining = 0;
		this.audioStartDeadline = null;
		this.feedback = "Hit the notes at the line!";
	}

	/** @returns {boolean} Whether playback has finished. */
	get done() {
		return this.clock.currentTime >= this.clock.buffer.duration;
	}

	/** @returns {void} Freeze or resume both song and gameplay. */
	togglePause() {
		if (this.done) return;
		this.paused = !this.paused;
		if (this.paused) {
			this.chartClock.pause();
			if (this.audioStarted) this.clock.pause();
			if (this.audioStartTimer) {
				this.audioStartTimer.cancel();
				this.audioStartTimer = null;
				this.audioStartRemaining = Math.max(
					0,
					(this.audioStartDeadline ?? this.chartClock.currentTime) -
						this.chartClock.currentTime,
				);
				this.audioStartDeadline = null;
			}
		} else {
			this.chartClock.play();
			if (this.audioStarted) this.clock.play();
			else this.scheduleAudioStart(this.audioStartRemaining);
		}
		this.onPauseChange(this.paused);
	}

	/**
	 * Advance misses using the chart clock, never accumulated frame delta.
	 * @returns {void}
	 */
	update() {
		if (!this.paused) this.engine.update(this.conductor.songPosition);
	}

	/** @returns {void} Remove session listeners and stop playback. */
	dispose() {
		this.disposed = true;
		this.audioStartTimer?.cancel();
		this.audioStartTimer = null;
		this.chartClock.pause();
		this.canvas.removeEventListener("keydown", this.onKeyDown);
		this.canvas.removeEventListener("blur", this.onBlur);
		this.clock.pause();
	}
}
