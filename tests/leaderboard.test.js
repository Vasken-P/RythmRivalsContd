// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	disableHighscores,
	getLeaderboard,
	isHighscoresEnabled,
	isLeaderboardWorthy,
	loadLocalLeaderboards,
	submitLeaderboardScore,
} from "../src/core/saving/Storage.js";
import { SongName, StateName } from "../src/enums.js";
import GameOverState from "../src/states/GameOverState.js";
import LeaderboardState from "../src/states/LeaderboardState.js";
import TitleScreenState from "../src/states/TitleScreenState.js";

/**
 * Mock browser localStorage for persistence tests.
 * @param {Record<string, { name: string, score: number, misses: number }[]> | string} initial Initial boards or raw saved data.
 * @returns {{ restore: () => void, saved: () => object, reads: () => number }} Mock controls.
 */
function mockBrowserStorage(initial = {}) {
	const key = "rhythm-rivals-highscores";
	const previousDescriptor = Object.getOwnPropertyDescriptor(
		globalThis,
		"localStorage",
	);
	const values = new Map([
		[key, typeof initial === "string" ? initial : JSON.stringify(initial)],
	]);
	let reads = 0;
	Object.defineProperty(globalThis, "localStorage", {
		configurable: true,
		value: {
			getItem(itemKey) {
				if (itemKey === key) reads++;
				return values.get(itemKey) ?? null;
			},
			setItem(itemKey, value) {
				values.set(itemKey, String(value));
			},
		},
	});
	return {
		restore() {
			if (previousDescriptor) {
				Object.defineProperty(globalThis, "localStorage", previousDescriptor);
			} else {
				delete globalThis.localStorage;
			}
		},
		saved: () => JSON.parse(values.get(key) ?? "{}"),
		reads: () => reads,
	};
}

test("startup Yes loads browser scores after the title has rendered", async () => {
	disableHighscores();
	const mockStorage = mockBrowserStorage({
		[JSON.stringify([SongName.AloeLite, "EasySingle"])]: [
			{ name: "PLAYER", score: 800, misses: 1 },
		],
	});
	const previousWindow = globalThis.window;
	const canvas = new EventTarget();
	canvas.setAttribute = () => {};
	const state = new TitleScreenState({
		canvas: { element: canvas },
		input: {
			isMouseButtonPressed: () => false,
			getMousePosition: () => ({ x: 0, y: 0 }),
			isAnyKeyPressed: () => false,
			isKeyPressed: () => false,
		},
		transitions: { active: false, run() {}, change() {} },
	});
	globalThis.window = {
		matchMedia: () => ({ matches: true }),
	};
	try {
		state.enter({});
		assert.equal(state.showPrompt, false);
		const renderOrder = [];
		state.menu.render = () => renderOrder.push("title");
		state.promptScreen.render = () => renderOrder.push("prompt");
		state.render({});
		assert.deepEqual(renderOrder, ["title"]);
		assert.equal(mockStorage.reads(), 0);
		state.update(0.75);
		assert.equal(state.showPrompt, true);
		state.render({});
		assert.deepEqual(renderOrder, ["title", "title", "prompt"]);

		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { key: "Enter", repeat: false });
		canvas.dispatchEvent(event);
		await new Promise(setImmediate);
		state.update(0.016);

		assert.equal(mockStorage.reads(), 1);
		assert.equal(state.showPrompt, false);
		assert.equal(isHighscoresEnabled(), true);
		assert.deepEqual(getLeaderboard(SongName.AloeLite, "EasySingle"), [
			{ name: "PLAYER", score: 800, misses: 1 },
		]);
	} finally {
		state.exit();
		disableHighscores();
		mockStorage.restore();
		if (previousWindow === undefined) delete globalThis.window;
		else globalThis.window = previousWindow;
	}
});

