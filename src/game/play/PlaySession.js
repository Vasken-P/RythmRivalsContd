import AudioClock from "../../core/audio/AudioClock.js";
import Conductor from "../../core/audio/Conductor.js";
import { Note } from "../../core/chart/Note.js";
import RhythmEngine, {
	NOTE_MISS_DAMAGE,
} from "../../core/engine/RhythmEngine.js";
import { getLaneBindings } from "../../core/input/LaneInput.js";
import BossBattle from "./BossBattle.js";

const BPM = 120;
const DURATION = 11;
const INPUT_GRACE = 100;
const BOSS_MISS_DAMAGE = 50;

/**
 * @typedef {object} PlaySessionOptions
 * @property {Note[]} [notes] Notes to use instead of the demo pattern.
 * @property {number} [bpm] Song tempo.
 * @property {AudioBuffer} [audioBuffer] Song audio to play instead of demo audio.
 * @property {number} [audioStartDelay] Seconds from chart start until audio starts; negative values wait before the chart starts.
 * @property {import("@lib/Timer.js").default} [timer] Timer used for delayed audio.
 * @property {(judgement: "perfect" | "good") => void} [onHit] Successful-hit sound callback.
 * @property {number} [countdown] Seconds before starting or resuming playback.
 * @property {string[]} [lanes] Physical key codes for the note lanes.
 * @property {boolean} [boss] Enable the Good Kid battle.
 * @property {boolean} [allowPause] Whether local pause input is enabled.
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

	/** @type {TimerHandle | null} */
	chartStartTimer = null;

	/** @type {boolean} */
	audioStarted = false;

	/** @type {boolean} */
	chartStarted = false;

	/** @type {boolean} */
	disposed = false;

	/** @type {number} */
	audioStartRemaining = 0;

	/** @type {number} */
	chartStartRemaining = 0;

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
		this.onHit = options.onHit;
		this.allowPause = options.allowPause ?? true;
		this.lanes = options.lanes ?? getLaneBindings();
		this.countdownDuration = options.countdown ?? 0;
		this.countdown = this.countdownDuration;
		const audioBuffer = options.audioBuffer ?? createDemoAudio(output.context);
		this.clock = new AudioClock(output, audioBuffer);
		this.chartClock = new ChartClock(output.context);
		this.conductor = new Conductor(this.chartClock, options.bpm ?? BPM);
		const notes =
			options.notes ??
			Array.from(
				{ length: 16 },
				(_, index) => new Note(index % 8, 1500 + index * 500),
			);

		this.engine = new RhythmEngine(
			notes,
			this.conductor.safeZoneOffset,
			options.bpm ?? BPM,
		);
		this.boss = options.boss
			? new BossBattle(notes, this.conductor.safeZoneOffset)
			: null;
		this.lastNoteTime = notes.reduce(
			(latest, note) => Math.max(latest, note.strumTime + note.duration),
			0,
		);
		/** @type {Set<number>} */
		this.heldLanes = new Set();
		/** @type {({ time: number, judgement: "perfect" | "good" } | null)[]} */
		this.recentHits = Array.from({ length: this.lanes.length }, () => null);
		this.paused = false;
		this.timer = options.timer ?? null;
		const audioStartDelay = options.audioStartDelay ?? 0;
		this.bossEndTime = Math.max(
			this.lastNoteTime + this.conductor.safeZoneOffset + INPUT_GRACE,
			(audioBuffer.duration + audioStartDelay) * 1000,
		);
		this.audioStartRemaining = Math.max(0, audioStartDelay);
		this.chartStartRemaining = Math.max(0, -audioStartDelay);
		if (
			(this.chartStartRemaining > 0 || this.audioStartRemaining > 0) &&
			!this.timer
		) {
			throw new Error("A timer is required to delay playback.");
		}
		if (this.countdown > 0) {
			this.chartClock.pause();
			this.onPauseChange(true);
		} else {
			this.beginPlayback();
		}
		/** @type {string} */
		this.feedback = this.chartStarted
			? "Hit the notes at the line!"
			: "Chart is starting...";
		/** @param {KeyboardEvent} event Key press. */
		this.onKeyDown = (event) => {
			if (event.repeat) return;
			if (event.code === "KeyP" || event.code === "Escape") {
				event.preventDefault();
				if (!this.allowPause) return;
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
			const lane = this.lanes.indexOf(event.code);
			if (event.code === "Space" && this.boss) event.preventDefault();
			if (lane >= 0) {
				event.preventDefault();
				this.heldLanes.add(lane);
			}
			if (
				this.paused ||
				this.countdown > 0 ||
				!this.chartStarted ||
				this.done ||
				output.context.state !== "running"
			)
				return;
			const time = this.eventSongPosition(event);
			this.updateBoss(time);
			if (event.code === "Space" && this.boss) {
				if (this.engine.health > 0 && this.boss.press(time)) {
					this.feedback =
						this.boss.impact?.count === 5 ? "CHAIN COMPLETE!" : "COUNTER!";
					this.onHit?.("good");
				}
			}
			if (lane < 0 || this.engine.health <= 0) return;
			const judgement = this.engine.press(lane, time, event.shiftKey);
			if (judgement) {
				const chainStarted = this.boss?.startChain(time) ?? false;
				this.feedback = chainStarted
					? "BOUNCE CHAIN! PRESS SPACE!"
					: judgement.toUpperCase();
				this.recentHits[lane] = {
					time: this.conductor.songPosition,
					judgement,
				};
				this.onHit?.(judgement);
			}
		};
		/** @param {KeyboardEvent} event Key release. */
		this.onKeyUp = (event) => {
			const lane = this.lanes.indexOf(event.code);
			if (lane < 0) return;
			this.heldLanes.delete(lane);
			if (
				!this.paused &&
				this.countdown === 0 &&
				this.chartStarted &&
				!this.done
			) {
				this.engine.release(lane, this.eventSongPosition(event));
			}
		};
		this.onBlur = () => {
			this.heldLanes.clear();
			if (this.allowPause && !this.paused && !this.done) this.togglePause();
		};
		canvas.addEventListener("keydown", this.onKeyDown);
		canvas.addEventListener("keyup", this.onKeyUp);
		canvas.addEventListener("blur", this.onBlur);
	}

	/** @param {number} [timerFrame] Current frame, which the shared timer will still advance. @returns {void} Start or resume the frozen transports. */
	beginPlayback(timerFrame = 0) {
		if (this.chartStarted) {
			for (let lane = 0; lane < this.lanes.length; lane++) {
				if (this.heldLanes.has(lane))
					this.engine.hold(lane, this.conductor.songPosition);
				else this.engine.release(lane, this.conductor.songPosition);
			}
			this.chartClock.play();
		} else if (this.chartStartRemaining > 0) {
			if (!this.timer) {
				throw new Error("A timer is required to delay chart playback.");
			}
			this.chartClock.pause();
			this.chartStartRemaining += timerFrame;
			this.scheduleChartStart(this.chartStartRemaining);
		} else {
			this.startChart();
		}
		if (this.audioStarted) this.clock.play();
		else if (this.audioStartRemaining > 0) {
			this.scheduleAudioStart(this.audioStartRemaining, timerFrame);
		} else {
			this.startAudio();
		}
	}

	/**
	 * Map the browser's event timestamp onto the running chart clock.
	 * @param {KeyboardEvent} event Keyboard event.
	 * @returns {number} Song position when the event occurred, in milliseconds.
	 */
	eventSongPosition(event) {
		const age = performance.now() - event.timeStamp;
		const elapsed = Math.max(
			0,
			(this.chartClock.context.currentTime - this.chartClock.startedAt) * 1000,
		);
		const adjustment =
			Number.isFinite(age) && age > 2 ? Math.min(age, INPUT_GRACE, elapsed) : 0;
		return this.conductor.songPosition - adjustment;
	}

	/**
	 * Schedule the audio to begin after the chart's pre-roll.
	 * @param {number} delay Seconds until audio playback begins.
	 * @param {number} [timerFrame] Current frame to exclude from the delay.
	 * @returns {void}
	 */
	scheduleAudioStart(delay, timerFrame = 0) {
		if (delay <= 0) {
			this.startAudio();
			return;
		}
		if (!this.timer) {
			throw new Error("A timer is required to delay audio playback.");
		}
		this.audioStartDeadline = this.chartClock.currentTime + delay;
		this.audioStartTimer = this.timer.after(delay + timerFrame, () =>
			this.startAudio(),
		);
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

	/**
	 * Schedule the chart clock to begin after its pre-roll.
	 * @param {number} delay Seconds until the chart starts.
	 * @returns {void}
	 */
	scheduleChartStart(delay) {
		if (delay <= 0) {
			this.startChart();
			return;
		}
		if (!this.timer) {
			throw new Error("A timer is required to delay chart playback.");
		}
		this.chartStartTimer = this.timer.after(delay, () => this.startChart());
	}

	/** @returns {void} Start the chart timeline. */
	startChart() {
		this.chartStartTimer = null;
		if (this.disposed || this.paused || this.chartStarted) return;
		this.chartClock.play();
		this.chartStarted = true;
		this.chartStartRemaining = 0;
		for (const lane of this.heldLanes) {
			this.engine.hold(lane, this.conductor.songPosition);
		}
		this.feedback = "Hit the notes at the line!";
	}

	/** @returns {boolean} Whether playback has finished. */
	get done() {
		return (
			this.chartStarted &&
			(this.engine.health <= 0 ||
				(this.clock.currentTime >= this.clock.buffer.duration &&
					this.conductor.songPosition >=
						this.lastNoteTime + this.conductor.safeZoneOffset + INPUT_GRACE))
		);
	}

	/** @returns {void} Freeze or resume both song and gameplay. */
	togglePause() {
		if (this.done) return;
		this.paused = !this.paused;
		if (this.paused) {
			if (this.chartStarted && this.countdown === 0)
				this.engine.update(this.conductor.songPosition);
			if (this.chartStarted && this.countdown === 0)
				this.updateBoss(this.conductor.songPosition, INPUT_GRACE);
			this.chartClock.pause();
			if (this.audioStarted) this.clock.pause();
			if (this.chartStartTimer) {
				this.chartStartRemaining = Math.max(
					0,
					this.chartStartRemaining - this.chartStartTimer.totalTime,
				);
				this.chartStartTimer.cancel();
				this.chartStartTimer = null;
			}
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
			this.countdown = this.countdownDuration;
			if (this.countdown === 0) this.beginPlayback();
		}
		this.onPauseChange(this.paused || this.countdown > 0);
	}

	/**
	 * Advance misses using the chart clock, never accumulated frame delta.
	 * @param {number} [dt] Elapsed seconds.
	 * @returns {void}
	 */
	update(dt = 0) {
		if (
			!this.paused &&
			this.countdown > 0 &&
			this.clock.output.context.state === "running"
		) {
			this.countdown = Math.max(0, this.countdown - Math.max(0, dt));
			if (this.countdown === 0) {
				this.beginPlayback(dt);
				this.onPauseChange(false);
			}
			return;
		}
		if (!this.paused && this.chartStarted) {
			if (this.engine.health > 0)
				this.engine.update(this.conductor.songPosition, INPUT_GRACE);
			this.updateBoss(this.conductor.songPosition, INPUT_GRACE);
		}
	}

	/**
	 * Advance the boss and apply its missed-attack penalty.
	 * @param {number} time Song time in milliseconds.
	 * @param {number} [grace=0] Allowance for delayed input.
	 * @returns {void}
	 */
	updateBoss(time, grace = 0) {
		const missed = this.boss?.update(time, this.bossEndTime, grace);
		if (missed && this.engine.health > 0) {
			// The engine already charged the regular penalty for a missed chart note.
			this.engine.health = Math.max(
				0,
				this.engine.health -
					(missed === "special"
						? BOSS_MISS_DAMAGE - NOTE_MISS_DAMAGE
						: BOSS_MISS_DAMAGE),
			);
			this.engine.combo = 0;
			if (missed === "bounce") this.engine.misses++;
			this.feedback = "BOSS ATTACK MISSED!";
		}
	}

	/** @returns {void} Remove session listeners and stop playback. */
	dispose() {
		this.disposed = true;
		this.audioStartTimer?.cancel();
		this.chartStartTimer?.cancel();
		this.audioStartTimer = null;
		this.chartStartTimer = null;
		this.chartClock.pause();
		this.canvas.removeEventListener("keydown", this.onKeyDown);
		this.canvas.removeEventListener("keyup", this.onKeyUp);
		this.canvas.removeEventListener("blur", this.onBlur);
		this.clock.pause();
	}
}
