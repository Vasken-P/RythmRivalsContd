import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
import {
	BOSS_RUSH_DIFFICULTIES,
	bossRushDefinitions,
	createBossRushRun,
} from "../config/bossRushes.js";
import { songDefinitions } from "../config/songs.js";
import { CANVAS_WIDTH } from "../config.js";
import { ImageName, StateName } from "../enums.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "../game/ui/ScreenBackground.js";
import {
	drawButton,
	drawCenteredText,
	drawDifficultyArrow,
	drawHint,
	drawText,
} from "../game/ui/UiStyle.js";

const SETS = Object.values(bossRushDefinitions);
const DIFFICULTY_LABELS = BOSS_RUSH_DIFFICULTIES.map((difficulty) =>
	difficulty.replace(/Single$/, "").toUpperCase(),
);
const SETS_TOP = 98;
const SET_SPACING = 40;
const SET_BUTTON_HEIGHT = 32;
const DIFFICULTY_HIT_TOP = 202;
const DIFFICULTY_HIT_BOTTOM = 240;

/**
 * Shows the available Good Kid sets for the planned boss-rush mode.
 *
 * @extends {State<unknown>}
 */
export default class BossRushSelectState extends State {
	selected = 0;
	selectedDifficulty = 0;
	time = 0;
	message = "";
	lastMouse = { x: -1, y: -1 };

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.selected = 0;
		this.selectedDifficulty = 0;
		this.time = 0;
		this.message = "";
		this.lastMouse = { x: -1, y: -1 };
		this.announce();
	}

	/** @returns {void} Update the accessible set-selection description. */
	announce() {
		this.game.canvas.element.setAttribute(
			"aria-label",
			`Rhythm Rivals boss rush set selection. ${SETS[this.selected].name}, ${DIFFICULTY_LABELS[this.selectedDifficulty]} difficulty selected. Use up and down or W and S to choose a set, left and right or A and D to choose difficulty, Enter to start, or Escape to return to the mode menu.`,
		);
	}

	/** @returns {string[]} Names of the selected set's songs. */
	get selectedSongs() {
		return SETS[this.selected].songIds.map(
			(songId) => songDefinitions[songId].name,
		);
	}

	/** @returns {void} Return to the mode menu. */
	returnToPlayMenu() {
		this.game.transitions.change(StateName.TitleScreen, "back", {
			menuPage: "play",
		});
	}

	/** @returns {void} Start a new shuffled run for the selected set. */
	startSelectedRush() {
		const rush = createBossRushRun(
			SETS[this.selected].id,
			BOSS_RUSH_DIFFICULTIES[this.selectedDifficulty],
		);
		this.game.transitions.change(StateName.Play, "gameplay", {
			songId: rush.songIds[0],
			difficulty: rush.difficulty,
			bossRush: rush,
		});
	}

	/** @param {number} dt Elapsed seconds. @returns {void} */
	update(dt) {
		this.time += Math.max(0, dt);
		if (this.game.transitions.active) return;

		const { input } = this.game;
		const mouse = input.getMousePosition();
		const clicked = input.isMouseButtonPressed(Input.MOUSE.LEFT);
		const hovered = SETS.findIndex(
			(_, index) =>
				mouse.x >= 192 &&
				mouse.x < 448 &&
				mouse.y >= SETS_TOP + index * SET_SPACING &&
				mouse.y < SETS_TOP + index * SET_SPACING + SET_BUTTON_HEIGHT,
		);
		const mouseMoved =
			mouse.x !== this.lastMouse.x || mouse.y !== this.lastMouse.y;
		this.lastMouse = { ...mouse };
		const previous = this.selected;
		const previousDifficulty = this.selectedDifficulty;

		if (input.isKeyPressed(Input.KEYS.ESCAPE)) {
			this.returnToPlayMenu();
			return;
		}
		if (
			input.isKeyPressed(Input.KEYS.ARROW_UP) ||
			input.isKeyPressed(Input.KEYS.W)
		) {
			this.selected = (this.selected + SETS.length - 1) % SETS.length;
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_DOWN) ||
			input.isKeyPressed(Input.KEYS.S)
		) {
			this.selected = (this.selected + 1) % SETS.length;
		}
		if (
			input.isKeyPressed(Input.KEYS.ARROW_LEFT) ||
			input.isKeyPressed(Input.KEYS.A)
		) {
			this.selectedDifficulty =
				(this.selectedDifficulty + BOSS_RUSH_DIFFICULTIES.length - 1) %
				BOSS_RUSH_DIFFICULTIES.length;
		} else if (
			input.isKeyPressed(Input.KEYS.ARROW_RIGHT) ||
			input.isKeyPressed(Input.KEYS.D)
		) {
			this.selectedDifficulty =
				(this.selectedDifficulty + 1) % BOSS_RUSH_DIFFICULTIES.length;
		}
		if (mouseMoved && hovered >= 0) {
			this.selected = hovered;
		}
		const clickedLeftDifficulty =
			clicked &&
			mouse.y >= DIFFICULTY_HIT_TOP &&
			mouse.y < DIFFICULTY_HIT_BOTTOM &&
			mouse.x >= 250 &&
			mouse.x < 292;
		const clickedRightDifficulty =
			clicked &&
			mouse.y >= DIFFICULTY_HIT_TOP &&
			mouse.y < DIFFICULTY_HIT_BOTTOM &&
			mouse.x >= 348 &&
			mouse.x < 390;
		if (clickedLeftDifficulty) {
			this.selectedDifficulty =
				(this.selectedDifficulty + BOSS_RUSH_DIFFICULTIES.length - 1) %
				BOSS_RUSH_DIFFICULTIES.length;
		} else if (clickedRightDifficulty) {
			this.selectedDifficulty =
				(this.selectedDifficulty + 1) % BOSS_RUSH_DIFFICULTIES.length;
		}
		if (clicked && hovered >= 0) this.selected = hovered;
		if (
			this.selected !== previous ||
			this.selectedDifficulty !== previousDifficulty
		) {
			this.message = "";
			this.announce();
		}
		const startPressed =
			input.isKeyPressed(Input.KEYS.ENTER) ||
			input.isKeyPressed(Input.KEYS.SPACE);
		if (
			(startPressed && !clickedLeftDifficulty && !clickedRightDifficulty) ||
			(clicked && hovered >= 0)
		) {
			if (clicked && hovered >= 0) this.selected = hovered;
			this.startSelectedRush();
		}
	}

	/** @param {CanvasRenderingContext2D} context Canvas context. @returns {void} */
	render(context) {
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.SongSelect,
			this.time,
		);
		renderSunlight(context, this.game.images, this.time);

		const centerX = CANVAS_WIDTH / 2;
		drawCenteredText(context, "BOSS RUSH", centerX, 48, 24, "#fff4d6");
		drawCenteredText(context, "GOOD KID SETS", centerX, 74, 12, "#ff6b57");
		SETS.forEach((set, index) => {
			const selected = index === this.selected;
			drawButton(
				context,
				set.name.toUpperCase(),
				192 - (selected ? 4 : 0),
				SETS_TOP + index * SET_SPACING,
				selected,
			);
		});
		drawCenteredText(context, "DIFFICULTY", centerX, 184, 12, "#9ce5d8");
		const difficultyLabel = DIFFICULTY_LABELS[this.selectedDifficulty];
		const difficultyWidth = difficultyLabel.length * 12;
		const difficultyX = Math.floor(centerX - difficultyWidth / 2);
		drawDifficultyArrow(context, difficultyX - 18, 204, -1);
		drawText(context, difficultyLabel, difficultyX, 220, 16, "#ffca62");
		drawDifficultyArrow(context, difficultyX + difficultyWidth + 10, 204, 1);
		drawCenteredText(context, "SONGS IN THIS SET", centerX, 250, 8, "#9ce5d8");
		this.selectedSongs.forEach((song, index) => {
			drawCenteredText(
				context,
				song.toUpperCase(),
				centerX,
				266 + index * 14,
				8,
				"#fff4d6",
			);
		});
		drawHint(
			context,
			this.message ||
				"UP/DOWN SET  LEFT/RIGHT DIFFICULTY  ENTER START  ESC BACK",
		);
	}
}
