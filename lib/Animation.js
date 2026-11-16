import Timer from "./Timer.js";

/**
 * Advances through a sequence of values at a fixed interval.
 *
 * @template T Frame value type.
 */
export default class Animation {
	/** @type {readonly T[]} */
	frames;

	/** @type {number} */
	interval;

	/** @type {number} */
	cycles;

	/** @type {Timer} */
	timer;

	/** @type {number} */
	currentFrame = 0;

	/** @type {number} */
	timesPlayed = 0;

	/** @type {boolean} */
	isPaused = false;

	/**
	 * @param {readonly T[]} frames Values to return one at a time.
	 * @param {number} [interval=0] Seconds between frames; zero disables automatic advancement.
	 * @param {number} [cycles=0] Number of complete loops before stopping; zero loops forever.
	 */
	constructor(frames, interval = 0, cycles = 0) {
		if (frames.length === 0) {
			throw new Error("An animation needs at least one frame.");
		}

		this.frames = frames;
		this.interval = interval;
		this.cycles = cycles;
		this.timer = new Timer();

		if (this.interval > 0 && this.frames.length > 1) {
			this.startTimer();
		}
	}

	/**
	 * Advances this animation's private timer.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.isPaused || this.frames.length === 1 || this.interval === 0) {
			return;
		}

		this.timer.update(dt);
	}

	/**
	 * Starts the repeating task that advances this animation.
	 *
	 * @returns {void}
	 */
	startTimer() {
		this.timer.every(this.interval, () => this.nextFrame());
	}

	/**
	 * Returns the value at the active frame.
	 *
	 * @returns {T} Active frame value.
	 */
	getCurrentFrame() {
		return this.frames[this.currentFrame];
	}

	/**
	 * Chooses a frame by its position in the animation.
	 *
	 * @param {number} frameIndex Index to make active.
	 * @returns {void}
	 */
	setCurrentFrame(frameIndex) {
		if (frameIndex >= 0 && frameIndex < this.frames.length) {
			this.currentFrame = frameIndex;
		}
	}

	/**
	 * Restarts this animation from its first frame.
	 *
	 * @returns {void}
	 */
	refresh() {
		this.currentFrame = 0;
		this.timesPlayed = 0;
		this.timer.cancelAll();

		if (this.interval > 0 && this.frames.length > 1) {
			this.startTimer();
		}
	}

	/**
	 * Returns whether this finite animation has completed all cycles.
	 *
	 * @returns {boolean} Whether the requested cycles have completed.
	 */
	isDone() {
		return this.cycles > 0 && this.timesPlayed >= this.cycles;
	}

	/**
	 * Returns whether the active frame is in the latter half of this animation.
	 *
	 * @returns {boolean} Whether the animation has reached its halfway point.
	 */
	isHalfwayDone() {
		return this.currentFrame >= this.frames.length / 2;
	}

	/**
	 * Stops automatic advancement without resetting the active frame.
	 *
	 * @returns {void}
	 */
	pause() {
		this.isPaused = true;
	}

	/**
	 * Allows automatic advancement after a pause.
	 *
	 * @returns {void}
	 */
	resume() {
		this.isPaused = false;
	}

	/**
	 * Moves to the next frame, respecting the configured cycle limit.
	 *
	 * @returns {T} Active frame value after advancing.
	 */
	nextFrame() {
		if (this.isDone()) {
			return this.getCurrentFrame();
		}

		this.currentFrame = (this.currentFrame + 1) % this.frames.length;

		if (this.currentFrame === 0) {
			this.timesPlayed += 1;

			if (this.isDone()) {
				this.currentFrame = this.frames.length - 1;
			}
		}

		return this.getCurrentFrame();
	}
}