test("invalid saved highscores are reported without enabling the service", async () => {
	disableHighscores();
	const mockStorage = mockBrowserStorage("{");
	try {
		await assert.rejects(
			loadLocalLeaderboards(),
			/Could not load browser highscores.*invalid JSON/,
		);
		assert.equal(isHighscoresEnabled(), false);
	} finally {
		disableHighscores();
		mockStorage.restore();
	}
});

test("browser scores persist across reloads, rank ten entries, and cap names", async () => {
	disableHighscores();
	const mockStorage = mockBrowserStorage();
	try {
		await loadLocalLeaderboards();
		for (let score = 0; score < 11; score++) {
			assert.equal(
				await submitLeaderboardScore(
					SongName.AloeLite,
					"EasySingle",
					`P${score}`,
					score * 100,
					10 - score,
				),
				true,
			);
		}
		assert.equal(
			isLeaderboardWorthy(SongName.AloeLite, "EasySingle", 50, 0),
			false,
		);
		assert.equal(
			isLeaderboardWorthy(SongName.AloeLite, "EasySingle", 100, 0),
			true,
		);
		assert.equal(
			await submitLeaderboardScore(
				SongName.AloeLite,
				"EasySingle",
				"TOOLONGNAME",
				150,
				0,
			),
			true,
		);

		disableHighscores();
		await loadLocalLeaderboards();
		const board = getLeaderboard(SongName.AloeLite, "EasySingle");
		assert.equal(board.length, 10);
		assert.equal(board[0].score, 1000);
		assert.equal(board.at(-1).score, 150);
		assert.equal(board.find((entry) => entry.score === 150).name, "TOOLON");
	} finally {
		disableHighscores();
		mockStorage.restore();
	}
});

test("disabling highscores keeps existing scores until the service is reenabled", async () => {
	disableHighscores();
	const savedScores = [{ name: "PLAYER", score: 800, misses: 1 }];
	const key = JSON.stringify([SongName.AloeLite, "EasySingle"]);
	const mockStorage = mockBrowserStorage({ [key]: savedScores });
	try {
		await loadLocalLeaderboards();
		assert.equal(isHighscoresEnabled(), true);
		assert.deepEqual(
			getLeaderboard(SongName.AloeLite, "EasySingle"),
			savedScores,
		);

		disableHighscores();
		assert.equal(isHighscoresEnabled(), false);
		assert.deepEqual(
			getLeaderboard(SongName.AloeLite, "EasySingle"),
			savedScores,
		);
		assert.equal(
			isLeaderboardWorthy(SongName.AloeLite, "EasySingle", 900, 0),
			false,
		);
		await assert.rejects(
			submitLeaderboardScore(
				SongName.AloeLite,
				"EasySingle",
				"PLAYER2",
				900,
				0,
			),
			/Enable highscores/,
		);
		assert.deepEqual(mockStorage.saved()[key], savedScores);

		await loadLocalLeaderboards();
		assert.equal(isHighscoresEnabled(), true);
		assert.deepEqual(
			getLeaderboard(SongName.AloeLite, "EasySingle"),
			savedScores,
		);
	} finally {
		disableHighscores();
		mockStorage.restore();
	}
});

test("qualifying score prompt precedes results and does not open the leaderboard", async () => {
	disableHighscores();
	const mockStorage = mockBrowserStorage();
	await loadLocalLeaderboards();
	const changes = [];
	const presses = new Set();
	const canvas = new EventTarget();
	const state = new GameOverState({
		canvas: { element: canvas },
		input: {
			getMousePosition: () => ({ x: 0, y: 0 }),
			isMouseButtonPressed: () => false,
			isKeyPressed(key) {
				const normalized = key.toUpperCase();
				if (!presses.has(normalized)) return false;
				presses.delete(normalized);
				return true;
			},
		},
		transitions: { change: (...args) => changes.push(args) },
	});
	try {
		state.enter({
			songId: SongName.AloeLite,
			difficulty: "HardSingle",
			score: 1400,
			misses: 2,
		});
		assert.equal(state.qualifying, true);
		assert.equal(state.showNamePrompt, true);
		assert.equal(state.name, "");
		const key = (value) => {
			const event = new Event("keydown", { cancelable: true });
			Object.assign(event, { key: value, repeat: false });
			canvas.dispatchEvent(event);
			if (value === "Enter") presses.add("ENTER");
		};
		for (const character of "abcdef") key(character);
		assert.equal(state.name, "ABCDEF");
		key("Enter");
		await new Promise(setImmediate);
		state.update(0.016);

		assert.equal(state.saved, true);
		assert.equal(state.showNamePrompt, false);
		assert.deepEqual(changes, []);
		assert.equal(state.submissionComplete, true);
		assert.deepEqual(getLeaderboard(SongName.AloeLite, "HardSingle"), [
			{ name: "ABCDEF", score: 1400, misses: 2 },
		]);

		presses.add("ENTER");
		state.update(0.016);
		assert.deepEqual(changes, [[StateName.TitleScreen, "back"]]);
	} finally {
		state.exit();
		disableHighscores();
		mockStorage.restore();
	}
});

