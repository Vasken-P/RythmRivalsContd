import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config.js";
import { StateName } from "@src/enums.js";

/**
 * Teaches the controls and the goal before the first game.
 *
 * @extends {State<unknown>}
 */
export default class InstructionsState extends State {
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		if (this.game.input.isKeyPressed(Input.KEYS.ESCAPE)) {
			this.game.stateMachine.change(StateName.TitleScreen);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		context.fillStyle = "white";
		context.textAlign = "center";
		context.font = "16px sans-serif";
		context.fillText(
			"Press A S D F as notes reach the line.",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT / 2 - 20,
		);
		context.fillText(
			"P or Escape pauses the demo.",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT / 2 + 10,
		);
		context.fillText(
			"Press Escape to go back",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT - 40,
		);
	}
}
