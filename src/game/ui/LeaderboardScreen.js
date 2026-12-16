import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";
import { drawHint, drawMenuPanel, drawText } from "./UiStyle.js";

const SONG_SPACING = 176;
const DIFFICULTY_SPACING = 132;
const BOARD_TOP = 175;
const ROW_HEIGHT = 16;
const MEDALS = ["#d9a83b", "#9aaeb5", "#b87950"];
const MEDAL_TEXT = ["#ffe08a", "#e1edf0", "#e5a377"];

/** @typedef {{ name: string, score: number, misses: number }} LeaderboardEntry */

/**
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {string} text Text to center.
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
 * @param {number} x Left edge.
 * @param {number} y Top edge.
 * @param {string} label Button text.
 * @returns {void}
 */
function drawReturnButton(context, x, y, label) {
	context.fillStyle = "#123e4a";
	context.fillRect(x + 2, y + 3, 104, 24);
	context.fillStyle = "#1d727c";
	context.fillRect(x, y, 104, 24);
	context.fillStyle = "#ffca62";
	context.fillRect(x, y, 104, 2);
	context.fillRect(x, y, 2, 24);
	drawCenteredText(context, label, x + 52, y + 17, 8, "#fff4d6");
}

/**
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {string[]} items Carousel values.
 * @param {number} selectedIndex Selected value index.
 * @param {number} baseline Text baseline.
 * @param {number} spacing Distance between carousel slots.
 * @param {number} size Selected text size.
 * @param {boolean} active Whether this is the focused carousel.
 * @param {{ target: "song" | "difficulty" | null, direction: number, progress: number }} animation Carousel movement.
 * @param {"song" | "difficulty"} target Carousel identifier.
 * @returns {void}
 */
function drawCarousel(
	context,
	items,
	selectedIndex,
	baseline,
	spacing,
	size,
	active,
	animation,
	target,
) {
	const moving = animation.target === target;
	const progress = moving ? animation.progress : 1;
	for (const slot of [-1, 0, 1]) {
		const index = (selectedIndex + slot + items.length) % items.length;
		const shift = moving ? animation.direction * (1 - progress) : 0;
		const x = CANVAS_WIDTH / 2 + (slot + shift) * spacing;
		const opacity = slot === 0 ? 1 : 0.6;
		context.save();
		context.globalAlpha *= opacity;
		drawCenteredText(
			context,
			items[index].toUpperCase(),
			x,
			baseline,
			slot === 0 ? size : 8,
			slot === 0 ? (active ? "#ffca62" : "#fff4d6") : "#9ce5d8",
		);
		context.restore();
	}
	if (active) {
		context.fillStyle = "#ffca62";
		context.fillRect(CANVAS_WIDTH / 2 - 54, baseline + 5, 108, 1);
	}
}

/** Renders the persisted top-ten board and its song/difficulty carousels. */
export default class LeaderboardScreen {
	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @param {{
	 *   songNames: string[],
	 *   songIndex: number,
	 *   difficultyNames: string[],
	 *   difficultyIndex: number,
	 *   activeCarousel: "song" | "difficulty",
	 *   animation: { target: "song" | "difficulty" | null, direction: number, progress: number },
	 *   entries: LeaderboardEntry[]
	 * }} props Display data.
	 * @returns {void}
	 */
	render(context, props) {
		drawMenuPanel(context);
		drawReturnButton(context, CANVAS_WIDTH - 114, 8, "RETURN");
		drawCenteredText(
			context,
			"LEADERBOARD",
			CANVAS_WIDTH / 2,
			24,
			16,
			"#fff4d6",
		);
		drawCenteredText(context, "SONG", CANVAS_WIDTH / 2, 43, 8, "#9ce5d8");
		drawCarousel(
			context,
			props.songNames,
			props.songIndex,
			62,
			SONG_SPACING,
			12,
			props.activeCarousel === "song",
			props.animation,
			"song",
		);
		drawCenteredText(context, "DIFFICULTY", CANVAS_WIDTH / 2, 85, 8, "#9ce5d8");
		drawCarousel(
			context,
			props.difficultyNames,
			props.difficultyIndex,
			104,
			DIFFICULTY_SPACING,
			12,
			props.activeCarousel === "difficulty",
			props.animation,
			"difficulty",
		);
		drawCenteredText(context, "TOP 10", CANVAS_WIDTH / 2, 137, 12, "#ffca62");

		context.fillStyle = "rgba(12, 72, 81, 0.9)";
		context.fillRect(22, 145, CANVAS_WIDTH - 44, CANVAS_HEIGHT - 177);
		drawText(context, "RANK", 34, 160, 8, "#9ce5d8");
		drawText(context, "NAME", 86, 160, 8, "#9ce5d8");
		drawText(context, "SCORE", 390, 160, 8, "#9ce5d8");
		drawText(context, "MISSES", 510, 160, 8, "#9ce5d8");

		if (props.entries.length === 0) {
			drawCenteredText(
				context,
				"NO SCORES YET",
				CANVAS_WIDTH / 2,
				220,
				12,
				"#c2d0d0",
			);
		}
		props.entries.forEach((entry, index) => {
			const y = BOARD_TOP + index * ROW_HEIGHT;
			const medal = MEDALS[index];
			const medalText = MEDAL_TEXT[index];
			context.fillStyle = medal
				? index === 0
					? "rgba(217, 168, 59, 0.42)"
					: index === 1
						? "rgba(154, 174, 181, 0.38)"
						: "rgba(184, 121, 80, 0.4)"
				: index % 2 === 0
					? "rgba(29, 114, 124, 0.68)"
					: "rgba(18, 62, 74, 0.8)";
			context.fillRect(28, y - 10, CANVAS_WIDTH - 56, 14);
			if (medal) {
				context.fillStyle = medal;
				context.fillRect(28, y - 10, CANVAS_WIDTH - 56, 2);
			}
			drawText(
				context,
				String(index + 1).padStart(2, "0"),
				38,
				y,
				8,
				medalText ?? "#fff4d6",
			);
			drawText(
				context,
				entry.name.toUpperCase(),
				86,
				y,
				8,
				medalText ?? "#fff4d6",
			);
			drawText(context, String(entry.score), 390, y, 8, "#fff4d6");
			drawText(context, String(entry.misses), 526, y, 8, "#fff4d6");
		});
		drawHint(
			context,
			"UP/DOWN SELECT ROW   LEFT/RIGHT OR A/D CHANGE   ESC RETURN",
		);
	}
}
