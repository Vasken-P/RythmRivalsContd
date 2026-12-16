import { Easing } from "../../lib/Easing.js";
import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
import Timer from "../../lib/Timer.js";
import { songDefinitions } from "../config/songs.js";
import { getLeaderboard } from "../core/saving/Storage.js";
import { ImageName, StateName } from "../enums.js";
import LeaderboardScreen from "../game/ui/LeaderboardScreen.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "../game/ui/ScreenBackground.js";

const DIFFICULTIES = [
	"EasySingle",
	"MediumSingle",
	"HardSingle",
	"ExpertSingle",
];
const CAROUSEL_TWEEN_DURATION = 0.25;

/**
 * @typedef {{ id: string, name: string }} LeaderboardSong
 */
/** @typedef {{ name: string, score: number, misses: number }} LeaderboardEntry */

/**
 * Shows the persistent top ten for the selected song and difficulty.
 *
 * @extends {State<unknown>}
 */
export default class LeaderboardState extends State {
	/** @type {LeaderboardScreen} */
	screen = new LeaderboardScreen();

	/** @type {LeaderboardSong[]} */
	songs = [];

	/** @type {number} */
	songIndex = 0;

	/** @type {number} */
	difficultyIndex = 0;

	/** @type {"song" | "difficulty"} */
	activeCarousel = "song";

	/** @type {LeaderboardEntry[]} */
	entries = [];

	/** @type {number} */
	time = 0;

	/** @type {"song" | "difficulty" | null} */
	animationTarget = null;

	/** @type {number} */
	animationDirection = 1;

	/** @type {number} */
	animationProgress = 1;

	/** @type {Timer} */
	carouselTimer = new Timer();

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.songs = Object.entries(songDefinitions).map(([id, song]) => ({
			id,
			name: song.name,
		}));
		const selectedSongId =
			typeof props === "object" &&
			props !== null &&
			"songId" in props &&
			typeof props.songId === "string"
				? props.songId
				: null;
		const requestedSongIndex = this.songs.findIndex(
			(song) => song.id === selectedSongId,
		);
		this.songIndex = Math.max(0, requestedSongIndex);
		const selectedDifficulty =
			typeof props === "object" &&
			props !== null &&
			"difficulty" in props &&
			typeof props.difficulty === "string"
				? props.difficulty
				: "EasySingle";
		const requestedDifficultyIndex = DIFFICULTIES.indexOf(selectedDifficulty);
		this.difficultyIndex = Math.max(0, requestedDifficultyIndex);
		this.activeCarousel = "song";
		this.time = 0;
		this.animationTarget = null;
		this.animationProgress = 1;
		this.carouselTimer.cancelAll();
		this.refreshEntries();
		this.announce();
	}

	/** @returns {void} Cancel animations when leaving the board. */
	exit() {
		this.carouselTimer.cancelAll();
		super.exit();
	}

	/** @returns {string} The selected song ID. */
	get currentSongId() {
		return this.songs[this.songIndex].id;
	}

	/** @returns {string} The selected difficulty section. */
	get currentDifficulty() {
		return DIFFICULTIES[this.difficultyIndex];
	}

	/** @returns {void} Refresh scores for the current song and difficulty. */
	refreshEntries() {
		this.entries = getLeaderboard(this.currentSongId, this.currentDifficulty);
	}

	/** @returns {void} Update the accessible board description. */
	announce() {
		this.game.canvas.element.setAttribute(
			"aria-label",
			`Rhythm Rivals leaderboard. ${this.songs[this.songIndex].name}, ${this.currentDifficulty.replace(/Single$/, "")}. Use up and down to select song or difficulty, left and right or A and D to change, Escape to return to the play menu.`,
		);
	}

	/**
	 * @param {"song" | "difficulty"} target Carousel to animate.
	 * @param {-1 | 1} direction Selection direction.
	 * @returns {void}
	 */
	animateCarousel(target, direction) {
		this.carouselTimer.cancelAll();
		this.animationTarget = target;
		this.animationDirection = direction;
		this.animationProgress = 0;
		this.carouselTimer.tween(
			this,
			{ animationProgress: 1 },
			CAROUSEL_TWEEN_DURATION,
			{
				easing: Easing.easeInOutQuad,
				callback: () => {
					this.animationTarget = null;
				},
			},
		);
	}

	/**
	 * @param {-1 | 1} direction Selection direction.
	 * @returns {void}
	 */
	select(direction) {
		if (this.activeCarousel === "song") {
			this.songIndex =
				(this.songIndex + direction + this.songs.length) % this.songs.length;
		} else {
			this.difficultyIndex =
				(this.difficultyIndex + direction + DIFFICULTIES.length) %
				DIFFICULTIES.length;
		}
		this.animateCarousel(this.activeCarousel, direction);
		this.refreshEntries();
		this.announce();
	}

	/** @returns {void} Return to the play menu. */
	returnToPlayMenu() {
		this.game.transitions.change(StateName.TitleScreen, "back", {
			menuPage: "play",
		});
	}

	/** @param {number} dt Elapsed seconds. @returns {void} */
	update(dt) {
		const elapsed = Math.max(0, dt);
		this.time += elapsed;
		this.carouselTimer.update(elapsed);
		if (this.game.transitions.active) return;

		const { input } = this.game;
		const mouse = input.getMousePosition();
		const clicked = input.isMouseButtonPressed(Input.MOUSE.LEFT);
		if (
			clicked &&
			mouse.x >= 526 &&
			mouse.x <= 630 &&
			mouse.y >= 8 &&
			mouse.y < 32
		) {
			this.returnToPlayMenu();
			return;
		}
		if (input.isKeyPressed(Input.KEYS.ESCAPE)) {
			this.returnToPlayMenu();
			return;
		}
		if (input.isKeyPressed(Input.KEYS.ARROW_UP)) {
			this.activeCarousel = "song";
			this.announce();
		} else if (input.isKeyPressed(Input.KEYS.ARROW_DOWN)) {
			this.activeCarousel = "difficulty";
			this.announce();
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_LEFT) ||
			input.isKeyPressed(Input.KEYS.A)
		) {
			this.select(-1);
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_RIGHT) ||
			input.isKeyPressed(Input.KEYS.D)
		) {
			this.select(1);
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. @returns {void} */
	render(context) {
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.Menu,
			this.time,
		);
		renderSunlight(context, this.game.images, this.time);
		this.screen.render(context, {
			songNames: this.songs.map((song) => song.name),
			songIndex: this.songIndex,
			difficultyNames: DIFFICULTIES.map((difficulty) =>
				difficulty.replace(/Single$/, ""),
			),
			difficultyIndex: this.difficultyIndex,
			activeCarousel: this.activeCarousel,
			animation: {
				target: this.animationTarget,
				direction: this.animationDirection,
				progress: this.animationProgress,
			},
			entries: this.entries,
		});
	}
}
