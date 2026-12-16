import Input from "../../../lib/Input.js";
import TransitionManager from "../../../lib/TransitionManager.js";
import {
	getLaneBindings,
	isLaneKey,
	laneLabel,
	setLaneBinding,
} from "../../core/input/LaneInput.js";
import {
	disableHighscores,
	isHighscoresEnabled,
	loadLocalLeaderboards,
} from "../../core/saving/Storage.js";
import { ImageName, StateName } from "../../enums.js";
import { toggleFullscreen } from "./Fullscreen.js";
import { renderScreenBackground, renderSunlight } from "./ScreenBackground.js";
import { drawButton, drawHint, drawMenuPanel, drawText } from "./UiStyle.js";

/** @typedef {"home" | "play" | "options" | "credits" | "exit"} MenuPage */

const MENU_KEYS = [
	Input.KEYS.ENTER,
	Input.KEYS.SPACE,
	Input.KEYS.ESCAPE,
	Input.KEYS.ARROW_UP,
	Input.KEYS.ARROW_DOWN,
	Input.KEYS.ARROW_LEFT,
	Input.KEYS.ARROW_RIGHT,
	Input.KEYS.I,
];

/** Canvas menu with keyboard and mouse navigation. */
export default class Menu {
	/**
	 * @param {GameServices} game Game services.
	 * @param {boolean} reducedMotion Whether to minimize animation.
	 * @param {TransitionManager} [transitions] Shared transition manager.
	 * @param {"home" | "play"} [initialPage] Menu page to open on.
	 */
	constructor(game, reducedMotion, transitions, initialPage = "home") {
		this.game = game;
		this.reducedMotion = reducedMotion;
		this.ownsTransitions = !transitions;
		this.transitions = transitions ?? new TransitionManager(game.stateMachine);
		/** @type {MenuPage} */
		this.page = initialPage;
		this.selected = 0;
		this.time = 0;
		this.pressTime = 0;
		this.message = "";
		this.lanes = getLaneBindings();
		this.lane = 0;
		this.binding = false;
		this.highscoresLoading = false;
		this.lastMouse = { x: -1, y: -1 };
		/** @type {Set<string>} */
		this.keyPresses = new Set();
		/** @param {KeyboardEvent} event Keyboard input. */
		this.onKeyDown = (event) => {
			const key = event.key.toUpperCase();
			if (this.binding) {
				event.preventDefault();
				if (event.repeat) return;
				if (event.code === "Escape") {
					this.binding = false;
					this.message = "BINDING CANCELLED";
				} else if (
					!event.ctrlKey &&
					!event.altKey &&
					!event.metaKey &&
					!event.shiftKey &&
					isLaneKey(event.code)
				) {
					const saved = setLaneBinding(this.lane, event.code);
					this.lanes = getLaneBindings();
					this.binding = false;
					this.message = saved
						? "CONTROL SAVED"
						: "CONTROL NOT SAVED FOR NEXT VISIT";
				} else {
					this.message = "KEY UNAVAILABLE. TRY ANOTHER";
				}
				this.announce();
				return;
			}
			if (MENU_KEYS.map((item) => item.toUpperCase()).includes(key)) {
				event.preventDefault();
				if (
					!event.repeat &&
					!this.transitions.active &&
					this.page === "options" &&
					this.selected === 0 &&
					(key === "ENTER" || key === " ")
				) {
					this.pressTime = 0.1;
					void toggleFullscreen();
					return;
				}
				if (
					!event.repeat ||
					key === "ARROWUP" ||
					key === "ARROWDOWN" ||
					key === "ARROWLEFT" ||
					key === "ARROWRIGHT"
				) {
					this.keyPresses.add(key);
				}
			}
		};
		/** @param {MouseEvent} event Mouse input. @returns {void} */
		this.onMouseDown = (event) => {
			if (
				event.button !== 0 ||
				this.page !== "options" ||
				this.transitions.active
			)
				return;
			const rect = game.canvas.element.getBoundingClientRect();
			const x =
				((event.clientX - rect.left) / rect.width) * game.canvas.element.width;
			const y =
				((event.clientY - rect.top) / rect.height) * game.canvas.element.height;
			if (x < 40 || x > 300 || y < this.listTop || y >= this.listTop + 32)
				return;
			game.input.isMouseButtonPressed(Input.MOUSE.LEFT);
			this.selected = 0;
			this.pressTime = 0.1;
			this.announce();
			void toggleFullscreen();
		};
		/** @returns {void} Refresh accessible fullscreen status. */
		this.onFullscreenChange = () => this.announce();
		game.canvas.element.addEventListener("keydown", this.onKeyDown);
		game.canvas.element.addEventListener("mousedown", this.onMouseDown);
		if (typeof document !== "undefined")
			document.addEventListener("fullscreenchange", this.onFullscreenChange);
		this.announce();
	}

