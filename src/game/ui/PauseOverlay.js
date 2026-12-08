import Input from "../../../lib/Input.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";
import { drawButton, drawHint, drawText } from "./UiStyle.js";

const PANEL = { x: 152, y: 42, width: 336, height: 270 };
const BUTTONS = [
	{ x: 192, y: 112, width: 256, height: 32 },
	{ x: 192, y: 152, width: 256, height: 32 },
];
const VOLUME_DEVICE = { x: 174, y: 207, width: 292, height: 92 };
const DECREASE_BUTTON = { x: 214, y: 248, width: 32, height: 32 };
const INCREASE_BUTTON = { x: 394, y: 248, width: 32, height: 32 };

/** @typedef {"resume" | "songs" | "volume-up" | "volume-down" | null} PauseAction */

/** Pause controls rendered over the frozen gameplay scene. */
export default class PauseOverlay {
	/** @type {0 | 1 | 2} */
	selected = 0;

	/** @type {{ x: number, y: number }} */
	lastMouse = { x: -1, y: -1 };

	/** @type {"volume-up" | "volume-down" | null} */
	hoveredVolumeButton = null;

	/** @returns {void} Return keyboard focus to Resume. */
	reset() {
		this.selected = 0;
		this.hoveredVolumeButton = null;
	}

	/**
	 * @param {import("../../../lib/Input.js").default} input Game input.
	 * @returns {PauseAction} Action requested by the player.
	 */
	update(input) {
		const mouse = input.getMousePosition();
		if (mouse.x !== this.lastMouse.x || mouse.y !== this.lastMouse.y) {
			const buttonIndex = BUTTONS.findIndex((button) =>
				contains(button, mouse.x, mouse.y),
			);
			if (buttonIndex >= 0) this.selected = /** @type {0 | 1} */ (buttonIndex);
			else if (contains(VOLUME_DEVICE, mouse.x, mouse.y)) this.selected = 2;

			this.hoveredVolumeButton = contains(DECREASE_BUTTON, mouse.x, mouse.y)
				? "volume-down"
				: contains(INCREASE_BUTTON, mouse.x, mouse.y)
					? "volume-up"
					: null;
			this.lastMouse = { ...mouse };
		}

		if (input.isMouseButtonPressed(Input.MOUSE.LEFT)) {
			if (contains(BUTTONS[0], mouse.x, mouse.y)) {
				this.selected = 0;
				return "resume";
			}
			if (contains(BUTTONS[1], mouse.x, mouse.y)) {
				this.selected = 1;
				return "songs";
			}
			if (contains(DECREASE_BUTTON, mouse.x, mouse.y)) {
				this.selected = 2;
				return "volume-down";
			}
			if (contains(INCREASE_BUTTON, mouse.x, mouse.y)) {
				this.selected = 2;
				return "volume-up";
			}
			if (contains(VOLUME_DEVICE, mouse.x, mouse.y)) this.selected = 2;
		}

		if (
			input.isKeyPressed(Input.KEYS.ARROW_UP) ||
			input.isKeyPressed(Input.KEYS.W)
		) {
			this.selected = /** @type {0 | 1 | 2} */ ((this.selected + 2) % 3);
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_DOWN) ||
			input.isKeyPressed(Input.KEYS.S)
		) {
			this.selected = /** @type {0 | 1 | 2} */ ((this.selected + 1) % 3);
		}

		if (
			input.isKeyPressed(Input.KEYS.ARROW_LEFT) ||
			input.isKeyPressed(Input.KEYS.A)
		) {
			return "volume-down";
		}
		if (
			input.isKeyPressed(Input.KEYS.ARROW_RIGHT) ||
			input.isKeyPressed(Input.KEYS.D)
		) {
			return "volume-up";
		}
		if (
			input.isKeyPressed(Input.KEYS.ENTER) ||
			input.isKeyPressed(Input.KEYS.SPACE)
		) {
			if (this.selected === 0) return "resume";
			if (this.selected === 1) return "songs";
		}

