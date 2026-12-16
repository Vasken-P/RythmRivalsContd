import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
import {
	isLeaderboardWorthy,
	LEADERBOARD_NAME_MAX_LENGTH,
	submitLeaderboardScore,
} from "../core/saving/Storage.js";
import { ImageName, StateName } from "../enums.js";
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
 * Shows the end of the game and accepts a name for a qualifying leaderboard run.
 *
 * @extends {State<unknown>}
 */
export default class GameOverState extends State {
	time = 0;
	pressed = false;
	qualifying = false;
	saved = false;
	name = "";
	saveError = "";
	saving = false;
	/** @type {string | null} */
	songId = null;
	/** @type {string | null} */
	difficulty = null;
	score = 0;
	misses = 0;
	failed = false;
	/** @type {((event: KeyboardEvent) => void) | null} */
	onNameKeyDown = null;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.time = 0;
		this.pressed = false;
		this.qualifying = false;
		this.saved = false;
		this.name = "";
		this.saveError = "";
		this.saving = false;
		this.songId = null;
		this.difficulty = null;
		this.score = 0;
		this.misses = 0;
		this.failed = false;
		if (!props || typeof props !== "object") return;
		this.failed = "failed" in props && props.failed === true;
		if (
			"score" in props &&
			typeof props.score === "number" &&
			Number.isSafeInteger(props.score) &&
			props.score >= 0
		)
			this.score = props.score;
		if (
			"misses" in props &&
			typeof props.misses === "number" &&
			Number.isSafeInteger(props.misses) &&
			props.misses >= 0
		)
			this.misses = props.misses;
		if ("songId" in props && typeof props.songId === "string")
			this.songId = props.songId;
		if ("difficulty" in props && typeof props.difficulty === "string")
			this.difficulty = props.difficulty;
		this.qualifying =
			!this.failed &&
			this.songId !== null &&
			this.difficulty !== null &&
			isLeaderboardWorthy(
				this.songId,
				this.difficulty,
				this.score,
				this.misses,
			);
		if (this.qualifying) {
			this.onNameKeyDown = (event) => {
				if (event.repeat || this.saved) return;
				if (event.key === "Enter") {
					event.preventDefault();
					void this.saveScore();
				} else if (
					event.key.length === 1 &&
					/^[a-z0-9 ]$/i.test(event.key) &&
					this.name.length < LEADERBOARD_NAME_MAX_LENGTH
				) {
					event.preventDefault();
					this.name += event.key.toUpperCase();
				} else if (event.key === "Backspace") {
					event.preventDefault();
					this.name = this.name.slice(0, -1);
				}
			};
			this.game.canvas.element.addEventListener("keydown", this.onNameKeyDown);
		}
	}

	/** @returns {void} Remove the name-entry listener when leaving. */
	exit() {
		if (this.onNameKeyDown)
			this.game.canvas.element.removeEventListener(
				"keydown",
				this.onNameKeyDown,
			);
		this.onNameKeyDown = null;
		super.exit();
	}

	/** @returns {Promise<void>} Save a qualifying score and open its leaderboard. */
	async saveScore() {
		if (
			!this.qualifying ||
			this.saved ||
			this.saving ||
			this.failed ||
			this.songId === null ||
			this.difficulty === null
		)
			return;
		if (!this.name.trim()) {
			this.saveError = "ENTER A NAME FIRST";
			return;
		}
		this.saving = true;
		try {
			const accepted = await submitLeaderboardScore(
				this.songId,
				this.difficulty,
				this.name,
				this.score,
				this.misses,
			);
			if (!accepted) {
				this.saving = false;
				this.saveError = "SCORE DID NOT MAKE THE TOP 10";
				return;
			}
			this.saved = true;
			this.game.transitions.change(StateName.Leaderboard, "forward", {
				songId: this.songId,
				difficulty: this.difficulty,
			});
		} catch (error) {
			this.saving = false;
			this.saveError =
				error instanceof Error ? error.message : "Could not save this score.";
		}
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
		if (this.qualifying && !this.saved) {
			if (this.game.input.isKeyPressed(Input.KEYS.ENTER) || clicked) {
				void this.saveScore();
				return;
			}
			if (this.game.input.isKeyPressed(Input.KEYS.ESCAPE)) {
				this.game.transitions.change(StateName.TitleScreen, "back");
			}
			return;
		}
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
		drawText(
			context,
			`Score: ${this.score}   Misses: ${this.misses}`,
			40,
			160,
			16,
			"#fff4d6",
		);
		if (this.qualifying) {
			context.fillStyle = "rgba(5, 18, 30, 0.9)";
			context.fillRect(40, 188, 256, 70);
			context.strokeStyle = "#ff6b57";
			context.lineWidth = 2;
			context.strokeRect(40, 188, 256, 70);
			drawText(context, "NEW HIGH SCORE", 48, 204, 8, "#ff6b57");
			drawText(context, "ENTER NAME (MAX 6):", 48, 222, 8, "#9ce5d8");
			drawText(context, `${this.name}_`, 48, 242, 12, "#fff4d6");
			const status = this.saving
				? "SAVING..."
				: this.saveError
					? this.saveError.toUpperCase()
					: "";
			if (status) {
				const shortened =
					status.length > 38 ? `${status.slice(0, 35)}...` : status;
				drawText(context, shortened, 48, 253, 8, "#ffb2a8");
			}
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
			this.qualifying ? "SAVE & VIEW BOARD" : "BACK TO TITLE",
			40,
			268,
			true,
			this.pressed && (this.game.transitions.transition?.elapsed ?? 1) < 0.1,
		);
		drawHint(
			context,
			this.qualifying
				? "TYPE YOUR NAME   BACKSPACE ERASES   ENTER SAVE   ESC SKIP"
				: "ENTER  RETURN TO TITLE    F  FULLSCREEN",
		);
	}
}
