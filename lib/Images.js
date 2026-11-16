import Graphic from "./Graphic.js";

/**
 * Maintains an object (images) with all the Graphic objects
 * which can be referenced/drawn at any point in the game.
 */
export default class Images {
	/**
	 * Stores loaded graphics by name.
	 * @type {Record<string, Graphic>}
	 * @readonly
	 */
	images = {};

	/**
	 * @param {CanvasRenderingContext2D} context
	 */
	constructor(context) {
		this.context = context;
		this.images = {};
	}

	/**
	 * Initializes the images object with Graphic objects
	 * that are defined by imageDefinitions.
	 *
	 * @param {readonly ImageDefinition[]} imageDefinitions
	 * @returns {void}
	 */
	load(imageDefinitions) {
		// Constructing Graphics starts loading; this method does not await readiness.
		imageDefinitions.forEach((imageDefinition) => {
			this.images[imageDefinition.name] = new Graphic(
				imageDefinition.path,
				imageDefinition.width,
				imageDefinition.height,
			);
		});
	}

	/**
	 * @param {string} name
	 * @returns {Graphic}
	 */
	get(name) {
		return this.images[name];
	}

	/**
	 * @param {string} name
	 * @param {number} x
	 * @param {number} y
	 * @returns {void}
	 */
	render(name, x, y) {
		this.get(name).render(this.context, x, y);
	}
}
