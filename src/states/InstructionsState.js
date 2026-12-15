import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { getLaneBindings, laneLabel } from "@src/core/input/LaneInput.js";
import { ImageName, StateName } from "@src/enums.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "../game/ui/ScreenBackground.js";
import {
	drawButton,
	drawHint,
	drawMenuPanel,
	drawText,
} from "../game/ui/UiStyle.js";

/**
 * Teaches the controls and the goal before the first game.
 *
 * @extends {State<unknown>}
 */
export default class InstructionsState extends State {
	time = 0;
	pressed = false;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.time = 0;
		this.pressed = false;
	}
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		this.time += Math.max(0, _dt);
		const mouse = this.game.input.getMousePosition();
		const clicked =
			this.game.input.isMouseButtonPressed(Input.MOUSE.LEFT) &&
			mouse.x >= 44 &&
			mouse.x <= 300 &&
			mouse.y >= 268 &&
			mouse.y < 300;
		if (
			this.game.input.isKeyPressed(Input.KEYS.ESCAPE) ||
			this.game.input.isKeyPressed(Input.KEYS.ENTER) ||
			clicked
		) {
			this.pressed = true;
			this.game.transitions.change(StateName.TitleScreen, "back");
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.InstructionsScene,
			this.time,
		);
		renderSunlight(context, this.game.images, this.time);
		drawMenuPanel(context);
		drawText(context, "INSTRUCTIONS", 40, 65, 24, "#fff4d6");
		drawText(
			context,
			`LANES: ${getLaneBindings().map(laneLabel).join(" ")}`,
			40,
			145,
			8,
			"#fff4d6",
		);
		drawText(
			context,
			"HIT NOTES AT THE LINE. P / ESC PAUSES.",
			40,
			165,
			8,
			"#fff4d6",
		);
		drawText(
			context,
			"HOLD TAILS. GRAY NOTES ARE OPTIONAL.",
			40,
			183,
			8,
			"#fff4d6",
		);
		drawText(
			context,
			"SHIFT + FLASHING NOTE FOR BONUS.",
			40,
			201,
			8,
			"#fff4d6",
		);
		drawText(
			context,
			"HIT YELLOW NOTE, THEN SPACE TO BOUNCE.",
			40,
			219,
			8,
			"#fff4d6",
		);
		drawText(
			context,
			"5 BOUNCES! MISS: -50 HP. BEAT HIS SCORE.",
			40,
			237,
			8,
			"#fff4d6",
		);
		drawButton(
			context,
			"BACK",
			40,
			268,
			true,
			this.pressed && (this.game.transitions.transition?.elapsed ?? 1) < 0.1,
		);
		drawHint(context, "ENTER / ESC  BACK    F  FULLSCREEN");
	}
}
