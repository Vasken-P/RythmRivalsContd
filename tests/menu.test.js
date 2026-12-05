// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Menu from "../src/game/ui/Menu.js";

/** Create a menu with controllable keyboard and mouse input. */
function createMenu() {
	const input = {
		isKeyPressed: () => false,
		isMouseButtonPressed: () => false,
		getMousePosition: () => ({ x: 0, y: 0 }),
	};
	const destinations = [];
	const canvas = new EventTarget();
	canvas.setAttribute = () => {};
	const menu = new Menu(
		{
			input,
			canvas: { element: canvas },
			stateMachine: {
				change: (name) => destinations.push(name),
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
	return { menu, press, finish, destinations };
}

test("play menu starts singleplayer and does not start multiplayer", () => {
	const { menu, press, finish, destinations } = createMenu();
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
	assert.deepEqual(destinations, ["play"]);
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