	/** @returns {void} Remove the menu's keyboard listener. */
	dispose() {
		this.game.canvas.element.removeEventListener("keydown", this.onKeyDown);
		this.game.canvas.element.removeEventListener("mousedown", this.onMouseDown);
		if (typeof document !== "undefined")
			document.removeEventListener("fullscreenchange", this.onFullscreenChange);
	}

	/** @returns {{ label: string, detail: string }[]} Options on the current page. */
	get items() {
		switch (this.page) {
			case "home":
				return [
					{ label: "PLAY", detail: "CHOOSE YOUR MODE" },
					{ label: "OPTIONS", detail: "CONTROLS & SETTINGS" },
					{ label: "INSTRUCTIONS", detail: "LEARN THE BASICS" },
					{ label: "CREDITS", detail: "ABOUT THE GAME" },
					{ label: "EXIT", detail: "LEAVE THE GAME" },
				];
			case "play":
				return [
					{
						label: "SINGLEPLAYER",
						detail: "CHOOSE A SONG",
					},
					{ label: "BOSS RUSH", detail: "GOOD KID SETS" },
					{ label: "MULTIPLAYER", detail: "COMING SOON" },
					{ label: "LEADERBOARD", detail: "TOP SONG SCORES" },
					{ label: "BACK", detail: "RETURN TO MAIN MENU" },
				];
			case "options":
				return [
					{
						label: `FULLSCREEN: ${typeof document !== "undefined" && document.fullscreenElement ? "ON" : "OFF"}`,
						detail: "TOGGLE FULLSCREEN",
					},
					{
						label: `LANE ${this.lane + 1}: ${laneLabel(this.lanes[this.lane])}`,
						detail: "LEFT OR RIGHT SELECTS A LANE. ENTER CHANGES THE KEY",
					},
					{
						label: `HIGHSCORES: ${this.highscoresLoading ? "LOADING" : isHighscoresEnabled() ? "ON" : "OFF"}`,
						detail: "TOGGLE SCORE SERVICE. SAVED SCORES ARE KEPT",
					},
					{ label: "BACK", detail: "RETURN TO MAIN MENU" },
				];
			default:
				return [{ label: "BACK", detail: "RETURN TO MAIN MENU" }];
		}
	}

	/** @returns {number} Top position of the current list. */
	get listTop() {
		return this.page === "home"
			? 120
			: this.page === "play"
				? 123
				: this.page === "options"
					? 202
					: 268;
	}

	/** @returns {number} Vertical spacing between menu rows. */
	get itemSpacing() {
		return this.page === "options" ? 34 : 40;
	}

	/** @returns {void} Keep the canvas's accessible name in sync with selection. */
	announce() {
		this.game.canvas.element.setAttribute(
			"data-rebinding",
			String(this.binding),
		);
		const description =
			this.page === "options"
				? `Lanes ${this.lanes.map(laneLabel).join(" ")}. Pause P or Escape. F toggles fullscreen. ${this.binding ? `Press a key for lane ${this.lane + 1}, or Escape to cancel.` : this.message}`
				: this.page === "exit"
					? "Close the browser tab or window to exit."
					: "";
		this.game.canvas.element.setAttribute(
			"aria-label",
			`Rhythm Rivals ${this.page} menu. ${this.items[this.selected].label} selected. ${this.items[this.selected].detail}. ${description} Use arrow keys and Enter.`,
		);
	}

	/** @param {MenuPage | "start" | "instructions"} page Destination. @returns {void} */
	go(page) {
		if (page === "start") {
			this.transitions.change(StateName.SongSelect, "forward");
			return;
		}
		if (page === "instructions") {
			this.transitions.change(StateName.Instructions, "forward");
			return;
		}
		this.transitions.run(
			() => {
				this.page = page;
				this.selected = 0;
				this.message = "";
				this.binding = false;
				this.pressTime = 0;
				this.announce();
			},
			page === "home" ? "back" : "forward",
		);
	}

