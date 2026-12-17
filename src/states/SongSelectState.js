import { Easing } from "../../lib/Easing.js";
import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
import Timer from "../../lib/Timer.js";
import {
	getCollectionOptions,
	isCollectionId,
} from "../config/collections.js";
import { songDefinitions } from "../config/songs.js";
import { CANVAS_WIDTH } from "../config.js";
import ChartParser from "../core/chart/ChartParser.js";
import RoomClient from "../core/multiplayer/RoomClient.js";
import { ImageName, StateName } from "../enums.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "../game/ui/ScreenBackground.js";
import SongSelectScreen from "../game/ui/SongSelectScreen.js";

const DIFFICULTIES = [
	"EasySingle",
	"MediumSingle",
	"HardSingle",
	"ExpertSingle",
];
const CAROUSEL_TWEEN_DURATION = 0.25;
const CAROUSEL_VISIBLE_SLOTS = [-1, 0, 1];

/**
 * @typedef {object} CarouselItem
 * @property {number} songIndex Catalog index for this displayed song.
 * @property {number} slot Position relative to the selected song.
 * @property {number} y Current vertical baseline.
 * @property {number} opacity Current visibility.
 */

/**
 * @typedef {object} SongChoice
 * @property {string} id Song catalog ID.
 * @property {import("@src/config/songs.js").SongDefinition} song Song data.
 */

/**
 * Lets the player select a song and a difficulty from that song's chart.
 *
 * @extends {State<unknown>}
 */
export default class SongSelectState extends State {
	/** @type {SongSelectScreen} */
	screen = new SongSelectScreen();

	/** @type {SongChoice[]} */
	songs = [];

	/** @type {readonly import("../config/collections.js").SongCollection[]} */
	collections = [];

	/** @type {string[]} */
	difficulties = [];

	/** @type {SongMetadata | null} */
	metadata = null;

	/** @type {number} */
	selectedSongIndex = 0;

	/** @type {number} */
	selectedCollectionIndex = 0;

	/** @type {string} */
	selectedDifficulty = "";

	/** @type {boolean} */
	loading = false;

	/** @type {string | null} */
	error = null;

	/** @type {number} */
	time = 0;

	/** @type {number} */
	loadGeneration = 0;

	/** @type {Timer} */
	carouselTimer = new Timer();

	/** @type {CarouselItem[]} */
	carouselItems = [];

	/** @type {{ client: import("../core/multiplayer/RoomClient.js").default, roomCode: string, host: boolean } | null} */
	multiplayer = null;

