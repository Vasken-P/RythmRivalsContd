import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
import {
	disableHighscores,
	loadLocalLeaderboards,
} from "../core/saving/Storage.js";
import HighscorePromptScreen from "../game/ui/HighscorePromptScreen.js";
import Menu from "../game/ui/Menu.js";

let startupPromptAnswered = false;
const TITLE_REVEAL_DURATION = 0.75;

/**
 * Shows the title until the player starts the game or opens the instructions.
 *
 * @extends {State<unknown>}
 */
export default class TitleScreenState extends State {
	/** @type {Menu | null} */
	menu = null;

	/** @type {HighscorePromptScreen} */
	promptScreen = new HighscorePromptScreen();

	showPrompt = false;
	startupPromptPending = false;
	startupTitleRendered = false;
	promptSelection = 0;
	promptError = "";
	highscoresLoading = false;
	startupRevealTime = 0;
	/** @type {"home" | "play"} */
	initialPage = "home";
	/** @type {((event: KeyboardEvent) => void) | null} */
	onPromptKeyDown = null;
	/** @type {((event: MouseEvent) => void) | null} */
	onPromptClick = null;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.initialPage =
			typeof props === "object" &&
			props !== null &&
			"menuPage" in props &&
			props.menuPage === "play"
				? "play"
				: "home";
		this.startupPromptPending = !startupPromptAnswered;
		this.showPrompt = false;
		this.startupTitleRendered = false;
		this.promptSelection = 0;
		this.promptError = "";
		this.highscoresLoading = false;
		this.startupRevealTime = 0;
		this.createMenu();
	}

	/** @returns {void} Create the main menu after the startup choice. */
	createMenu() {
		this.menu = new Menu(
			this.game,
			window.matchMedia("(prefers-reduced-motion: reduce)").matches,
			this.game.transitions,
			this.initialPage,
		);
	}

	/** @returns {void} Listen for prompt actions on the initiating user gesture. */
	bindPromptInput() {
		this.onPromptKeyDown = (event) => {
			if (this.highscoresLoading || event.repeat) return;
			this.menu?.keyPresses.clear();
			this.game.input.isAnyKeyPressed();
			switch (event.key) {
				case "ArrowUp":
				case "ArrowLeft":
					event.preventDefault();
					this.promptSelection = 0;
					break;
				case "ArrowDown":
				case "ArrowRight":
					event.preventDefault();
					this.promptSelection = 1;
					break;
				case "Enter":
					event.preventDefault();
					this.choosePromptSelection();
					break;
				case "Escape":
					event.preventDefault();
					this.promptSelection = 1;
					this.choosePromptSelection();
					break;
			}
		};
		this.onPromptClick = (event) => {
			if (event.button !== 0 || this.highscoresLoading) return;
			const canvas = this.game.canvas.element;
			const rect = canvas.getBoundingClientRect();
			const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
			const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
			if (x < 192 || x >= 448) return;
			if (y >= 160 && y < 192) this.promptSelection = 0;
			else if (y >= 204 && y < 236) this.promptSelection = 1;
			else return;
			event.preventDefault();
			this.game.input.isMouseButtonPressed(Input.MOUSE.LEFT);
			this.menu?.keyPresses.clear();
			this.choosePromptSelection();
		};
		this.game.canvas.element.addEventListener("keydown", this.onPromptKeyDown);
		this.game.canvas.element.addEventListener("click", this.onPromptClick);
	}

	/** @returns {void} Apply the selected startup choice. */
	choosePromptSelection() {
		if (this.promptSelection === 1) {
			disableHighscores();
			this.finishPrompt();
			return;
		}
		this.highscoresLoading = true;
		this.promptError = "";
		void loadLocalLeaderboards()
			.then(() => this.finishPrompt())
			.catch((error) => {
				this.highscoresLoading = false;
				this.promptError =
					error instanceof Error ? error.message : String(error);
			});
	}

	/** @returns {void} Begin the modal after the title has rendered. */
	beginPrompt() {
		this.startupPromptPending = false;
		this.showPrompt = true;
		this.menu?.keyPresses.clear();
		this.game.input.isAnyKeyPressed();
		this.game.input.isMouseButtonPressed(Input.MOUSE.LEFT);
		this.bindPromptInput();
		this.game.canvas.element.setAttribute(
			"aria-label",
			"Would you like to play with highscores? Choose yes to load and save highscores in this browser, or no to play without highscores.",
		);
	}

	/** @returns {void} Continue to the title menu after resolving the choice. */
	finishPrompt() {
		startupPromptAnswered = true;
		this.showPrompt = false;
		this.highscoresLoading = false;
		if (this.onPromptKeyDown)
			this.game.canvas.element.removeEventListener(
				"keydown",
				this.onPromptKeyDown,
			);
		if (this.onPromptClick)
			this.game.canvas.element.removeEventListener("click", this.onPromptClick);
		this.onPromptKeyDown = null;
		this.onPromptClick = null;
	}

	/** @returns {void} */
	exit() {
		this.menu?.dispose();
		this.menu = null;
		if (this.onPromptKeyDown)
			this.game.canvas.element.removeEventListener(
				"keydown",
				this.onPromptKeyDown,
			);
		if (this.onPromptClick)
			this.game.canvas.element.removeEventListener("click", this.onPromptClick);
		this.onPromptKeyDown = null;
		this.onPromptClick = null;
		this.game.canvas.element.setAttribute("aria-label", "Rhythm Rivals game");
		super.exit();
	}
	/**
	 * @param {number} _dt Elapsed seconds.
	 * @returns {void}
	 */
	update(_dt) {
		const elapsed = Math.max(0, _dt);
		if (this.startupPromptPending) {
			this.startupRevealTime += elapsed;
			if (this.menu) this.menu.time += elapsed;
			if (
				this.startupRevealTime >= TITLE_REVEAL_DURATION &&
				this.startupTitleRendered
			)
				this.beginPrompt();
			return;
		}
		if (this.showPrompt) return;
		this.menu?.update(_dt);
	}

	/**
	 * @param {CanvasRenderingContext2D} context Rendering context.
	 * @returns {void}
	 */
	render(context) {
		this.menu?.render(context);
		if (this.startupPromptPending) this.startupTitleRendered = true;
		if (this.showPrompt) {
			this.promptScreen.render(
				context,
				this.promptSelection,
				this.promptError,
				this.highscoresLoading,
			);
		}
	}
}
