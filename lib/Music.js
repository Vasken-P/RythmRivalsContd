import Sounds from "./Sounds.js";

/**
 * Plays one looping track at a time, so callers only name the track they want
 * and don't need to know what was playing before it.
 *
 * A track is one sound. It plays from the start, and when it reaches loopEnd,
 * it jumps back to loopStart, so an intro plays once and the rest repeats.
 * Web Audio makes that jump on the exact sample.
 *
 * A track asked for before the player's first click or key press starts on
 * it. Pausing or muting stops the track and remembers where it was, so
 * resuming picks it back up from there.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/loopStart
 */
export default class Music {
	/** @type {MusicTrack | null} */
	current = null;

	isMuted = false;

	/** Whether something like a jingle has paused the track. */
	isPaused = false;

	/** Seconds into the track to start from, the next time it starts. */
	offset = 0;

	/** @type {AudioBufferSourceNode | null} */
	source = null;

	/** Context time when the playing track would have been at 0 s. */
	startedAt = 0;

	/**
	 * @param {Sounds} sounds Sounds holding the tracks.
	 */
	constructor(sounds) {
		this.sounds = sounds;

		const startOnFirstInput = () => {
			window.removeEventListener("pointerdown", startOnFirstInput);
			window.removeEventListener("keydown", startOnFirstInput);
			this.update();
		};

		window.addEventListener("pointerdown", startOnFirstInput);
		window.addEventListener("keydown", startOnFirstInput);
	}

	/**
	 * Switches track. Asking for the track that's playing leaves it running, so
	 * this is safe to call every frame.
	 *
	 * @param {MusicTrack} track Track to play.
	 * @param {number} [offset=0] Seconds into the track to start from.
	 * @returns {void}
	 */
	play(track, offset = 0) {
		if (track === this.current) {
			return;
		}

		this.stopSource();
		this.current = track;
		this.offset = offset;
		this.update();
	}

	/**
	 * Stops the track. Playing it again starts it from the top.
	 *
	 * @returns {void}
	 */
	stop() {
		this.stopSource();
		this.current = null;
	}

	/**
	 * @returns {void}
	 */
	pause() {
		this.isPaused = true;
		this.update();
	}

	/**
	 * @returns {void}
	 */
	resume() {
		this.isPaused = false;
		this.update();
	}

	/**
	 * Silences the music or brings it back. A track asked for while muted
	 * starts when the music is unmuted.
	 *
	 * @param {boolean} isMuted Whether the music should be silent.
	 * @returns {void}
	 */
	setMuted(isMuted) {
		this.isMuted = isMuted;
		this.update();
	}

	/**
	 * Interrupts the track with a short piece, then picks it back up.
	 *
	 * @param {string} name Sound identifier.
	 * @returns {Promise<void>} Resolves when the track has resumed.
	 */
	async playJingle(name) {
		if (this.isMuted) {
			return;
		}

		this.pause();

		await this.sounds.playAsync(name);

		this.resume();
	}

	/**
	 * Starts the current track if it should be heard and isn't yet, or stops it
	 * if it shouldn't be, remembering where it got to.
	 *
	 * @returns {void}
	 */
	update() {
		const shouldPlay = this.current && !this.isMuted && !this.isPaused;

		if (shouldPlay && !this.source) {
			this.startSource();
		} else if (!shouldPlay && this.source) {
			this.offset = this.getTime() ?? 0;
			this.stopSource();
		}
	}

	/**
	 * Plays the current track from `offset`, looping between its loop points.
	 * If its file is still loading, this tries again once it has.
	 *
	 * @returns {void}
	 */
	startSource() {
		const track = this.current;
		const output = this.sounds.getOutput();

		if (!track || !output) {
			return;
		}

		const sound = this.sounds.get(track.sound);
		const { buffer } = sound;

		if (!buffer) {
			void sound.loaded.then(() => {
				if (sound.buffer) {
					this.update();
				}
			});

			return;
		}

		const { context } = output;
		const source = context.createBufferSource();
		const volume = context.createGain();

		volume.gain.value = sound.volume;
		source.buffer = buffer;
		source.loop = true;
		source.loopStart = track.loopStart ?? 0;
		source.loopEnd = track.loopEnd ?? buffer.duration;
		source.connect(volume).connect(output);
		source.start(0, this.offset);

		this.source = source;
		this.startedAt = context.currentTime - this.offset;
	}

	/**
	 * @returns {void}
	 */
	stopSource() {
		this.source?.stop();
		this.source = null;
	}

	/**
	 * @returns {number | null} Seconds into the track being heard, or null if
	 * nothing is playing.
	 */
	getTime() {
		const { source } = this;

		if (!source) {
			return null;
		}

		const played = source.context.currentTime - this.startedAt;
		const { loopStart, loopEnd } = source;

		if (played < loopEnd) {
			return played;
		}

		return loopStart + ((played - loopEnd) % (loopEnd - loopStart));
	}
}
