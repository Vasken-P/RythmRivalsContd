import State from "./State.js";

/**
 * A state shown with StateStack.show(). It decides when it is finished by
 * calling close(), and the value it passes goes back to whoever is waiting.
 *
 * @template [Props=unknown] Transition data type.
 * @template [Result=void] Value handed to the code that showed this state.
 * @extends {State<Props>}
 */
export default class OverlayState extends State {
	/**
	 * Replaced by StateStack.show().
	 *
	 * @type {(result: Result) => void}
	 */
	close = () => {};
}
