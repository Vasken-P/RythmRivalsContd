/** A non-looping Web Audio buffer transport whose clock stops when paused. */
export default class AudioClock {
	/**
	 * @param {GainNode} output Audio output shared with the game.
	 * @param {AudioBuffer} buffer Audio to play.
	 */
	constructor(output, buffer) {
		this.output = output;
		this.buffer = buffer;
		this.position = 0;
		this.startedAt = 0;
		/** @type {AudioBufferSourceNode | null} */
		this.source = null;
	}

	/** @returns {number} Playback position in seconds. */
	get currentTime() {
		return this.source
			? Math.min(
					this.buffer.duration,
					this.position + this.output.context.currentTime - this.startedAt,
				)
			: this.position;
	}

	/** @returns {void} Start or resume playback from the current position. */
	play() {
		if (this.source || this.position >= this.buffer.duration) return;
		const source = this.output.context.createBufferSource();
		source.buffer = this.buffer;
		source.connect(this.output);
		this.startedAt = this.output.context.currentTime;
		source.start(0, this.position);
		this.source = source;
	}

	/** @returns {void} Stop playback while retaining its position. */
	pause() {
		if (!this.source) return;
		this.position = this.currentTime;
		this.source.stop();
		this.source.disconnect();
		this.source = null;
	}
}
