/**
 * Plays sounds by name through the Web Audio API. Each file is decoded once,
 * and every play starts a new copy of it, so a sound can overlap itself
 * without keeping an audio element for each copy. A looping sound only ever
 * plays one copy, so asking for it every frame keeps the one going.
 *
 * Browsers won't play anything until the player clicks or presses a key, so a
 * sound asked for before then is skipped.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
 */
export default class Sounds {
	/**
	 * @type {Record<string, LoadedSound>}
	 * @readonly
	 */
	sounds = {};

	/**
	 * Every sound plays into this. It's made on the player's first input,
	 * since browsers warn about audio started before then.
	 *
	 * @type {GainNode | null}
	 */
	output = null;

	/** Master gain applied to music and effects. */
	masterVolume = 1;

	/** Decodes files before audio is allowed, which a playing context can't. */
	decoder = new OfflineAudioContext(2, 1, 48000);

	constructor() {
		// Some browsers only start audio from inside the player's input, so the
		// output is made then, rather than on the first sound after it.
		const startOnFirstInput = () => {
			window.removeEventListener("pointerdown", startOnFirstInput);
			window.removeEventListener("keydown", startOnFirstInput);
			this.getOutput();
		};

		window.addEventListener("pointerdown", startOnFirstInput);
		window.addEventListener("keydown", startOnFirstInput);
	}

	/**
	 * Starts fetching and decoding every file.
	 *
	 * @param {readonly SoundDefinition[]} soundDefinitions
	 * @returns {void}
	 */
	load(soundDefinitions) {
		for (const {
			name,
			path,
			size = Number.POSITIVE_INFINITY,
			volume,
			loop = false,
		} of soundDefinitions) {
			/** @type {LoadedSound} */
			const sound = {
				buffer: null,
				loaded: Promise.resolve(),
				playing: new Set(),
				size: loop ? 1 : size,
				volume,
				loop,
			};

			sound.loaded = this.decode(path).then(
				(buffer) => {
					sound.buffer = buffer;
				},
				(error) => {
					console.warn(`Couldn't load ${path}:`, error);
				},
			);
			this.sounds[name] = sound;
		}
	}

	/**
	 * @param {string} path URL of an audio file.
	 * @returns {Promise<AudioBuffer>} The file, decoded.
	 */
	async decode(path) {
		const response = await fetch(path);

		return this.decoder.decodeAudioData(await response.arrayBuffer());
	}

	/**
	 * @returns {GainNode | null} Where every sound plays into, or null if the
	 * player hasn't clicked or pressed anything yet.
	 */
	getOutput() {
		if (!navigator.userActivation.hasBeenActive) {
			return null;
		}

		if (!this.output) {
			const context = new AudioContext();

			this.output = context.createGain();
			this.output.gain.value = this.masterVolume;
			this.output.connect(context.destination);
		}

		if (this.output.context.state === "suspended") {
			void (/** @type {AudioContext} */ (this.output.context).resume());
		}

		return this.output;
	}

	/**
	 * Set the shared output gain for all music and sound effects.
	 *
	 * @param {number} volume Master volume from 0 to 1.
	 * @returns {void}
	 */
	setMasterVolume(volume) {
		if (!Number.isFinite(volume)) {
			throw new TypeError("Master volume must be a finite number.");
		}
		this.masterVolume = Math.max(0, Math.min(1, volume));
		if (this.output) this.output.gain.value = this.masterVolume;
	}

	/**
	 * @param {string} name
	 * @returns {LoadedSound}
	 */
	get(name) {
		const sound = this.sounds[name];

		if (!sound) {
			throw new Error(`Unknown sound: ${name}`);
		}

		return sound;
	}

	/**
	 * Starts a new copy of a sound, unless it hasn't loaded, audio isn't
	 * allowed yet, or as many copies as it allows are already playing.
	 *
	 * @param {string} name Sound identifier.
	 * @returns {AudioBufferSourceNode | null} The copy, or null if none started.
	 */
	play(name) {
		const sound = this.get(name);
		const output = this.getOutput();

		if (!output || !sound.buffer || sound.playing.size >= sound.size) {
			return null;
		}

		const copy = output.context.createBufferSource();
		const volume = output.context.createGain();

		volume.gain.value = sound.volume;
		copy.buffer = sound.buffer;
		copy.loop = sound.loop;
		copy.connect(volume).connect(output);
		copy.addEventListener("ended", () => sound.playing.delete(copy));
		copy.start();
		sound.playing.add(copy);

		return copy;
	}

	/**
	 * Plays a sound and resolves once it has finished, or straight away if it
	 * couldn't start, so nothing waiting on it can hang.
	 *
	 * @param {string} name Sound identifier.
	 * @returns {Promise<void>} Resolves when the sound ends.
	 */
	playAsync(name) {
		const copy = this.play(name);

		if (!copy) {
			return Promise.resolve();
		}

		return new Promise((resolve) => {
			copy.addEventListener("ended", () => resolve(), { once: true });
		});
	}

	/**
	 * Stops every copy of a sound.
	 *
	 * @param {string} name Sound identifier.
	 * @returns {void}
	 */
	stop(name) {
		const { playing } = this.get(name);

		playing.forEach((copy) => {
			copy.stop();
		});
		playing.clear();
	}
}
