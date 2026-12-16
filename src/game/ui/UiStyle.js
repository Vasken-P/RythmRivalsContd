import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";
import { drawPixelText } from "./PixelFont.js";

/** Draw legible native-pixel UI text. @param {CanvasRenderingContext2D} context Canvas context. @param {string} text Text to draw. @param {number} x Horizontal position. @param {number} y Baseline. @param {number} size Font size. @param {string} color Text color. @returns {void} */
export function drawText(context, text, x, y, size, color) {
	const scale = Math.max(1, size / 8);
	context.fillStyle = "#0e2a38";
	drawPixelText(context, text, x + 1, y + 1, scale);
	context.fillStyle = color;
	drawPixelText(context, text, x, y, scale);
}

/**
 * Draw a narrow chevron beside a difficulty label.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {number} x Left edge.
 * @param {number} y Top edge.
 * @param {-1 | 1} direction Chevron direction.
 * @returns {void}
 */
export function drawDifficultyArrow(context, x, y, direction) {
	context.save();
	context.strokeStyle = "#ffca62";
	context.lineWidth = 3;
	context.lineCap = "square";
	context.beginPath();
	if (direction < 0) {
		context.moveTo(x + 8, y);
		context.lineTo(x, y + 9);
		context.lineTo(x + 8, y + 18);
	} else {
		context.moveTo(x, y);
		context.lineTo(x + 8, y + 9);
		context.lineTo(x, y + 18);
	}
	context.stroke();
	context.restore();
}

/**
 * Draw a raised violet button with a directional chevron.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {number} x Left edge.
 * @param {number} y Top edge.
 * @param {-1 | 1} direction Chevron direction.
 * @returns {void}
 */
export function drawCollectionArrowButton(context, x, y, direction) {
	const size = 24;
	context.save();
	context.fillStyle = "#101e35";
	context.fillRect(x + 3, y + 3, size, size);
	context.fillStyle = "#8061a3";
	context.fillRect(x, y, size, size);
	context.fillStyle = "#dfc5ff";
	context.fillRect(x, y, size, 2);
	context.fillRect(x, y, 2, size);
	context.fillStyle = "#5a4670";
	context.fillRect(x, y + size - 2, size, 2);
	context.fillRect(x + size - 2, y, 2, size);

	context.fillStyle = "#f3e5ff";
	if (direction < 0) {
		context.fillRect(x + 12, y + 6, 4, 4);
		context.fillRect(x + 8, y + 10, 8, 4);
		context.fillRect(x + 12, y + 14, 4, 4);
	} else {
		context.fillRect(x + 8, y + 6, 4, 4);
		context.fillRect(x + 8, y + 10, 8, 4);
		context.fillRect(x + 8, y + 14, 4, 4);
	}
	context.restore();
}

/**
 * Draw centered pixel text.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {string} text Text to draw.
 * @param {number} centerX Horizontal center.
 * @param {number} baseline Text baseline.
 * @param {number} size Text size.
 * @param {string} color Text color.
 * @returns {void}
 */
export function drawCenteredText(
	context,
	text,
	centerX,
	baseline,
	size,
	color,
) {
	const scale = Math.max(1, size / 8);
	const width = text.length * 6 * scale;
	drawText(
		context,
		text,
		Math.floor(centerX - width / 2),
		baseline,
		size,
		color,
	);
}

/** Draw a vertical health bar whose green fill drains from top to bottom. @param {CanvasRenderingContext2D} context Canvas context. @param {number} health Health from 0 to 100. @param {number} x Left edge. @param {number} y Top edge. @param {number} width Bar width. @param {number} height Bar height. @returns {void} */
export function drawHealthBar(context, health, x, y, width, height) {
	const radius = 4;
	const fillHeight = (height * Math.max(0, Math.min(100, health))) / 100;
	context.fillStyle = "rgba(0, 0, 0, 0.75)";
	context.beginPath();
	context.roundRect(x - 4, y - 4, width + 8, height + 8, radius);
	context.fill();

	if (fillHeight <= 0) return;
	context.fillStyle = "#35d05b";
	context.beginPath();
	context.roundRect(
		x,
		y + height - fillHeight,
		width,
		fillHeight,
		Math.min(radius, fillHeight / 2),
	);
	context.fill();
}

/** Draw the full-width song-progress outline without a progress fill.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {number} y Top edge.
 * @param {number} height Bar height.
 * @param {number} value Progress value from 0 to 1.
 * @returns {void} */
export function drawSongProgressBar(context, y, height, value) {
	context.strokeStyle = "rgba(130, 230, 255, 0.55)";
	context.lineWidth = 1;
	context.strokeRect(0, y, CANVAS_WIDTH, height);

	if (value !== undefined) {
		context.fillStyle = "rgb(30, 200, 250)";
		context.fillRect(
			0,
			y,
			CANVAS_WIDTH * Math.max(0, Math.min(1, value)),
			height,
		);
	}
}

/** Draw the angled menu-side panel. @param {CanvasRenderingContext2D} context Canvas context. @returns {void} */
export function drawMenuPanel(context) {
	context.fillStyle = "rgba(12, 72, 81, 0.88)";
	context.beginPath();
	context.moveTo(0, 0);
	context.lineTo(382, 0);
	context.lineTo(328, CANVAS_HEIGHT);
	context.lineTo(0, CANVAS_HEIGHT);
	context.closePath();
	context.fill();
	context.strokeStyle = "#ffca62";
	context.lineWidth = 3;
	context.beginPath();
	context.moveTo(382, 0);
	context.lineTo(328, CANVAS_HEIGHT);
	context.stroke();
}

/** Draw a button using whole pixels. @param {CanvasRenderingContext2D} context Canvas context. @param {string} label Button label. @param {number} x Left edge. @param {number} y Top edge. @param {boolean} selected Selection state. @param {boolean} pressed Press flash state. @returns {void} */
export function drawButton(context, label, x, y, selected, pressed = false) {
	x += selected ? 4 : 0;
	context.fillStyle = "#123e4a";
	context.fillRect(x + 2, y + 3, 256, 32);
	context.fillStyle = pressed ? "#ff6b57" : selected ? "#ffd23f" : "#1d727c";
	context.fillRect(x, y, 256, 32);
	context.fillStyle = selected ? "#fff0a7" : "#9ce5d8";
	context.fillRect(x, y, 256, 2);
	context.fillRect(x, y, 2, 32);
	context.fillStyle = selected ? "#d88b26" : "#123e4a";
	context.fillRect(x, y + 30, 256, 2);
	context.fillRect(x + 254, y, 2, 32);
	drawText(
		context,
		label,
		x + Math.max(10, Math.floor((256 - label.length * 12) / 2)),
		y + 23,
		16,
		selected ? "#1b2a41" : "#fff4d6",
	);
}

/** Draw the bottom navigation hint. @param {CanvasRenderingContext2D} context Canvas context. @param {string} text Hint text. @returns {void} */
export function drawHint(context, text, size = 8) {
	context.fillStyle = "rgba(14, 42, 56, 0.55)";
	context.fillRect(0, CANVAS_HEIGHT - 20, CANVAS_WIDTH, 20);
	drawText(context, text, 12, CANVAS_HEIGHT - 6, size, "#fff4d6");
}
