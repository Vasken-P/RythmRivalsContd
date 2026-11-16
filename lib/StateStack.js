import State from "./State.js";

/**
 * Keeps states in a pile. Only the top state updates, but every state renders
 * from the bottom up, so a textbox can sit on top of the battle it belongs to.
 * Pushing keeps the state underneath intact for when the top state is popped.
 */
export default class StateStack {
	/** @type {State<unknown>[]} */
	states = [];

	/**
	 * @returns {State<unknown> | undefined} State on top of the stack.
	 */
	top() {
		return this.states.at(-1);
	}

	/**
	 * Adds a state to the top of the stack.
	 *
	 * @template Props
	 * @param {State<Props>} state New state instance.
	 * @param {Props} [props] Transition data for the state.
	 * @returns {void}
	 */
	push(state, props) {
		this.states.push(state);
		state.enter(/** @type {Props} */ (props ?? {}));
	}

	/**
	 * Removes the top state.
	 *
	 * @returns {State<unknown> | undefined} State that was removed.
	 */
	pop() {
		const state = this.states.pop();

		state?.exit();

		return state;
	}

	/**
	 * Pushes a state, waits for it to call close(), then pops it. Code after the
	 * await runs before the next frame, so the following state replaces this one
	 * without a gap on screen.
	 *
	 * @template Props
	 * @template Result
	 * @param {OverlayState<Props, Result>} state New state instance.
	 * @param {Props} [props] Transition data for the state.
	 * @returns {Promise<Result>} Value the state passed to close().
	 */
	async show(state, props) {
		/** @type {Promise<Result>} */
		const closed = new Promise((resolve) => {
			state.close = resolve;
		});

		this.push(state, props);

		const result = await closed;

		this.pop();

		return result;
	}

	/**
	 * Updates the top state.
	 *
	 * @param {number} dt Elapsed seconds.
	 * @returns {void}
	 */
	update(dt) {
		this.top()?.update(dt);
	}

	/**
	 * Renders every state from the bottom up.
	 *
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.states.forEach((state) => {
			state.render(context);
		});
	}
}
