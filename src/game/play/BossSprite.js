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

/**
 * Draw Good Kid's one-shot throw animation.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {HTMLImageElement | undefined} image Throw sprite sheet.
 * @param {number} elapsed Milliseconds since the throw began.
 * @returns {void}
 */
export function renderBossThrow(context, image, elapsed) {
	if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
	const frame = Math.min(8, Math.max(0, Math.floor(elapsed / 100)));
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

/**
 * Draw an animated special note.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {HTMLImageElement | undefined} image Special note sprite sheet.
 * @param {number} x Horizontal center.
 * @param {number} y Vertical center.
 * @param {number} time Song time in milliseconds.
 * @param {boolean} [thrown=false] Use the smaller thrown-note sheet.
 * @returns {void}
 */
export function renderBossNote(context, image, x, y, time, thrown = false) {
	if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
	const size = thrown ? 14 : 32;
	const frame = Math.floor(time / 100) % (thrown ? 6 : 8);
	context.save();
	context.imageSmoothingEnabled = false;
	context.drawImage(image, frame * size, 0, size, size, x - 16, y - 16, 32, 32);
	context.restore();
}
