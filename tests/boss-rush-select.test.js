// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Input from "../lib/Input.js";
import {
	BOSS_RUSH_DIFFICULTIES,
	bossRushDefinitions,
} from "../src/config/bossRushes.js";
import { StateName, SongName } from "../src/enums.js";
import BossRushSelectState from "../src/states/BossRushSelectState.js";

/** Create a boss-rush selector with controllable keyboard and mouse input. */
function createState() {
	const keys = new Set();
	const changes = [];
	let mouse = { x: 0, y: 0 };
	let clicked = false;
	const state = new BossRushSelectState({
		canvas: { element: { setAttribute() {} } },
		images: { get: () => undefined },
		input: {
			isKeyPressed(key) {
				const normalized = key.toUpperCase();
				if (!keys.has(normalized)) return false;
				keys.delete(normalized);
				return true;
			},
			isMouseButtonPressed() {
				const wasClicked = clicked;
				clicked = false;
				return wasClicked;
			},
			getMousePosition: () => mouse,
		},
		transitions: {
			active: false,
			change: (...args) => changes.push(args),
		},
	});

	return {
		state,
		changes,
		press(key) {
			keys.add(key.toUpperCase());
			state.update(0.016);
		},
		click(x, y) {
			mouse = { x, y };
			clicked = true;
			state.update(0.016);
		},
	};
}

test("set and difficulty selection starts the chosen rush", () => {
	const { state, changes, press } = createState();
	state.enter({});

	assert.equal(state.selected, 0);
	press(Input.KEYS.ARROW_DOWN);
	assert.equal(state.selected, 1);
	assert.deepEqual(state.selectedSongs, ["Aloe Lite", "Drifting", "Bubbly"]);
	press(Input.KEYS.ARROW_RIGHT);
	press(Input.KEYS.ARROW_RIGHT);
	assert.equal(
		BOSS_RUSH_DIFFICULTIES[state.selectedDifficulty],
		"HardSingle",
	);
	press(Input.KEYS.ENTER);

	assert.equal(changes.length, 1);
	assert.equal(changes[0][0], StateName.Play);
	assert.equal(changes[0][1], "gameplay");
	assert.equal(changes[0][2].difficulty, "HardSingle");
	assert.equal(changes[0][2].bossRush.setId, "gk-set-2");
	assert.deepEqual(
		[...changes[0][2].bossRush.songIds].sort(),
		[SongName.AloeLite, SongName.Drifting, SongName.Bubbly].sort(),
	);
});

test("set buttons start a run and difficulty cannot exceed hard", () => {
	const { state, changes, click } = createState();
	state.enter({});
	click(200, 150);

	assert.equal(state.selected, 1);
	assert.equal(changes.length, 1);
	assert.equal(changes[0][2].bossRush.setId, "gk-set-2");
	assert.equal(BOSS_RUSH_DIFFICULTIES.length, 3);
	assert.equal(BOSS_RUSH_DIFFICULTIES.at(-1), "HardSingle");
});

test("difficulty can be changed with a mouse click without starting a set", () => {
	const { state, changes, click } = createState();
	state.enter({});
	click(360, 220);

	assert.equal(state.selectedDifficulty, 1);
	assert.deepEqual(changes, []);
	assert.equal(bossRushDefinitions["gk-set-1"].name, "GK Set 1");
});
