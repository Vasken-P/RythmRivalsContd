// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import PauseOverlay from "../src/game/ui/PauseOverlay.js";

function createInput() {
	const keys = new Set();
	let mouse = { x: -1, y: -1 };
	let clicked = false;
	return {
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
		press(key) {
			keys.add(key.toUpperCase());
		},
		click(x, y) {
			mouse = { x, y };
			clicked = true;
		},
	};
}

test("pause overlay navigates actions and controls master volume", () => {
	const overlay = new PauseOverlay();
	const controls = createInput();

	controls.press("ArrowDown");
	assert.equal(overlay.update(controls.input), null);
	assert.equal(overlay.selected, 1);
	controls.press("Enter");
	assert.equal(overlay.update(controls.input), "songs");

	controls.press("ArrowDown");
	overlay.update(controls.input);
	controls.press("ArrowRight");
	assert.equal(overlay.update(controls.input), "volume-up");
	controls.click(228, 260);
	assert.equal(overlay.update(controls.input), "volume-down");
	controls.click(220, 122);
	assert.equal(overlay.update(controls.input), "resume");
});

test("pause overlay renders the volume control as a boxed device", () => {
	const rectangles = [];
	const overlay = new PauseOverlay();
	overlay.render(
		{
			fillRect(...rect) {
				rectangles.push(rect);
			},
			strokeRect() {},
			beginPath() {},
			moveTo() {},
			lineTo() {},
			closePath() {},
			fill() {},
			stroke() {},
		},
		0.6,
	);

	assert.ok(rectangles.some((rect) => rect.join(",") === "174,207,292,92"));
	assert.ok(rectangles.some((rect) => rect.join(",") === "0,0,640,360"));
});