	/** @returns {void} Activate the selected menu item. */
	activate() {
		this.pressTime = 0.1;
		if (this.page === "home") {
			switch (this.selected) {
				case 0:
					this.go("play");
					break;
				case 1:
					this.go("options");
					break;
				case 2:
					this.go("instructions");
					break;
				case 3:
					this.go("credits");
					break;
				case 4:
					this.go("exit");
					break;
			}
		} else if (this.page === "play" && this.selected === 0) {
			this.go("start");
		} else if (this.page === "play" && this.selected === 1) {
			this.transitions.change(StateName.BossRushSelect, "forward");
		} else if (this.page === "play" && this.selected === 2) {
			this.message = "MULTIPLAYER IS COMING SOON";
			this.transitions.run(() => {}, "forward");
			if (this.ownsTransitions && this.reducedMotion)
				this.transitions.update(1);
		} else if (this.page === "play" && this.selected === 3) {
			this.transitions.change(StateName.Leaderboard, "forward");
		} else if (this.page === "options" && this.selected === 0) {
			void toggleFullscreen();
		} else if (this.page === "options" && this.selected === 1) {
			this.binding = true;
			this.message = "PRESS A KEY. ESC CANCELS";
			this.announce();
		} else if (this.page === "options" && this.selected === 2) {
			this.toggleHighscores();
		} else {
			this.go("home");
		}
	}

	/** @returns {void} Toggle score saving while preserving saved leaderboard data. */
	toggleHighscores() {
		if (this.highscoresLoading) return;
		if (isHighscoresEnabled()) {
			disableHighscores();
			this.message = "HIGHSCORES OFF. SAVED SCORES KEPT";
			this.announce();
			return;
		}

		this.highscoresLoading = true;
		this.message = "LOADING HIGHSCORES...";
		this.announce();
		void loadLocalLeaderboards()
			.then(() => {
				this.message = "HIGHSCORES ON";
			})
			.catch((error) => {
				this.message = error instanceof Error ? error.message : String(error);
			})
			.finally(() => {
				this.highscoresLoading = false;
				this.announce();
			});
	}

	/** @param {number} dt Elapsed seconds. @returns {void} */
	update(dt) {
		const { input } = this.game;
		const keys = new Set(this.keyPresses);
		this.keyPresses.clear();
		for (const key of MENU_KEYS) input.isKeyPressed(key);
		const pressed = (/** @type {string} */ key) => keys.has(key.toUpperCase());
		const elapsed = Math.max(0, Math.min(dt, 0.1));
		this.time += elapsed;
		this.pressTime = Math.max(0, this.pressTime - elapsed);
		if (this.transitions.active) {
			if (this.ownsTransitions)
				this.transitions.update(this.reducedMotion ? 1 : elapsed);
			input.isMouseButtonPressed(Input.MOUSE.LEFT);
			return;
		}
		if (this.binding) {
			input.isMouseButtonPressed(Input.MOUSE.LEFT);
			return;
		}
		if (pressed(Input.KEYS.I) && this.page === "home") {
			this.go("instructions");
			return;
		}
		if (pressed(Input.KEYS.ESCAPE) && this.page !== "home") {
			this.go("home");
			return;
		}
		const previous = this.selected;
		if (
			this.page === "options" &&
			this.selected === 1 &&
			(pressed(Input.KEYS.ARROW_LEFT) || pressed(Input.KEYS.ARROW_RIGHT))
		) {
			this.lane = (this.lane + (pressed(Input.KEYS.ARROW_LEFT) ? 7 : 1)) % 8;
			this.message = "";
			this.announce();
		}
		if (pressed(Input.KEYS.ARROW_DOWN)) {
			this.selected = (this.selected + 1) % this.items.length;
		} else if (pressed(Input.KEYS.ARROW_UP)) {
			this.selected =
				(this.selected + this.items.length - 1) % this.items.length;
		}
		const mouse = input.getMousePosition();
		const mouseMoved =
			mouse.x !== this.lastMouse.x || mouse.y !== this.lastMouse.y;
		this.lastMouse = { ...mouse };
		const hovered =
			mouse.x >= 40 && mouse.x <= 300
				? Math.floor((mouse.y - this.listTop) / this.itemSpacing)
				: -1;
		if (
			mouseMoved &&
			hovered >= 0 &&
			hovered < this.items.length &&
			mouse.y < this.listTop + hovered * this.itemSpacing + 32
		) {
			this.selected = hovered;
		}
		if (this.selected !== previous) {
			this.message = "";
			this.announce();
		}
		const clicked = input.isMouseButtonPressed(Input.MOUSE.LEFT);
		if (
			clicked &&
			this.page === "options" &&
			mouse.x >= 40 &&
			mouse.x < 296 &&
			mouse.y >= 140 &&
			mouse.y < 180
		) {
			this.lane = Math.floor((mouse.x - 40) / 32);
			this.selected = 1;
			this.message = "";
			this.announce();
			return;
		}
		const clickedItem =
			clicked &&
			hovered >= 0 &&
			hovered < this.items.length &&
			mouse.y < this.listTop + hovered * 40 + 32;
		if (pressed(Input.KEYS.ENTER) || pressed(Input.KEYS.SPACE) || clickedItem) {
			if (clickedItem) this.selected = hovered;
			this.activate();
		}
	}

