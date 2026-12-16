import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";
import { drawHint, drawText } from "./UiStyle.js";

const PANEL = { x: 152, y: 42, width: 336, height: 270 };
const BUTTONS = [
	{ x: 192, y: 174, width: 256, height: 32 },
	{ x: 192, y: 214, width: 256, height: 32 },
];

/**
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {string} text Text to draw centered.
 * @param {number} centerX Horizontal center.
 * @param {number} baseline Text baseline.
 * @param {number} size Text size.
 * @param {string} color Text color.
 * @returns {void}
 */
function drawCenteredText(context, text, centerX, baseline, size, color) {
	const width = text.length * 6 * Math.max(1, size / 8);
	drawText(
		context,
		text,
		Math.floor(centerX - width / 2),
		baseline,
		size,
		color,
	);
}

/**
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {string} label Button text.
 * @param {number} selectedIndex Selected option.
 * @param {number} index Option index.
 * @returns {void}
 */
function drawChoice(context, label, selectedIndex, index) {
	const button = BUTTONS[index];
	const selected = selectedIndex === index;
	context.fillStyle = selected ? "#174851" : "#123e4a";
	context.fillRect(button.x, button.y, button.width, button.height);
	context.strokeStyle = selected ? "#ff6b57" : "#1d727c";
	context.lineWidth = selected ? 3 : 1;
	context.strokeRect(button.x, button.y, button.width, button.height);
	drawCenteredText(
		context,
		label,
		button.x + button.width / 2,
		button.y + 21,
		12,
		selected ? "#fff4d6" : "#9ce5d8",
	);
}

/** Renders the startup highscore choice over the fully rendered title menu. */
export default class HighscorePromptScreen {
	/**
	 * @param {CanvasRenderingContext2D} context Canvas context.
	 * @param {number} selected Selected choice index.
	 * @param {string} error Local storage error.
	 * @param {boolean} waiting Whether scores are loading.
	 * @returns {void}
	 */
	render(context, selected, error, waiting) {
		context.fillStyle = "rgba(5, 18, 30, 0.76)";
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
		context.fillStyle = "rgba(14, 42, 56, 0.98)";
		context.fillRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
		context.strokeStyle = "#ff6b57";
		context.lineWidth = 3;
		context.strokeRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
		context.strokeStyle = "#9d3c38";
		context.lineWidth = 1;
		context.strokeRect(
			PANEL.x + 7,
			PANEL.y + 7,
			PANEL.width - 14,
			PANEL.height - 14,
		);

		drawCenteredText(
			context,
			"HIGHSCORES",
			CANVAS_WIDTH / 2,
			84,
			20,
			"#fff4d6",
		);
		drawCenteredText(
			context,
			"WOULD YOU LIKE TO PLAY WITH",
			CANVAS_WIDTH / 2,
			112,
			8,
			"#9ce5d8",
		);
		drawCenteredText(
			context,
			"HIGHSCORES?",
			CANVAS_WIDTH / 2,
			130,
			8,
			"#9ce5d8",
		);
		drawCenteredText(
			context,
			"SCORES ARE SAVED IN THIS BROWSER",
			CANVAS_WIDTH / 2,
			148,
			8,
			"#c2d0d0",
		);
		drawCenteredText(
			context,
			"YES TO LOAD SAVED HIGHSCORES",
			CANVAS_WIDTH / 2,
			160,
			8,
			"#c2d0d0",
		);
		drawChoice(context, "YES - LOAD HIGHSCORES", selected, 0);
		drawChoice(context, "NO - PLAY WITHOUT", selected, 1);
		if (waiting) {
			drawCenteredText(
				context,
				"LOADING HIGHSCORES...",
				CANVAS_WIDTH / 2,
				264,
				8,
				"#ff6b57",
			);
		} else if (error) {
			const shortened = error.length > 68 ? `${error.slice(0, 65)}...` : error;
			drawCenteredText(
				context,
				shortened.toUpperCase(),
				CANVAS_WIDTH / 2,
				264,
				8,
				"#ffb2a8",
			);
		}
		drawHint(
			context,
			"UP/DOWN SELECT   ENTER CONFIRM   ESC PLAY WITHOUT HIGHSCORES",
		);
	}
}
