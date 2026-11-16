import Graphic from "./Graphic.js";

/**
 * Represents a sprite to be used to draw the
 * quad in the sprite sheet onto the canvas.
 */
export default class Sprite {
	/**
	 * @param {Graphic} graphic
	 * @param {number | undefined} x
	 * @param {number | undefined} y
	 * @param {number} width
	 * @param {number} height
	 */
	constructor(graphic, x = 0, y = 0, width, height) {
		this.graphic = graphic;
		this.x = x;
		this.y = y;
		this.width = width;
		this.height = height;
	}

	/**
	 * @param {CanvasRenderingContext2D} context
	 * @param {number} dx
	 * @param {number} dy
	 * @param {number} [scale=1]
	 * @returns {void}
	 */
	render(context, dx, dy, scale = 1) {
		// x/y select the sprite-sheet source; dx/dy place it on the canvas.
		context.drawImage(
			this.graphic.image,
			this.x,
			this.y,
			this.width,
			this.height,
			dx,
			dy,
			this.width * scale,
			this.height * scale,
		);
	}

	/**
	 * Creates named sprite sequences from source rectangles.
	 *
	 * @param {Graphic} spriteSheet Source image containing every frame.
	 * @param {Record<string, readonly SpriteFrameDefinition[]>} spriteConfig Frame rectangles by sequence name.
	 * @returns {Record<string, Sprite[]>} Sprites grouped by sequence name.
	 */
	static loadByConfig(spriteSheet, spriteConfig) {
		/** @type {Record<string, Sprite[]>} */
		const sprites = {};

		for (const [animationName, frames] of Object.entries(spriteConfig)) {
			sprites[animationName] = frames.map(
				(frame) =>
					new Sprite(spriteSheet, frame.x, frame.y, frame.width, frame.height),
			);
		}

		return sprites;
	}

	/**
	 * This function assumes that every individual sprite in the specified
	 * sprite sheet is the exact same width and height. The sprites also must
	 * be laid out in a grid where the grid dimensions are tileWidth x tileHeight.
	 *
	 * @param {Graphic} spriteSheet
	 * @param {number} tileWidth
	 * @param {number} tileHeight
	 * @returns {Sprite[]}
	 */
	static loadByGrid(spriteSheet, tileWidth, tileHeight) {
		const sprites = [];
		const sheetWidth = spriteSheet.width / tileWidth;
		const sheetHeight = spriteSheet.height / tileHeight;

		for (let y = 0; y < sheetHeight; y++) {
			for (let x = 0; x < sheetWidth; x++) {
				sprites.push(
					new Sprite(
						spriteSheet,
						x * tileWidth,
						y * tileHeight,
						tileWidth,
						tileHeight,
					),
				);
			}
		}

		return sprites;
	}
}
