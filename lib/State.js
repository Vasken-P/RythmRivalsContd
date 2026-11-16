/**
 * Used as the base class for all of our states, so we don't have to
 * define empty methods in each of them. StateMachine requires each
 * State have a set of four "interface" methods that it can reliably call,
 * so by inheriting from this base state, our State classes will all have
 * at least empty versions of these methods even if we don't define them
 * ourselves in the actual classes. Runtime services are injected once; each
 * state receives only its transition-specific data through enter().
 *
 * @template [Props=Record<string, never>]
 */
export default class State {
	/** @type {GameServices} */
	game;

	/** @type {Props | undefined} */
	props;

	/**
	 * @param {GameServices} game Injected game services.
	 */
	constructor(game) {
		this.game = game;
	}

	/**
	 * @returns {Props}
	 */
	get activeProps() {
		if (!this.props) {
			throw new Error(`${this.constructor.name} has not been entered.`);
		}

		return this.props;
	}

	/**
	 * @param {Props} props Transition data for this state.
	 * @returns {void}
	 */
	enter(props) {
		this.props = props;
	}

	/** Clears transition data when leaving this state.
	 * @returns {void}
	 */
	exit() {
		this.props = undefined;
	}

	/**
	 * @param {number} _dt Time since the last frame.
	 * @returns {void}
	 */
	update(_dt) {}

	/**
	 * @param {CanvasRenderingContext2D} _context Rendering context.
	 * @returns {void}
	 */
	render(_context) {}
}
