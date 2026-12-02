import Input from "@lib/Input.js";
import State from "@lib/State.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, DEBUG_TOGGLE_KEY } from "@src/config.js";
import { StateName } from "@src/enums.js";
import PlaySession from "../game/play/PlaySession.js";

/** Runs the four-lane rhythm demo. @extends {State<unknown>} */
export default class PlayState extends State {
	/** @type {PlaySession | null} */
	session = null;
	/** @type {string | null} */
	error = null;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		const output = this.game.sounds.getOutput();
		this.error = output
			? null
			: "Audio unavailable. Return to title and try again.";
		if (output)
			this.session = new PlaySession(this.game.canvas.element, output);
	}

	/** @returns {void} */
	exit() {
		this.session?.dispose();
		this.session = null;
		super.exit();
	}

	/** @param {number} _dt Elapsed seconds. @returns {void} */
	update(_dt) {
		const { debug, input, stateMachine } = this.game;
		if (input.isKeyPressed(DEBUG_TOGGLE_KEY))
			debug.setVisible(!debug.isVisible);
		if (this.error && input.isKeyPressed(Input.KEYS.ESCAPE)) {
			stateMachine.change(StateName.TitleScreen);
			return;
		}
		if (!this.session) return;
		this.session.update();
		if (this.session.done) {
			stateMachine.change(StateName.GameOver, {
				score: this.session.engine.score,
				misses: this.session.engine.misses,
			});
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. @returns {void} */
	render(context) {
		context.fillStyle = "white";
		context.textAlign = "center";
		context.font = "16px sans-serif";
		const session = this.session;
		if (!session) {
			context.fillText(
				this.error ?? "Preparing audio...",
				CANVAS_WIDTH / 2,
				CANVAS_HEIGHT / 2,
			);
			return;
		}
		context.fillText(
			`Score: ${session.engine.score}    Combo: ${session.engine.combo}    Misses: ${session.engine.misses}`,
			CANVAS_WIDTH / 2,
			25,
		);
		const laneWidth = 65;
		const left = (CANVAS_WIDTH - laneWidth * 4) / 2;
		const targetY = 280;
		for (let lane = 0; lane < 4; lane++) {
			context.strokeStyle = "#555";
			context.strokeRect(left + lane * laneWidth, 45, laneWidth, targetY - 45);
			context.fillStyle = "#ccc";
			context.fillText(
				["A", "S", "D", "F"][lane],
				left + (lane + 0.5) * laneWidth,
				307,
			);
		}
		context.fillStyle = "#ffffff";
		context.fillRect(left, targetY - 2, laneWidth * 4, 4);
		for (const note of session.engine.notes) {
			if (note.status !== "pending") continue;
			const y =
				targetY -
				((note.strumTime - session.conductor.songPosition) / 1500) *
					(targetY - 45);
			if (y < 45 || y > targetY + 25) continue;
			context.fillStyle = ["#ff758c", "#ffcb6b", "#81e6a3", "#79b8ff"][
				note.lane
			];
			context.fillRect(
				left + note.lane * laneWidth + 8,
				y - 6,
				laneWidth - 16,
				12,
			);
		}
		context.fillStyle = "white";
		context.fillText(
			session.paused ? "PAUSED - P or Escape to resume" : session.feedback,
			CANVAS_WIDTH / 2,
			335,
		);
		if (session.clock.output.context.state !== "running") {
			context.fillText(
				"Audio is suspended; pause and resume to retry.",
				CANVAS_WIDTH / 2,
				65,
			);
		}
	}
}
