import Particle from "./Particle.js";

/**
 * Manages particles shared by the game's visual effects.
 */
export default class ParticleSystem {
	/** @type {Particle[]} */
	particles = [];

	/**
	 * Adds a particle to the system.
	 *
	 * @param {Particle} particle Particle to manage.
	 * @returns {void}
	 */
	add(particle) {
		this.particles.push(particle);
	}

	/**
	 * Updates active particles and removes expired ones.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		for (const particle of this.particles) {
			particle.update(dt);
		}

		this.particles = this.particles.filter((particle) => particle.isAlive);
	}

	/**
	 * Renders active particles.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		for (const particle of this.particles) {
			particle.render(context);
		}
	}
}
