import { getRandomNegativeNumber, getRandomNumber } from "./Random.js";
import Vector from "./Vector.js";

/**
 * @typedef {object} ParticleOptions
 * @property {Vector} [velocity] Initial velocity.
 * @property {Vector} [force] Force applied when the particle is created.
 * @property {number} [lifetime] Lifetime in seconds.
 * @property {number} [radius] Size of particle.
 */

export default class Particle {
	/**
	 * @private
	 * @readonly
	 */
	position;

	/**
	 * @private
	 * @readonly
	 */
	velocity;

	/**
	 * @private
	 * @readonly
	 */
	acceleration = new Vector(0, 0);

	/**
	 * @private
	 * @readonly
	 */
	lifetime;

	/**
	 * @private
	 */
	life;

	isAlive = true;

	/**
	 * @param {number} x Initial X coordinate.
	 * @param {number} y Initial Y coordinate.
	 * @param {ParticleColour} colour Particle colour.
	 * @param {ParticleOptions} [options={}] Particle motion and lifetime options.
	 */
	constructor(x, y, colour, options = {}) {
		this.colour = colour;
		this.position = new Vector(x, y);
		this.velocity =
			options.velocity ??
			new Vector(getRandomNumber(-20, 20), getRandomNegativeNumber(10, 20));
		this.lifetime = options.lifetime ?? 200;
		this.life = this.lifetime;
		this.radius = options.radius ?? 10;
		this.applyForce(options.force ?? new Vector(0, 0));
	}

	/**
	 * @private
	 * @param {Vector} force Force to add to this particle.
	 * @returns {void}
	 */
	applyForce(force) {
		this.acceleration.add(force);
	}

	/**
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		// Motion and lifetime both use seconds, making effects frame-rate independent.
		this.velocity.add(this.acceleration, dt);
		this.position.add(this.velocity, dt);
		this.life -= dt;

		if (this.life <= 0) {
			this.isAlive = false;
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		// Fade from fully opaque to transparent as remaining life reaches zero.
		context.save();
		context.fillStyle = `rgb(${this.colour.r}, ${this.colour.g}, ${this.colour.b})`;
		context.globalAlpha = this.life / this.lifetime;
		context.beginPath();
		context.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
		context.closePath();
		context.fill();
		context.restore();
	}
}
