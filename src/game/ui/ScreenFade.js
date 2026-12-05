import { Easing } from "../../../lib/Easing.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";

/** Fade through a warm color without changing the state machine. */
export default class ScreenFade {
	/** @param {boolean} [incoming] Whether the screen is fading in. */
	constructor(incoming = true) {
		this.time = 0;
		this.incoming = incoming;
		this.active = incoming;
	}

	/** @returns {void} Start fading out. */
	start() {
		this.time = 0;
		this.incoming = false;
		this.active = true;
	}

	/** @param {number} dt Elapsed seconds. @returns {boolean} Whether a fade-out finished. */
	update(dt) {
		if (!this.active) return false;
		this.time = Math.min(0.2, this.time + Math.max(0, dt));
		if (this.time < 0.2) return false;
		this.active = false;
		return !this.incoming;
	}

	/** @param {CanvasRenderingContext2D} context Canvas context. @returns {void} */
	render(context) {
		if (!this.active) return;
		const progress = Easing.easeInOutQuad(this.time, 0, 1, 0.2);
		context.fillStyle = `rgba(255, 202, 105, ${this.incoming ? 1 - progress : progress})`;
		context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
	}
}