test("highscores remain disabled when the player declines the startup prompt", async () => {
	disableHighscores();
	const mockStorage = mockBrowserStorage();
	try {
		await loadLocalLeaderboards();
		disableHighscores();
		assert.deepEqual(getLeaderboard(SongName.AloeLite, "EasySingle"), []);
		assert.equal(
			isLeaderboardWorthy(SongName.AloeLite, "EasySingle", 1000, 0),
			false,
		);
	} finally {
		mockStorage.restore();
	}
});

test("failed runs cannot register a highscore", async () => {
	disableHighscores();
	const mockStorage = mockBrowserStorage();
	await loadLocalLeaderboards();
	const state = new GameOverState({
		canvas: { element: new EventTarget() },
		input: {
			getMousePosition: () => ({ x: 0, y: 0 }),
			isMouseButtonPressed: () => false,
			isKeyPressed: () => false,
		},
		transitions: { change() {} },
	});
	try {
		state.enter({
			songId: SongName.AloeLite,
			difficulty: "HardSingle",
			score: 5000,
			misses: 0,
			failed: true,
		});
		assert.equal(state.qualifying, false);
		await state.saveScore();
		assert.deepEqual(getLeaderboard(SongName.AloeLite, "HardSingle"), []);
		assert.deepEqual(mockStorage.saved(), {});
	} finally {
		state.exit();
		disableHighscores();
		mockStorage.restore();
	}
});

test("leaderboard state cycles both carousels and returns to the play menu", () => {
	disableHighscores();
	const presses = new Set();
	const changes = [];
	let mouse = { x: 0, y: 0 };
	let mousePressed = false;
	const state = new LeaderboardState({
		canvas: { element: { setAttribute() {} } },
		images: { get: () => undefined },
		input: {
			getMousePosition: () => mouse,
			isMouseButtonPressed() {
				const pressed = mousePressed;
				mousePressed = false;
				return pressed;
			},
			isKeyPressed(key) {
				const normalized = key.toUpperCase();
				if (!presses.has(normalized)) return false;
				presses.delete(normalized);
				return true;
			},
		},
		transitions: {
			active: false,
			change: (...args) => changes.push(args),
		},
	});
	state.enter({ songId: SongName.AloeLite, difficulty: "HardSingle" });
	const initialSong = state.currentSongId;
	presses.add("ARROWLEFT");
	state.update(0.016);
	assert.notEqual(state.currentSongId, initialSong);
	assert.equal(state.animationTarget, "song");
	state.update(0.125);
	assert.ok(state.animationProgress > 0 && state.animationProgress < 1);

	presses.add("ARROWDOWN");
	state.update(0.016);
	assert.equal(state.activeCarousel, "difficulty");
	presses.add("D");
	state.update(0.016);
	assert.equal(state.currentDifficulty, "ExpertSingle");

	mouse = { x: 550, y: 20 };
	mousePressed = true;
	state.update(0.016);
	assert.deepEqual(changes, [
		[StateName.TitleScreen, "back", { menuPage: "play" }],
	]);
});
