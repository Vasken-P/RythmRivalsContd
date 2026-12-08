import State from "@lib/State.js";
import Menu from "../game/ui/Menu.js";

/**
 * Shows the title until the player starts the game or opens the instructions.
 *
 * @extends {State<unknown>}
 */
export default class TitleScreenState extends State {
	/** @type {Menu | null} */
	menu = null;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		const initialPage =
			typeof props === "object" &&
			props !== null &&
			"menuPage" in props &&
			props.menuPage === "play"
				? "play"
				: "home";
		this.menu = new Menu(
			this.game,
			window.matchMedia("(prefers-reduced-motion: reduce)").matches,
			this.game.transitions,
			initialPage,
		);
	}

	/** @returns {void} */
	exit() {
		this.menu?.dispose();
		this.menu = null;
		this.game.canvas.element.setAttribute("aria-label", "Rhythm Rivals game");
		super.exit();
	}
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		this.menu?.update(_dt);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.menu?.render(context);
	}
}