	/** @param {CanvasRenderingContext2D} context Canvas context. @returns {void} */
	render(context) {
		context.save();
		const background =
			this.page === "play"
				? this.selected === 2
					? ImageName.Multiplayer
					: ImageName.SongSelect
				: this.page === "home"
					? this.selected === 1
						? ImageName.SettingsScene
						: this.selected === 2
							? ImageName.InstructionsScene
							: ImageName.Menu
					: this.page === "options"
						? ImageName.SettingsScene
						: ImageName.Options;
		renderScreenBackground(
			context,
			this.game.images,
			background,
			this.reducedMotion ? 0 : this.time,
		);
		renderSunlight(
			context,
			this.game.images,
			this.reducedMotion ? 0 : this.time,
		);
		drawMenuPanel(context);
		const heading =
			this.page === "home"
				? "RHYTHM"
				: this.page === "play"
					? "CHOOSE"
					: this.page === "options"
						? "OPTIONS"
						: this.page === "credits"
							? "CREDITS"
							: "EXIT";
		const subheading =
			this.page === "home"
				? "RIVALS"
				: this.page === "play"
					? "YOUR MODE"
					: this.page === "options"
						? "CONTROLS"
						: this.page === "credits"
							? "THE TEAM"
							: "THE STAGE";
		const bob = this.reducedMotion ? 0 : Math.round(Math.sin(this.time) * 2);
		for (const { text, y, color } of [
			{ text: heading, y: 60 + bob, color: "#fff4d6" },
			{ text: subheading, y: 100 + bob, color: "#ff6b57" },
		]) {
			drawText(context, text, 42, y + 2, 32, "#0e2a38");
			drawText(context, text, 40, y, 32, color);
		}

		if (
			this.page === "options" ||
			this.page === "exit" ||
			this.page === "credits"
		) {
			const lines =
				this.page === "options"
					? []
					: this.page === "credits"
						? ["XAVIER MOHAMMED", "VASKEN POITRAS", "CREDITS TO BE CONFIRMED."]
						: ["CLOSE THIS BROWSER TAB", "OR WINDOW TO EXIT."];
			lines.forEach((line, index) => {
				drawText(context, line, 40, 157 + index * 26, 16, "#fff4d6");
			});
		}
		if (this.page === "options") {
			this.lanes.forEach((code, index) => {
				const x = 40 + index * 32;
				context.fillStyle = index === this.lane ? "#ffd23f" : "#1d727c";
				context.fillRect(x, 140, 30, 40);
				drawText(context, String(index + 1), x + 3, 151, 8, "#fff4d6");
				drawText(context, laneLabel(code), x + 2, 170, 8, "#fff4d6");
			});
			drawText(context, "PAUSE P / ESC", 40, 194, 8, "#fff4d6");
		}
		this.items.forEach((item, index) => {
			const selected = index === this.selected;
			const flashing =
				this.pressTime > 0 &&
				(!this.transitions.active ||
					(this.transitions.transition?.elapsed ?? 0) < 0.1);
			drawButton(
				context,
				item.label,
				40,
				this.listTop + index * this.itemSpacing,
				selected,
				selected && flashing,
			);
		});
		drawHint(
			context,
			this.message ||
				(this.page === "options"
					? "LEFT / RIGHT LANE   ENTER CHANGE   CLICK LANE   ESC BACK"
					: "UP / DOWN SELECT   ENTER CONFIRM   ESC BACK   F FULLSCREEN"),
		);
		context.restore();
	}
}