	startingMultiplayer = false;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.multiplayer =
			typeof props === "object" &&
			props !== null &&
			"multiplayer" in props &&
			isMultiplayerSessionInfo(props.multiplayer) &&
			props.multiplayer.host
				? props.multiplayer
				: null;
		this.startingMultiplayer = false;
		this.collections = getCollectionOptions();
		const collectionId =
			typeof props === "object" &&
			props !== null &&
			"collectionId" in props &&
			isCollectionId(props.collectionId)
				? props.collectionId
				: null;
		const requestedCollectionIndex = this.collections.findIndex(
			(collection) => collection.id === collectionId,
		);
		this.selectedCollectionIndex = Math.max(0, requestedCollectionIndex);
		this.songs = this.currentCollection.songIds.map((id) => ({
			id,
			song: songDefinitions[id],
		}));
		this.difficulties = [];
		this.metadata = null;
		const songId =
			typeof props === "object" &&
			props !== null &&
			"songId" in props &&
			typeof props.songId === "string"
				? props.songId
				: null;
		const requestedSongIndex = this.songs.findIndex(
			(choice) => choice.id === songId,
		);
		this.selectedSongIndex = Math.max(0, requestedSongIndex);
		this.selectedDifficulty = this.currentChoice.song.difficulty;
		this.loading = false;
		this.error = null;
		this.time = 0;
		this.carouselTimer.cancelAll();
		this.resetCarousel();
		this.game.canvas.element.setAttribute(
			"aria-label",
			`Rhythm Rivals song selection. ${this.currentCollection.name} collection. Click the collection arrows to filter songs. Use up and down or W and S to choose a song, left and right or A and D to choose difficulty, Enter to play, or Escape to go back.`,
		);
		this.loadSelectedChart();
	}

	/** @returns {SongChoice} Current song. */
	get currentChoice() {
		return this.songs[this.selectedSongIndex];
	}

	/** @returns {import("../config/collections.js").SongCollection} Current collection. */
	get currentCollection() {
		return this.collections[this.selectedCollectionIndex];
	}

	/** @returns {void} Invalidate pending chart requests when leaving. */
	exit() {
		this.loadGeneration++;
		this.loading = false;
		this.carouselTimer.cancelAll();
		this.multiplayer = null;
		super.exit();
	}

	/** @returns {void} Create the selected song and its neighboring carousel slots. */
	resetCarousel() {
		this.carouselItems = [-1, 0, 1, 2].map((slot) => ({
			songIndex: this.wrapSongIndex(this.selectedSongIndex + slot),
			slot,
			y: getCarouselY(slot),
			opacity: CAROUSEL_VISIBLE_SLOTS.includes(slot) ? 1 : 0,
		}));
	}

	/**
	 * @param {number} index Catalog index.
	 * @returns {number} Index wrapped to the available songs.
	 */
	wrapSongIndex(index) {
		return (
			((index % this.songs.length) + this.songs.length) % this.songs.length
		);
	}

	/**
	 * @param {number} direction Song index change.
	 * @returns {void} Tween the visible songs to their new carousel slots.
	 */
	tweenCarousel(direction) {
		this.carouselTimer.cancelAll();
		for (const item of this.carouselItems) {
			item.slot -= direction;
		}

		const enteringSlot = direction > 0 ? 2 : -1;
		const enteringSongIndex = this.wrapSongIndex(
			this.selectedSongIndex + enteringSlot,
		);
		if (
			!this.carouselItems.some(
				(item) =>
					item.slot === enteringSlot && item.songIndex === enteringSongIndex,
			)
		) {
			this.carouselItems.push({
				songIndex: enteringSongIndex,
				slot: enteringSlot,
				y: getCarouselY(enteringSlot),
				opacity: 0,
			});
		}

		for (const item of this.carouselItems) {
			this.carouselTimer.tween(
				item,
				{
					y: getCarouselY(item.slot),
					opacity: CAROUSEL_VISIBLE_SLOTS.includes(item.slot) ? 1 : 0,
				},
				CAROUSEL_TWEEN_DURATION,
				{
					easing: Easing.easeInOutQuad,
					callback: () => {
						if (item.slot < -1 || item.slot > 2) {
							this.carouselItems = this.carouselItems.filter(
								(carouselItem) => carouselItem !== item,
							);
						}
					},
				},
			);
		}
	}

	/** @returns {void} Start loading the chart difficulties for the selected song. */
	loadSelectedChart() {
		const choice = this.currentChoice;
		const generation = ++this.loadGeneration;
		this.loading = true;
		this.error = null;
		this.difficulties = [];
		this.metadata = null;
		this.selectedDifficulty = choice.song.difficulty;
		void this.loadDifficulties(choice, generation);
	}

	/**
	 * @param {SongChoice} choice Song to inspect.
	 * @param {number} generation Request generation.
	 * @returns {Promise<void>}
	 */
	async loadDifficulties(choice, generation) {
		try {
			const response = await fetch(choice.song.chartPath);
			if (!response.ok) {
				throw new Error(
					`Chart request failed (${response.status} ${response.statusText}).`,
				);
			}
			const chartText = await response.text();
			const sections = ChartParser.splitSections(chartText);
			const metadata = ChartParser.parseSongMetadata(sections.Song);
			const difficulties = DIFFICULTIES.filter((difficulty) =>
				sections[difficulty]?.trim(),
			);
			if (difficulties.length === 0) {
				throw new Error("The chart has no supported difficulty sections.");
			}
			if (generation !== this.loadGeneration) return;

			this.difficulties = difficulties;
			this.metadata = metadata;
			if (!difficulties.includes(this.selectedDifficulty)) {
				this.selectedDifficulty = difficulties[0];
			}
			this.loading = false;
			this.announce();
		} catch (error) {
			if (generation !== this.loadGeneration) return;
			this.loading = false;
			this.metadata = null;
			this.error =
				error instanceof Error
					? `Could not load chart: ${error.message}`
					: "Could not load the song chart.";
			this.announce();
		}
	}

	/** @returns {void} Update the accessible description of the current selection. */
	announce() {
		const { song } = this.currentChoice;
		const difficulty = this.selectedDifficulty.replace(/Single$/, "");
		const nextAction = this.multiplayer
			? "Enter to set the room song"
			: "Enter to play";
		this.game.canvas.element.setAttribute(
			"aria-label",
			`Rhythm Rivals song selection. ${song.name}, ${difficulty}${this.loading ? ", loading chart" : ""}. Use up and down or W and S to choose a song, left and right or A and D to choose difficulty, ${nextAction}, or Escape to go back.`,
		);
	}

	/**
	 * @param {number} direction Song index change.
	 * @returns {void} Move to another song and reset its difficulty to its default.
	 */
	selectSong(direction) {
		this.selectedSongIndex =
			(this.selectedSongIndex + direction + this.songs.length) %
			this.songs.length;
		this.tweenCarousel(direction);
		this.loadSelectedChart();
		this.announce();
	}

	/**
	 * @param {number} direction Collection index change.
	 * @returns {void} Filter songs to another collection.
	 */
	selectCollection(direction) {
		const currentSongId = this.currentChoice.id;
		this.selectedCollectionIndex =
			(this.selectedCollectionIndex + direction + this.collections.length) %
			this.collections.length;
		this.songs = this.currentCollection.songIds.map((id) => ({
			id,
			song: songDefinitions[id],
		}));
		const preservedSongIndex = this.songs.findIndex(
			(choice) => choice.id === currentSongId,
		);
		this.selectedSongIndex = Math.max(0, preservedSongIndex);
		this.carouselTimer.cancelAll();
		this.resetCarousel();
		this.loadSelectedChart();
		this.announce();
	}

	/**
	 * @param {number} direction Difficulty index change.
	 * @returns {void} Cycle through difficulties available in the selected chart.
	 */
	selectDifficulty(direction) {
		if (this.loading || this.difficulties.length === 0) return;
		const currentIndex = this.difficulties.indexOf(this.selectedDifficulty);
		const nextIndex =
			(currentIndex + direction + this.difficulties.length) %
			this.difficulties.length;
		this.selectedDifficulty = this.difficulties[nextIndex];
		this.announce();
	}

	/** @param {number} dt Elapsed seconds. @returns {void} */
	update(dt) {
		const elapsed = Math.max(0, dt);
		this.time += elapsed;
		this.carouselTimer.update(elapsed);
		if (this.game.transitions.active) return;

		const { input } = this.game;
		const mouse = input.getMousePosition();
		const collectionCenterX = CANVAS_WIDTH / 2;
		if (
			input.isMouseButtonPressed(Input.MOUSE.LEFT) &&
			mouse.y >= 190 &&
			mouse.y < 214
		) {
			if (
				mouse.x >= collectionCenterX - 120 &&
				mouse.x < collectionCenterX - 20
			) {
				this.selectCollection(-1);
				return;
			}
			if (
				mouse.x >= collectionCenterX + 20 &&
				mouse.x < collectionCenterX + 120
			) {
				this.selectCollection(1);
				return;
			}
		}
		if (input.isKeyPressed(Input.KEYS.ESCAPE)) {
			if (this.multiplayer) {
				void this.multiplayer.client.leave().catch((error) => {
					console.error("Could not leave multiplayer room:", error);
				});
				this.game.transitions.change(StateName.Multiplayer, "back");
				return;
			}
			this.game.transitions.change(StateName.TitleScreen, "back", {
				menuPage: "play",
			});
			return;
		}

		if (
			input.isKeyPressed(Input.KEYS.ARROW_UP) ||
			input.isKeyPressed(Input.KEYS.W)
		) {
			this.selectSong(-1);
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_DOWN) ||
			input.isKeyPressed(Input.KEYS.S)
		) {
			this.selectSong(1);
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_LEFT) ||
			input.isKeyPressed(Input.KEYS.A)
		) {
			this.selectDifficulty(-1);
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_RIGHT) ||
			input.isKeyPressed(Input.KEYS.D)
		) {
			this.selectDifficulty(1);
		} else if (
			(input.isKeyPressed(Input.KEYS.ENTER) ||
				input.isKeyPressed(Input.KEYS.SPACE)) &&
			!this.startingMultiplayer &&
			!this.loading &&
			!this.error &&
			this.difficulties.includes(this.selectedDifficulty)
		) {
			if (this.multiplayer) {
				this.startingMultiplayer = true;
				void this.multiplayer.client
					.setSong(this.currentChoice.id, this.selectedDifficulty)
					.then(() =>
						this.game.transitions.change(
							StateName.MultiplayerLobby,
							"forward",
							{ multiplayer: this.multiplayer },
						),
					)
					.catch((error) => {
						this.startingMultiplayer = false;
						this.error =
							error instanceof Error
								? `Could not set room song: ${error.message}`
								: "Could not set the room song.";
						this.announce();
					});
			} else {
				this.game.transitions.change(StateName.Play, "gameplay", {
					songId: this.currentChoice.id,
					difficulty: this.selectedDifficulty,
					collectionId: this.currentCollection.id,
				});
			}
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. @returns {void} */
	render(context) {
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.SongSelect,
			this.time,
		);
		renderSunlight(context, this.game.images, this.time);
		const previousSong =
			this.songs[
				(this.selectedSongIndex + this.songs.length - 1) % this.songs.length
			].song.name;
		const nextSong =
			this.songs[(this.selectedSongIndex + 1) % this.songs.length].song.name;
		this.screen.render(context, {
			song: this.currentChoice.song,
			previousSong,
			nextSong,
			collection: this.currentCollection.name,
			carousel: this.carouselItems.map((item) => ({
				name: this.songs[item.songIndex].song.name,
				baseline: item.y,
				opacity: item.opacity,
				selected: item.slot === 0,
			})),
			metadata: this.metadata,
			difficulty: this.selectedDifficulty,
			difficultyNumber: this.difficulties.indexOf(this.selectedDifficulty) + 1,
			difficultyCount: this.difficulties.length,
			loading: this.loading,
			error: this.error,
			multiplayer: this.multiplayer !== null,
		});
	}
}

/**
 * @param {number} slot Position relative to the selected song.
 * @returns {number} Vertical baseline for the carousel slot.
 */
function getCarouselY(slot) {
	if (slot <= -2) return 220;
	if (slot === -1) return 250;
	if (slot === 0) return 280;
	if (slot === 1) return 310;
	return 340 + (slot - 2) * 20;
}

/** @param {unknown} value Transition payload. @returns {value is MultiplayerSessionInfo} */
function isMultiplayerSessionInfo(value) {
	return (
		!!value &&
		typeof value === "object" &&
		"client" in value &&
		value.client instanceof RoomClient &&
		"roomCode" in value &&
		typeof value.roomCode === "string" &&
		"host" in value &&
		typeof value.host === "boolean"
	);
}