		return null;
	}

	/**
	 * @param {CanvasRenderingContext2D} context Canvas context.
	 * @param {number} volume Master volume from 0 to 1.
	 * @returns {void}
	 */
	render(context, volume) {
		context.fillStyle = "rgba(5, 18, 30, 0.76)";
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
		context.fillStyle = "rgba(14, 42, 56, 0.98)";
		context.fillRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
		context.strokeStyle = "#ffca62";
		context.lineWidth = 3;
		context.strokeRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
		context.strokeStyle = "#1d727c";
		context.lineWidth = 1;
		context.strokeRect(
			PANEL.x + 7,
			PANEL.y + 7,
			PANEL.width - 14,
			PANEL.height - 14,
		);

		drawCenteredText(context, "PAUSED", 320, 86, 24, "#fff4d6");
		drawButton(
			context,
			"RESUME",
			BUTTONS[0].x,
			BUTTONS[0].y,
			this.selected === 0,
		);
		drawButton(
			context,
			"TO SONGS",
			BUTTONS[1].x,
			BUTTONS[1].y,
			this.selected === 1,
		);
		this.drawVolumeDevice(context, volume);
		drawHint(
			context,
			"UP/DOWN SELECT  ENTER CHOOSE  LEFT/RIGHT VOL  P/ESC RESUME",
		);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Canvas context.
	 * @param {number} volume Master volume from 0 to 1.
	 * @returns {void}
	 */
	drawVolumeDevice(context, volume) {
		context.fillStyle = "#123e4a";
		context.fillRect(
			VOLUME_DEVICE.x,
			VOLUME_DEVICE.y,
			VOLUME_DEVICE.width,
			VOLUME_DEVICE.height,
		);
		context.strokeStyle = this.selected === 2 ? "#ffd23f" : "#1d727c";
		context.lineWidth = this.selected === 2 ? 3 : 2;
		context.strokeRect(
			VOLUME_DEVICE.x,
			VOLUME_DEVICE.y,
			VOLUME_DEVICE.width,
			VOLUME_DEVICE.height,
		);
		drawText(context, "MASTER VOLUME", 190, 232, 12, "#9ce5d8");
		drawText(context, `${Math.round(volume * 100)}%`, 404, 232, 12, "#fff4d6");
		drawVolumeArrow(
			context,
			DECREASE_BUTTON,
			"down",
			this.hoveredVolumeButton === "volume-down",
		);
		drawVolumeArrow(
			context,
			INCREASE_BUTTON,
			"up",
			this.hoveredVolumeButton === "volume-up",
		);

		const filledSegments = Math.round(volume * 10);
		for (let index = 0; index < 10; index++) {
			context.fillStyle = index < filledSegments ? "#ffca62" : "#0e2a38";
			context.fillRect(260 + index * 12, 256, 10, 16);
		}
	}
}

/**
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {string} text Text to draw.
 * @param {number} centerX Horizontal center.
 * @param {number} baseline Text baseline.
 * @param {number} size Text size.
 * @param {string} color Text color.
 * @returns {void}
 */
function drawCenteredText(context, text, centerX, baseline, size, color) {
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

/**
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {{ x: number, y: number, width: number, height: number }} bounds Arrow button bounds.
 * @param {"up" | "down"} direction Arrow direction.
 * @param {boolean} hovered Whether the pointer is over the button.
 * @returns {void}
 */
function drawVolumeArrow(context, bounds, direction, hovered) {
	context.fillStyle = hovered ? "#ffd23f" : "#1d727c";
	context.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
	context.strokeStyle = "#ffca62";
	context.lineWidth = 1;
	context.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
	context.fillStyle = "#fff4d6";

	if (direction === "up") {
		context.fillRect(bounds.x + 14, bounds.y + 4, 4, 4);
		context.fillRect(bounds.x + 10, bounds.y + 8, 12, 4);
		context.fillRect(bounds.x + 6, bounds.y + 12, 20, 4);
		context.fillRect(bounds.x + 14, bounds.y + 16, 4, 12);
	} else {
		context.fillRect(bounds.x + 14, bounds.y + 4, 4, 12);
		context.fillRect(bounds.x + 6, bounds.y + 16, 20, 4);
		context.fillRect(bounds.x + 10, bounds.y + 20, 12, 4);
		context.fillRect(bounds.x + 14, bounds.y + 24, 4, 4);
	}
}

/**
 * @param {{ x: number, y: number, width: number, height: number }} bounds Rectangle.
 * @param {number} x Horizontal position.
 * @param {number} y Vertical position.
 * @returns {boolean} Whether the point lies inside the rectangle.
 */
function contains(bounds, x, y) {
	return (
		x >= bounds.x &&
		x <= bounds.x + bounds.width &&
		y >= bounds.y &&
		y <= bounds.y + bounds.height
	);
}
