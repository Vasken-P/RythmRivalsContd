// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	disableHighscores,
	getLeaderboard,
	isHighscoresEnabled,
} from "../src/core/saving/Storage.js";
import { StateName } from "../src/enums.js";
import Menu from "../src/game/ui/Menu.js";

/** Create a menu with controllable keyboard and mouse input. */
function createMenu() {
	const input = {
		isKeyPressed: () => false,
		isMouseButtonPressed: () => false,
		getMousePosition: () => ({ x: 0, y: 0 }),
	};
	const destinations = [];
	const destinationProps = [];
	const canvas = new EventTarget();
	canvas.setAttribute = () => {};
	const menu = new Menu(
		{
			input,
			canvas: { element: canvas },
			stateMachine: {
				change: (name, props) => {
					destinations.push(name);
					destinationProps.push(props);
				},
			},
		},
		true,
	);
	const press = (key) => {
		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { key, repeat: false });
		canvas.dispatchEvent(event);
		menu.update(0.016);
	};
	const finish = () => {
		menu.update(0.016);
		menu.update(0.016);
	};
	return { menu, press, finish, destinations, destinationProps };
}

test("play menu opens boss rush, multiplayer, and singleplayer actions", () => {
	const { menu, press, finish, destinations } = createMenu();
	press("Enter");
	finish();
	assert.equal(menu.page, "play");
	press("ArrowDown");
	press("Enter");
	finish();
	assert.deepEqual(destinations, [StateName.BossRushSelect]);

	const next = createMenu();
	next.press("Enter");
	next.finish();
	next.press("ArrowDown");
	next.press("ArrowDown");
	next.press("Enter");
	next.finish();
	assert.deepEqual(next.destinations, [StateName.Multiplayer]);
	next.press("ArrowUp");
	next.press("ArrowUp");
	next.press("Enter");
	next.finish();
	assert.deepEqual(next.destinations, [
		StateName.Multiplayer,
		StateName.SongSelect,
	]);
	assert.equal(next.destinationProps[1], undefined);
});

test("play menu opens the leaderboard from its new menu option", () => {
	const { press, finish, destinations } = createMenu();
	press("Enter");
	finish();
	press("ArrowDown");
	press("ArrowDown");
	press("ArrowDown");
	press("Enter");
	finish();
	assert.deepEqual(destinations, [StateName.Leaderboard]);
});

test("I does not shortcut to instructions, which remain available in the menu", () => {
	const { press, finish, destinations } = createMenu();
	press("I");
	finish();
	assert.deepEqual(destinations, []);

	press("ArrowDown");
	press("ArrowDown");
	press("Enter");
	finish();
	assert.deepEqual(destinations, [StateName.Instructions]);
});

test("home menu buttons are raised while mode menu positioning stays fixed", () => {
	const { menu, press, finish } = createMenu();
	assert.equal(menu.listTop, 120);

	press("Enter");
	finish();
	assert.equal(menu.listTop, 123);
	menu.dispose();
});

test("options and exit pages return to the main menu", () => {
	const { menu, press, finish } = createMenu();
	press("ArrowDown");
	press("Enter");
	finish();
	assert.equal(menu.page, "options");
	press("Escape");
	finish();
	assert.equal(menu.page, "home");
	press("ArrowUp");
	press("Enter");
	finish();
	assert.equal(menu.page, "exit");
	press("Enter");
	finish();
	assert.equal(menu.page, "home");
});

test("options has an on/off highscores toggle that keeps saved scores", async () => {
	const previousStorage = Object.getOwnPropertyDescriptor(
		globalThis,
		"localStorage",
	);
	const scores = {
		[JSON.stringify(["aloe-lite", "EasySingle"])]: [
			{ name: "PLAYER", score: 800, misses: 1 },
		],
	};
	const values = new Map([
		["rhythm-rivals-highscores", JSON.stringify(scores)],
	]);
	Object.defineProperty(globalThis, "localStorage", {
		configurable: true,
		value: {
			getItem: (key) => values.get(key) ?? null,
			setItem: (key, value) => values.set(key, String(value)),
		},
	});
	disableHighscores();
	const { menu, press, finish } = createMenu();
	try {
		press("ArrowDown");
		press("Enter");
		finish();
		press("ArrowDown");
		press("ArrowDown");
		assert.equal(menu.items[2].label, "HIGHSCORES: OFF");
		press("Enter");
		await new Promise(setImmediate);
		assert.equal(menu.items[2].label, "HIGHSCORES: ON");
		assert.equal(isHighscoresEnabled(), true);

		press("Enter");
		assert.equal(menu.items[2].label, "HIGHSCORES: OFF");
		assert.equal(isHighscoresEnabled(), false);
		assert.deepEqual(getLeaderboard("aloe-lite", "EasySingle"), [
			{ name: "PLAYER", score: 800, misses: 1 },
		]);
	} finally {
		menu.dispose();
		disableHighscores();
		if (previousStorage) {
			Object.defineProperty(globalThis, "localStorage", previousStorage);
		} else {
			delete globalThis.localStorage;
		}
	}
});

test("options rebinds a selected lane, swaps duplicates, and cancels capture", () => {
	const storage = new Map();
	globalThis.localStorage = {
		getItem: (key) => storage.get(key) ?? null,
		setItem: (key, value) => storage.set(key, value),
	};
	try {
		const { menu, press, finish } = createMenu();
		press("ArrowDown");
		press("Enter");
		finish();
		press("ArrowDown");
		press("ArrowRight");
		press("Enter");
		const key = (code, value) => {
			const event = new Event("keydown", { cancelable: true });
			Object.assign(event, { code, key: value, repeat: false });
			menu.game.canvas.element.dispatchEvent(event);
			menu.update(0.016);
		};
		key("KeyQ", "q");
		assert.equal(menu.lanes[1], "KeyQ");
		assert.equal(menu.lanes[0], "KeyW");
		assert.deepEqual(
			JSON.parse(storage.get("rhythm-rivals-lanes")),
			menu.lanes,
		);
		press("Enter");
		key("KeyP", "p");
		assert.equal(menu.binding, true);
		key("Escape", "Escape");
		assert.equal(menu.binding, false);
		assert.equal(menu.lanes[1], "KeyQ");
		menu.dispose();
	} finally {
		delete globalThis.localStorage;
	}
});
