import Input from "@lib/Input.js";
import State from "@lib/State.js";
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
 * Shows the end of the game until the player returns to the title.
 *
 * @extends {State<unknown>}
 */
export default class GameOverState extends State {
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
			this.game.input.isKeyPressed(Input.KEYS.ENTER) ||
			this.game.input.isKeyPressed(Input.KEYS.ESCAPE) ||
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
			ImageName.Menu,
			this.time,
		);
		renderSunlight(context, this.game.images, this.time);
		drawMenuPanel(context);
		const result = this.props;
		const failed =
			result &&
			typeof result === "object" &&
			"failed" in result &&
			result.failed === true;
		drawText(
			context,
			failed ? "OUT OF HEALTH" : "SONG COMPLETE",
			40,
			65,
			24,
			"#fff4d6",
		);
		if (
			result &&
			typeof result === "object" &&
			"score" in result &&
			"misses" in result
		) {
			drawText(
				context,
				`Score: ${result.score}   Misses: ${result.misses}`,
				40,
				160,
				16,
				"#fff4d6",
			);
		}
		if (
			result &&
			typeof result === "object" &&
			"bossScore" in result &&
			typeof result.bossScore === "number" &&
			"score" in result &&
			typeof result.score === "number"
		) {
			drawText(
				context,
				`GOOD KID: ${result.bossScore}`,
				40,
				195,
				16,
				"#fff4d6",
			);
			const outcome = failed
				? "BOSS WINS"
				: result.score > result.bossScore
					? "YOU WIN!"
					: result.score === result.bossScore
						? "TIE"
						: "BOSS WINS";
			drawText(context, outcome, 40, 225, 16, "#fff4d6");
		}
		drawButton(
			context,
			"BACK TO TITLE",
			40,
			268,
			true,
			this.pressed && (this.game.transitions.transition?.elapsed ?? 1) < 0.1,
		);
		drawHint(context, "ENTER  RETURN TO TITLE    F  FULLSCREEN");
	}
}
