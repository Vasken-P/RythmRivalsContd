import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";
import { drawCenteredText } from "./UiStyle.js";

export const DARKLUX_DISCOVERY_MESSAGE =
	"you discovered a new collection, rock on!";

const PANEL = { x: 64, y: 112, width: 512, height: 96 };

/** Renders the one-time Darklux discovery message over the title screen. */
export default class DarkluxDiscoveryPopup {
	/** @param {CanvasRenderingContext2D} context Canvas context. @returns {void} */
	render(context) {
		context.fillStyle = "rgba(5, 18, 30, 0.68)";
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
			DARKLUX_DISCOVERY_MESSAGE,
			CANVAS_WIDTH / 2,
			PANEL.y + 57,
			10,
			"#fff4d6",
		);
	}
}
