import { CANVAS_WIDTH } from "../../config.js";
import { drawText } from "../ui/UiStyle.js";
import { PERCUSSION_JUMP_DURATION } from "./BossBattle.js";

const BOSS_SPRITE_SIZE = 128;
const BOSS_SPRITE_BASELINE = 314;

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
		CANVAS_WIDTH - BOSS_SPRITE_SIZE,
		BOSS_SPRITE_BASELINE - BOSS_SPRITE_SIZE,
		BOSS_SPRITE_SIZE,
		BOSS_SPRITE_SIZE,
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
		CANVAS_WIDTH - BOSS_SPRITE_SIZE,
		BOSS_SPRITE_BASELINE - BOSS_SPRITE_SIZE,
		BOSS_SPRITE_SIZE,
		BOSS_SPRITE_SIZE,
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

/**
 * Draw an animated percussion note from the bounce chain.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {HTMLImageElement | undefined} image Percussion sprite sheet.
 * @param {number} x Horizontal center.
 * @param {number} y Vertical center.
 * @param {number} time Song time in milliseconds.
 * @returns {void}
 */
export function renderPercussionNote(context, image, x, y, time) {
	if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
	context.save();
	context.imageSmoothingEnabled = false;
	context.drawImage(
		image,
		(Math.floor(time / 100) % 4) * 32,
		0,
		32,
		32,
		x - 16,
		y - 16,
		32,
		32,
	);
	context.restore();
}

/**
 * Compute the jump between outside lanes, followed by the normal falling motion.
 * @param {{ side: "left" | "right", start: number, time: number, hits: number, fromProgress?: number }} attack Current attack.
 * @param {number} time Song time in milliseconds.
 * @param {number} leftX Left target center.
 * @param {number} rightX Right target center.
 * @param {number} topY Top of the fall.
 * @param {number} targetY Target line.
 * @returns {{ x: number, y: number, jumping: boolean, frame: number }} Note position and animation frame.
 */
export function percussionPosition(attack, time, leftX, rightX, topY, targetY) {
	const destination = attack.side === "left" ? leftX : rightX;
	const elapsed = Math.max(0, time - attack.start);
	if (attack.hits > 0 && elapsed < PERCUSSION_JUMP_DURATION) {
		const progress = elapsed / PERCUSSION_JUMP_DURATION;
		const origin = attack.side === "left" ? rightX : leftX;
		const startY = topY + (targetY - topY) * (attack.fromProgress ?? 1);
		return {
			x: origin + (destination - origin) * progress,
			y:
				startY + (topY - startY) * progress - Math.sin(Math.PI * progress) * 32,
			jumping: true,
			frame: Math.floor(progress * 12),
		};
	}
	const fallStart =
		attack.start + (attack.hits > 0 ? PERCUSSION_JUMP_DURATION : 0);
	const progress = Math.max(0, (time - fallStart) / (attack.time - fallStart));
	return {
		x: destination,
		y: topY + progress * (targetY - topY),
		jumping: false,
		frame: 0,
	};
}

/**
 * Draw one frame of the supplied twelve-frame percussion flip.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {HTMLImageElement | undefined} image Flip sprite sheet.
 * @param {number} x Horizontal center.
 * @param {number} y Vertical center.
 * @param {number} frame Zero-based animation frame.
 * @returns {void}
 */
export function renderPercussionFlip(context, image, x, y, frame) {
	if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return;
	context.save();
	context.imageSmoothingEnabled = false;
	context.drawImage(image, frame * 32, 0, 32, 32, x - 16, y - 16, 32, 32);
	context.restore();
}

/**
 * Draw expanding rings and sparks that intensify with each counter.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {number} x Impact center x.
 * @param {number} y Impact center y.
 * @param {number} age Milliseconds since impact.
 * @param {number} count Counter number, or zero for the chain start.
 * @returns {void}
 */
export function renderBossImpact(context, x, y, age, count) {
	if (age < 0 || age >= 500) return;
	const progress = age / 500;
	const radius = 14 + progress * (20 + count * 5);
	context.save();
	context.globalAlpha = 1 - progress;
	context.strokeStyle = count >= 5 ? "#ffffff" : "#ffd23f";
	context.lineWidth = 2 + Math.floor(count / 2);
	context.strokeRect(x - radius, y - radius, radius * 2, radius * 2);
	context.fillStyle = count >= 5 ? "#ffffff" : "#fff4a8";
	for (let i = 0; i < 4 + count * 2; i++) {
		const angle = (i / (4 + count * 2)) * Math.PI * 2;
		const distance = radius + 6 + progress * 12;
		const size = 2 + Math.floor(count / 2);
		context.fillRect(
			x + Math.cos(angle) * distance - size / 2,
			y + Math.sin(angle) * distance - size / 2,
			size,
			size,
		);
	}
	context.restore();
}

/**
 * Draw the bounce count outside the highway on the side just hit.
 * @param {CanvasRenderingContext2D} context Rendering context.
 * @param {"left" | "right"} side Side that was hit.
 * @param {number} laneLeft Left edge of the highway.
 * @param {number} laneRight Right edge of the highway.
 * @param {number} targetY Target line.
 * @param {number} count Current bounce count.
 * @param {number} age Milliseconds since impact.
 * @returns {void}
 */
export function renderBossCombo(
	context,
	side,
	laneLeft,
	laneRight,
	targetY,
	count,
	age,
) {
	if (age < 0 || age >= 700) return;
	const label = `BOUNCE ${count}/5!`;
	const width = label.length * 6 + 8;
	const x = side === "left" ? laneLeft - width - 4 : laneRight + 4;
	context.fillStyle = "rgba(14, 42, 56, 0.9)";
	context.fillRect(x, targetY - 52, width, 16);
	drawText(context, label, x + 4, targetY - 40, 8, "#fff4a8");
}
