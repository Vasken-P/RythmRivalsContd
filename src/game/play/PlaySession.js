import AudioClock from "../../core/audio/AudioClock.js";
import Conductor from "../../core/audio/Conductor.js";
import { Note } from "../../core/chart/Chart.js";
import RhythmEngine from "../../core/engine/RhythmEngine.js";

const LANES = ["KeyA", "KeyS", "KeyD", "KeyF"];
const BPM = 120;
const DURATION = 11;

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

/** Coordinates the audio clock, keyboard events, and note judgement. */
export default class PlaySession {
	/**
	 * @param {HTMLCanvasElement} canvas Focused game canvas.
	 * @param {GainNode} output Audio output.
	 * @param {(paused: boolean) => void} [onPauseChange] Synchronize presentation immediately.
	 */
	constructor(canvas, output, onPauseChange = () => {}) {
		this.canvas = canvas;
		this.onPauseChange = onPauseChange;
		this.clock = new AudioClock(output, createDemoAudio(output.context));
		this.conductor = new Conductor(this.clock, BPM);
		this.engine = new RhythmEngine(
			Array.from(
				{ length: 16 },
				(_, index) => new Note(index % 4, 1500 + index * 500),
			),
			this.conductor.safeZoneOffset,
		);
		this.paused = false;
		/** @type {string} */
		this.feedback = "Hit the notes at the line!";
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
		this.clock.play();
	}

	/** @returns {boolean} Whether playback has finished. */
	get done() {
		return this.clock.currentTime >= this.clock.buffer.duration;
	}

	/** @returns {void} Freeze or resume both song and gameplay. */
	togglePause() {
		if (this.done) return;
		this.paused = !this.paused;
		if (this.paused) this.clock.pause();
		else this.clock.play();
		this.onPauseChange(this.paused);
	}

	/**
	 * Advance misses using audio time, never accumulated frame delta.
	 * @returns {void}
	 */
	update() {
		if (!this.paused) this.engine.update(this.conductor.songPosition);
	}

	/** @returns {void} Remove session listeners and stop playback. */
	dispose() {
		this.canvas.removeEventListener("keydown", this.onKeyDown);
		this.canvas.removeEventListener("blur", this.onBlur);
		this.clock.pause();
	}
}
