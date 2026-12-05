import { Easing } from "./Easing.js";

/** Coordinates state and menu transitions without changing the state machine. */
export default class TransitionManager {
	/** @param {import("./StateMachine.js").default} stateMachine State machine to navigate. */
	constructor(stateMachine) {
		this.stateMachine = stateMachine;
		/** @type {{ elapsed: number, before: number, after: number, switched: boolean, action: () => void, kind: "forward" | "back" | "gameplay" } | null} */
		this.transition = null;
	}

	/** @returns {boolean} Whether input must be ignored. */
	get active() {
		return this.transition !== null;
	}

	/** @param {() => void} action Change to perform at the transition midpoint. @param {"forward" | "back" | "gameplay"} [kind] Transition direction. @returns {void} */
	run(action, kind = "forward") {
		if (this.active) return;
		const before = kind === "gameplay" ? 0.5 : kind === "back" ? 0.2 : 0.225;
		const after = kind === "gameplay" ? 0.2 : before;
		this.transition = {
			elapsed: 0,
			before,
			after,
			switched: false,
			action,
			kind,
		};
	}

	/** @param {string} state Destination state. @param {"forward" | "back" | "gameplay"} [kind] Transition direction. @param {unknown} [props] Transition data. @returns {void} */
	change(state, kind = "forward", props) {
		this.run(() => this.stateMachine.change(state, props), kind);
	}

	/** @param {number} dt Elapsed seconds. @returns {void} */
	update(dt) {
		const transition = this.transition;
		if (!transition) return;
		transition.elapsed += Math.max(0, dt);
		if (!transition.switched && transition.elapsed >= transition.before) {
			transition.switched = true;
			transition.action();
		}
		if (transition.elapsed >= transition.before + transition.after) {
			this.transition = null;
		}
	}

	/** @param {CanvasRenderingContext2D} context Canvas context. @returns {void} */
	apply(context) {
		const transition = this.transition;
		if (!transition || transition.kind === "gameplay") return;
		const incoming = transition.switched;
		const duration = incoming ? transition.after : transition.before;
		const time = Math.min(
			duration,
			incoming ? transition.elapsed - transition.before : transition.elapsed,
		);
		const progress = Easing.easeInOutQuad(time, 0, 1, duration);
		const direction = transition.kind === "back" ? -1 : 1;
		context.translate(
			Math.round(direction * (incoming ? 40 * (1 - progress) : -40 * progress)),
			0,
		);
	}

	/** @param {CanvasRenderingContext2D} context Canvas context. @param {number} width Canvas width. @param {number} height Canvas height. @returns {void} */
	render(context, width, height) {
		const transition = this.transition;
		if (!transition) return;
		const incoming = transition.switched;
		const duration = incoming ? transition.after : transition.before;
		const time = Math.min(
			duration,
			incoming ? transition.elapsed - transition.before : transition.elapsed,
		);
		const progress = Easing.easeInOutQuad(time, 0, 1, duration);
		const alpha = incoming ? 1 - progress : progress;
		context.fillStyle = `rgba(255, 210, 63, ${alpha})`;
		context.fillRect(0, 0, width, height);
	}
}
