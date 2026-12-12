import { CANVAS_WIDTH } from "../../config.js";

/**
 * Draw the stage beneath Good Kid's feet.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {HTMLImageElement | undefined} image Stage image.
 * @returns {void}
 */
export function renderBossStage(context, image) {
	if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
	context.save();
	context.imageSmoothingEnabled = false;
	context.drawImage(image, CANVAS_WIDTH - 112, 308, 112, 24);
	context.restore();
}

/**
 * Draw the four-frame idle sprite beside the note highway.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {HTMLImageElement | undefined} image Idle sprite sheet.
 * @param {number} elapsed Unpaused elapsed time in seconds.
 * @returns {void}
 */
export function renderBossIdle(context, image, elapsed) {
	if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
	const frame = Math.floor(elapsed / 0.2) % 4;
	context.save();
	context.imageSmoothingEnabled = false;
	context.drawImage(
		image,
		frame * 96,
		0,
		96,
		96,
		CANVAS_WIDTH - 104,
		218,
		96,
		96,
	);
	context.restore();
}
