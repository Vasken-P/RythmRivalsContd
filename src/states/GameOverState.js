import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
import {
	isLeaderboardWorthy,
	LEADERBOARD_NAME_MAX_LENGTH,
	submitLeaderboardScore,
} from "../core/saving/Storage.js";
import {
	bossRushDefinitions,
	isBossRushRun,
} from "../config/bossRushes.js";
import { songDefinitions } from "../config/songs.js";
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
	showNamePrompt = false;
	saved = false;
	submissionComplete = false;
	name = "";
	saveError = "";
	saving = false;
	/** @type {string | null} */
	songId = null;
	/** @type {string | null} */
	difficulty = null;
	/** @type {import("../config/bossRushes.js").BossRushRun | null} */
	bossRush = null;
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
		this.showNamePrompt = false;
		this.saved = false;
		this.submissionComplete = false;
		this.name = "";
		this.saveError = "";
		this.saving = false;
		this.songId = null;
		this.difficulty = null;
		this.bossRush = null;
		this.score = 0;
		this.misses = 0;
		this.failed = false;
		this.removeNameInput();
		if (!props || typeof props !== "object") return;
		this.failed = "failed" in props && props.failed === true;
		this.bossRush =
			"bossRush" in props && isBossRushRun(props.bossRush)
				? props.bossRush
				: null;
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
			!this.bossRush &&
			this.songId !== null &&
			this.difficulty !== null &&
			isLeaderboardWorthy(
				this.songId,
				this.difficulty,
				this.score,
				this.misses,
			);
		if (this.qualifying) {
			this.showNamePrompt = true;
			this.onNameKeyDown = (event) => {
				if (
					event.repeat ||
					this.submissionComplete ||
					this.saving ||
					!this.showNamePrompt
				)
					return;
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
					this.saveError = "";
				} else if (event.key === "Backspace") {
					event.preventDefault();
					this.name = this.name.slice(0, -1);
					this.saveError = "";
				} else if (event.key === "Escape") {
					event.preventDefault();
				}
			};
			this.game.canvas.element.addEventListener("keydown", this.onNameKeyDown);
		}
	}

	/** @returns {void} Stop capturing name input. */
	removeNameInput() {
		if (this.onNameKeyDown)
			this.game.canvas.element.removeEventListener(
				"keydown",
				this.onNameKeyDown,
			);
		this.onNameKeyDown = null;
	}

	/** @returns {void} Reveal the result screen after prompt completion. */
	finishNamePrompt() {
		this.showNamePrompt = false;
		this.submissionComplete = true;
		this.removeNameInput();
		// Do not let the prompt's Enter confirmation also dismiss the results.
		this.game.input.isKeyPressed(Input.KEYS.ENTER);
	}

	/** @returns {void} Remove the name-entry listener when leaving. */
	exit() {
		this.removeNameInput();
		super.exit();
	}

	/** @returns {Promise<void>} Save a qualifying score with the entered name. */
	async saveScore() {
		if (
			!this.qualifying ||
			this.saved ||
			this.submissionComplete ||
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
				this.finishNamePrompt();
				return;
			}
			this.saved = true;
			this.finishNamePrompt();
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
		if (this.showNamePrompt && !this.submissionComplete) {
			if (this.game.input.isKeyPressed(Input.KEYS.ENTER) || clicked) {
				void this.saveScore();
				return;
			}
			if (this.game.input.isKeyPressed(Input.KEYS.ESCAPE)) {
				this.finishNamePrompt();
			}
			return;
		}
		if (
			this.bossRush &&
			!this.failed &&
			this.bossRush.index < this.bossRush.songIds.length - 1
		) {
			if (this.game.input.isKeyPressed(Input.KEYS.ENTER)) {
				const nextRush = {
					...this.bossRush,
					index: this.bossRush.index + 1,
				};
				this.game.transitions.change(StateName.Play, "gameplay", {
					songId: nextRush.songIds[nextRush.index],
					difficulty: nextRush.difficulty,
					bossRush: nextRush,
				});
			} else if (this.game.input.isKeyPressed(Input.KEYS.ESCAPE)) {
				this.game.transitions.change(StateName.TitleScreen, "back", {
					menuPage: "play",
				});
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
		if (this.showNamePrompt) {
			drawText(context, "NEW HIGH SCORE", 40, 65, 24, "#ff6b57");
			drawText(
				context,
				`Score: ${this.score}   Misses: ${this.misses}`,
				40,
				112,
				12,
				"#fff4d6",
			);
			drawText(context, "ENTER NAME (MAX 6):", 40, 164, 8, "#9ce5d8");
			context.fillStyle = "rgba(5, 18, 30, 0.9)";
			context.fillRect(40, 178, 256, 52);
			context.strokeStyle = "#ff6b57";
			context.lineWidth = 2;
			context.strokeRect(40, 178, 256, 52);
			drawText(context, `${this.name}_`, 48, 212, 12, "#fff4d6");
			if (this.saveError)
				drawText(context, this.saveError.toUpperCase(), 40, 250, 8, "#ffb2a8");
			drawButton(
				context,
				this.saving ? "SAVING..." : "SAVE SCORE",
				40,
				268,
				true,
			);
			drawHint(context, "TYPE NAME   BACKSPACE ERASES   ENTER SAVE   ESC SKIP");
			return;
		}
		const result = this.props;
		const failed =
			result &&
			typeof result === "object" &&
			"failed" in result &&
			result.failed === true;
		const rushSet = this.bossRush
			? Object.values(bossRushDefinitions).find(
					(set) => set.id === this.bossRush?.setId,
				)
			: null;
		drawText(
			context,
			failed
				? this.bossRush
					? "RUSH OVER"
					: "OUT OF HEALTH"
				: this.bossRush &&
						this.bossRush.index === this.bossRush.songIds.length - 1
					? "BOSS RUSH COMPLETE"
					: "SONG COMPLETE",
			40,
			65,
			24,
			"#fff4d6",
		);
		if (this.bossRush) {
			drawText(
				context,
				`${rushSet?.name.toUpperCase() ?? "BOSS RUSH"}  ${this.bossRush.index + 1}/${this.bossRush.songIds.length}`,
				40,
				112,
				8,
				"#9ce5d8",
			);
			if (
				!this.failed &&
				this.bossRush.index < this.bossRush.songIds.length - 1
			) {
				const nextSong =
					songDefinitions[this.bossRush.songIds[this.bossRush.index + 1]];
				drawText(
					context,
					`NEXT: ${nextSong?.name.toUpperCase() ?? "NEXT SONG"}`,
					40,
					132,
					8,
					"#9ce5d8",
				);
			}
		}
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
			const status = this.saving
				? "SAVING..."
				: this.saved
					? "SCORE SAVED - BOARD IN PLAY MENU"
					: this.saveError
						? this.saveError.toUpperCase()
						: "SCORE NOT SAVED";
			if (status) {
				const shortened =
					status.length > 38 ? `${status.slice(0, 35)}...` : status;
				drawText(context, `PLAYER: ${this.name}`, 48, 222, 8, "#9ce5d8");
				drawText(
					context,
					shortened,
					48,
					244,
					8,
					this.saved ? "#fff4d6" : "#ffb2a8",
				);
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
			this.bossRush &&
				!this.failed &&
				this.bossRush.index < this.bossRush.songIds.length - 1
				? "NEXT SONG"
				: this.qualifying && !this.submissionComplete
					? "RETRY SAVE"
					: "BACK TO TITLE",
			40,
			268,
			true,
			this.pressed && (this.game.transitions.transition?.elapsed ?? 1) < 0.1,
		);
		drawHint(
			context,
			this.bossRush &&
				!this.failed &&
				this.bossRush.index < this.bossRush.songIds.length - 1
				? "ENTER NEXT SONG   ESC ABANDON RUSH"
				: this.saved
					? "ENTER RETURN TO TITLE   PLAY MENU TO VIEW BOARD"
					: "ENTER  RETURN TO TITLE    F  FULLSCREEN",
		);
	}
}
