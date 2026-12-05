import Canvas from "./Canvas.js";
import Debug from "./Debug.js";
import Fonts from "./Fonts.js";
import Images from "./Images.js";
import Input from "./Input.js";
import Music from "./Music.js";
import ParticleSystem from "./ParticleSystem.js";
import ScreenShake from "./ScreenShake.js";
import Sounds from "./Sounds.js";
import State from "./State.js";
import StateMachine from "./StateMachine.js";
import Timer from "./Timer.js";
import TransitionManager from "./TransitionManager.js";

export default class Game {
	/** @type {GameServices} */
	services;

	/** @type {((services: GameServices) => void) | undefined} */
	afterUpdate;

	/** @type {Fonts} */
	fonts;

	lastTime = 0;

	/**
	 * @param {Canvas} canvas
	 * @param {readonly FontDefinition[]} fontDefinitions
	 * @param {readonly ImageDefinition[]} imageDefinitions
	 * @param {readonly SoundDefinition[]} soundDefinitions
	 * @param {GameOptions} [options]
	 */
	constructor(
		canvas,
		fontDefinitions,
		imageDefinitions,
		soundDefinitions,
		options = {},
	) {
		this.afterUpdate = options.afterUpdate;
		const input = new Input(canvas.element);
		const particles = new ParticleSystem();
		const screenShake = new ScreenShake();
		this.fonts = new Fonts();
		const images = new Images(canvas.context);
		const sounds = new Sounds();
		const music = new Music(sounds);
		const stateMachine = new StateMachine();
		const transitions = new TransitionManager(stateMachine);
		const timer = new Timer();
		const debug = new Debug();

		this.fonts.load(fontDefinitions);
		images.load(imageDefinitions);
		sounds.load(soundDefinitions);

		this.services = {
			canvas,
			context: canvas.context,
			input,
			particles,
			screenShake,
			fonts: this.fonts,
			images,
			sounds,
			music,
			stateMachine,
			transitions,
			animationsPaused: false,
			timer,
			debug,
		};
		/** @param {Event} event Input received during a transition. */
		const blockInput = (event) => {
			if (transitions.active) {
				event.preventDefault();
				event.stopImmediatePropagation();
			}
		};
		canvas.element.addEventListener("keydown", blockInput, true);
		canvas.element.addEventListener("mousedown", blockInput, true);
	}

	/**
	 * @param {string} name
	 * @param {new (services: GameServices) => State<unknown>} StateType
	 */
	addState(name, StateType) {
		this.services.stateMachine.add(name, new StateType(this.services));
	}

	/**
	 * Starts the animation loop.
	 * @returns {void}
	 */
	start() {
		this.lastTime = performance.now();
		this.gameLoop(this.lastTime);
	}

	/**
	 * @private
	 * @param {number} [currentTime]
	 * @returns {void}
	 */
	gameLoop(currentTime = 0) {
		// requestAnimationFrame uses milliseconds; game motion uses seconds.
		const deltaTime = (currentTime - this.lastTime) / 1000;

		this.update(deltaTime);
		this.afterUpdate?.(this.services);
		this.render(this.services.context);
		this.services.debug.update();

		this.lastTime = currentTime;
		requestAnimationFrame((time) => this.gameLoop(time));
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		if (this.services.transitions.active) {
			this.services.input.isAnyKeyPressed();
			this.services.input.isMouseButtonPressed(Input.MOUSE.LEFT);
			this.services.transitions.update(dt);
			if (this.services.transitions.active) return;
		}
		// States make decisions first; particles, shake, and timer animations then advance.
		this.services.stateMachine.update(dt);
		if (!this.services.animationsPaused) {
			this.services.particles.update(dt);
			this.services.screenShake.update(dt);
			this.services.timer.update(dt);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		if (this.services.canvas.pixelArt) context.imageSmoothingEnabled = false;
		context.clearRect(
			0,
			0,
			this.services.canvas.width,
			this.services.canvas.height,
		);

		context.fillStyle = "#0e2a38";
		context.fillRect(
			0,
			0,
			this.services.canvas.width,
			this.services.canvas.height,
		);
		context.save();
		this.services.transitions.apply(context);
		if (this.services.stateMachine.currentState)
			this.services.stateMachine.render(context);
		context.restore();
		this.services.transitions.render(
			context,
			this.services.canvas.width,
			this.services.canvas.height,
		);

		context.save();
		this.services.screenShake.apply(context);
		this.services.particles.render(context);
		context.restore();
	}
}
