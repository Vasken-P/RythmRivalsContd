export default class Graphic {
	/**
	 * @readonly
	 */
	image;

	/**
	 * @param {string} path
	 * @param {number} width
	 * @param {number} height
	 */
	constructor(path, width, height) {
		this.width = width;
		this.height = height;
		this.image = new Image(width, height);
		this.image.src = path;
	}

	/**
	 * @param {CanvasRenderingContext2D} context
	 * @param {number} x
	 * @param {number} y
	 * @param {number} [width=this.width]
	 * @param {number} [height=this.height]
	 * @returns {void}
	 */
	render(context, x, y, width = this.width, height = this.height) {
		// Graphic draws a whole image; Sprite selects a source rectangle from one.
		context.drawImage(this.image, x, y, width, height);
	}
}
