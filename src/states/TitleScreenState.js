import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config.js";
import { StateName } from "@src/enums.js";

/**
 * Shows the title until the player starts the game or opens the instructions.
 *
 * @extends {State<unknown>}
 */
export default class TitleScreenState extends State {
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		const { input, stateMachine } = this.game;

		if (input.isKeyPressed(Input.KEYS.ENTER)) {
			stateMachine.change(StateName.Play);
		} else if (input.isKeyPressed(Input.KEYS.I)) {
			stateMachine.change(StateName.Instructions);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		context.fillStyle = "white";
		context.textAlign = "center";
		context.font = "40px sans-serif";
		context.fillText("Rhythm Rivals", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 3);
		context.font = "16px sans-serif";
		context.fillText(
			"Press Enter to play, I for instructions",
			CANVAS_WIDTH / 2,
			(CANVAS_HEIGHT * 2) / 3,
		);
	}
}
