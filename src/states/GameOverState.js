import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@src/config.js";
import { StateName } from "@src/enums.js";

/**
 * Shows the end of the game until the player returns to the title.
 *
 * @extends {State<unknown>}
 */
export default class GameOverState extends State {
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		if (this.game.input.isKeyPressed(Input.KEYS.ENTER)) {
			this.game.stateMachine.change(StateName.TitleScreen);
		}
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		const result = this.props;
		context.fillStyle = "white";
		context.textAlign = "center";
		context.font = "40px sans-serif";
		context.fillText("Song complete", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);
		context.font = "16px sans-serif";
		if (
			result &&
			typeof result === "object" &&
			"score" in result &&
			"misses" in result
		) {
			context.fillText(
				`Score: ${result.score}   Misses: ${result.misses}`,
				CANVAS_WIDTH / 2,
				CANVAS_HEIGHT / 2 + 15,
			);
		}
		context.fillText(
			"Press Enter to return to the title",
			CANVAS_WIDTH / 2,
			CANVAS_HEIGHT - 40,
		);
	}
}
