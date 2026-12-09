// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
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

test("play menu starts singleplayer and does not start multiplayer", () => {
	const { menu, press, finish, destinations, destinationProps } = createMenu();
	press("Enter");
	finish();
	assert.equal(menu.page, "play");
	press("ArrowDown");
	press("Enter");
	assert.equal(menu.message, "MULTIPLAYER IS COMING SOON");
	assert.deepEqual(destinations, []);
	press("ArrowUp");
	press("Enter");
	finish();
	assert.deepEqual(destinations, [StateName.SongSelect]);
	assert.equal(destinationProps[0], undefined);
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
