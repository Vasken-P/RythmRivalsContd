import type Canvas from "./Canvas.js";
import type Debug from "./Debug.js";
import type Fonts from "./Fonts.js";
import type Images from "./Images.js";
import type Input from "./Input.js";
import type Music from "./Music.js";
import type OverlayStateClass from "./OverlayState.js";
import type ParticleSystem from "./ParticleSystem.js";
import type ScreenShake from "./ScreenShake.js";
import type Sounds from "./Sounds.js";
import type StateMachine from "./StateMachine.js";
import type Timer from "./Timer.js";
import type TransitionManager from "./TransitionManager.js";

declare global {
	type OverlayState<Props = unknown, Result = void> = OverlayStateClass<
		Props,
		Result
	>;

	/**
	 * A piece of music: one file that plays from the start, then repeats from
	 * loopStart to loopEnd, in seconds. They default to the whole file.
	 */
	type MusicTrack = {
		readonly sound: string;
		readonly loopStart?: number;
		readonly loopEnd?: number;
	};

	type GameServices = {
		readonly canvas: Canvas;
		readonly context: CanvasRenderingContext2D;
		readonly input: Input;
		readonly particles: ParticleSystem;
		readonly screenShake: ScreenShake;
		readonly fonts: Fonts;
		readonly images: Images;
		readonly sounds: Sounds;
		readonly music: Music;
		readonly stateMachine: StateMachine;
		readonly transitions: TransitionManager;
		animationsPaused: boolean;
		readonly timer: Timer;
		readonly debug: Debug;
	};

	/** pixelArt keeps sprites crisp by scaling the canvas in whole pixels. */
	type CanvasOptions = {
		readonly pixelArt?: boolean;
	};

	type GameOptions = {
		readonly afterUpdate?: (services: GameServices) => void;
	};

	/** A font asset loaded by the game font service. */
	type FontDefinition = {
		name: string;
		path: string;
	};

	/** An image asset loaded by the game image service. */
	type ImageDefinition = {
		name: string;
		path: string;
		width: number;
		height: number;
	};

	/**
	 * A sound file to load. `volume` runs from 0 (silent) to 1 (full). `size`
	 * optionally limits how many copies of it can play at once; a looping
	 * sound only ever plays one.
	 */
	type SoundDefinition = {
		name: string;
		path: string;
		size?: number;
		volume: number;
		loop?: boolean;
	};

	/** A sound's decoded file, and the copies of it playing now. */
	type LoadedSound = {
		buffer: AudioBuffer | null;
		/** Resolves once the file has loaded, or failed to. */
		loaded: Promise<void>;
		playing: Set<AudioBufferSourceNode>;
		size: number;
		volume: number;
		loop: boolean;
	};

	/** Particle colour represented by RGB values. */
	type ParticleColour = {
		r: number;
		g: number;
		b: number;
	};

	/** An axis-aligned rectangle in pixels, used by the collision helpers. */
	type CollisionRectangle = {
		readonly x: number;
		readonly y: number;
		readonly width: number;
		readonly height: number;
	};

	/** Exposes cancellation, elapsed time, and completion state for a timer task. */
	type TimerHandle = {
		cancel: () => void;
		isDone: boolean;
		totalTime: number;
	};
}
