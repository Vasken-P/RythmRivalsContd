import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, DEBUG_TOGGLE_KEY } from "@src/config.js";
import { StateName } from "@src/enums.js";

/**
 * Runs the game itself.
 *
 * @extends {State<unknown>}
 */
export default class PlayState extends State {
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		const { debug, input, stateMachine } = this.game;

		if (input.isKeyPressed(DEBUG_TOGGLE_KEY)) {
			debug.setVisible(!debug.isVisible);
		}

		// Placeholder until the game has a real way to end.
		if (input.isKeyPressed(Input.KEYS.ENTER)) {
			stateMachine.change(StateName.GameOver);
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
			"Your game goes here. Press Enter to end.",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT / 2,
		);
	}
}
