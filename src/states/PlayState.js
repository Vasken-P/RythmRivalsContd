import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, DEBUG_TOGGLE_KEY } from "@src/config.js";
import { ImageName, StateName } from "@src/enums.js";
import PlaySession from "../game/play/PlaySession.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "../game/ui/ScreenBackground.js";
import { drawHint, drawText } from "../game/ui/UiStyle.js";

/** Runs the four-lane rhythm demo. @extends {State<unknown>} */
export default class PlayState extends State {
	/** @type {PlaySession | null} */
	session = null;
	/** @type {string | null} */
	error = null;
	/** @type {GainNode | null} */
	output = null;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.output = this.game.sounds.getOutput();
		this.error = this.output
			? null
			: "Audio unavailable. Return to title and try again.";
	}

	/** @returns {void} */
	exit() {
		this.session?.dispose();
		this.session = null;
		this.output = null;
		this.game.animationsPaused = false;
		super.exit(); 
	}

	/** @param {number} _dt Elapsed seconds. @returns {void} */
	update(_dt) {
		const { debug, input, transitions } = this.game;
		if (input.isKeyPressed(DEBUG_TOGGLE_KEY))
			debug.setVisible(!debug.isVisible);
		if (
			this.error &&
			(input.isKeyPressed(Input.KEYS.ESCAPE) ||
				input.isKeyPressed(Input.KEYS.ENTER))
		) {
			transitions.change(StateName.TitleScreen, "back");
			return;
		}
		if (!this.session && this.output) {
			const output = this.output;
			this.session = new PlaySession(
				this.game.canvas.element,
				output,
				(paused) => {
					this.game.animationsPaused = paused;
				},
			);
		}
		if (!this.session) return;
		this.session.update();
		if (this.session.done) {
			transitions.change(StateName.GameOver, "forward", {
				score: this.session.engine.score,
				misses: this.session.engine.misses,
			});
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. @returns {void} */
	render(context) {
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.Menu,
			this.session?.clock.currentTime ?? 0,
			true,
		);
		renderSunlight(
			context,
			this.game.images,
			this.session?.clock.currentTime ?? 0,
		);
		const session = this.session;
		if (!session && this.error) {
			drawText(context, this.error, 40, CANVAS_HEIGHT / 2, 16, "#fff4d6");
			drawHint(context, "ENTER  RETURN    SHIFT+F  FULLSCREEN");
			return;
		}
		drawText(
			context,
			`Score: ${session?.engine.score ?? 0}    Combo: ${session?.engine.combo ?? 0}    Misses: ${session?.engine.misses ?? 0}`,
			12,
			25,
			16,
			"#fff4d6",
		);
		const laneWidth = 65;
		const left = (CANVAS_WIDTH - laneWidth * 4) / 2;
		const targetY = 280;
		context.fillStyle = "rgba(0, 0, 0, 0.82)";
		context.fillRect(left, 39, laneWidth * 4, targetY + 31 - 39);
		for (let lane = 0; lane < 4; lane++) {
			context.strokeStyle = "#555";
			context.strokeRect(
				left + lane * laneWidth,
				39,
				laneWidth,
				targetY + 31 - 39,
			);
			drawText(
				context,
				["A", "S", "D", "F"][lane],
				Math.round(left + (lane + 0.5) * laneWidth - 5),
				307,
				16,
				"#fff4d6",
			);
		}
		context.fillStyle = "#ffffff";
		context.fillRect(left, targetY - 2, laneWidth * 4, 4);
		for (const note of session?.engine.notes ?? []) {
			if (note.status !== "pending") continue;
			const y =
				targetY -
				((note.strumTime - (session?.conductor.songPosition ?? 0)) / 1500) *
					(targetY - 45);
			if (y < 45 || y > targetY + 25) continue;
			context.fillStyle = ["#ff758c", "#ffcb6b", "#81e6a3", "#79b8ff"][
				note.lane
			];
			context.fillRect(
				left + note.lane * laneWidth + 8,
				Math.round(y - 6),
				laneWidth - 16,
				12,
			);
		}
		const feedback = !session
			? "Preparing audio..."
			: session.paused
				? "PAUSED - P or Escape to resume"
				: session.feedback;
		drawHint(context, `${feedback}    SHIFT+F FULLSCREEN`);
		if (session && session.clock.output.context.state !== "running") {
			drawText(
				context,
				"Audio is suspended; pause and resume to retry.",
				40,
				65,
				8,
				"#fff4d6",
			);
		}
	}
}
