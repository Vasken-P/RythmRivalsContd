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
			timer,
			debug,
		};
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
		this.gameLoop();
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
		// States make decisions first; particles, shake, and timer animations then advance.
		this.services.stateMachine.update(dt);
		this.services.particles.update(dt);
		this.services.screenShake.update(dt);
		this.services.timer.update(dt);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		context.clearRect(
			0,
			0,
			this.services.canvas.width,
			this.services.canvas.height,
		);

		// States apply the shake themselves so they can keep HUD layers still.
		this.services.stateMachine.render(context);

		context.save();
		this.services.screenShake.apply(context);
		this.services.particles.render(context);
		context.restore();
	}
}
