// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import { drawHealthBar, drawSongProgressBar } from "../src/game/ui/UiStyle.js";

function createContext() {
	const calls = [];
	return {
		calls,
		beginPath() {
			calls.push(["begin"]);
		},
		roundRect(...args) {
			calls.push(["roundRect", ...args]);
		},
		fill() {
			calls.push(["fill", this.fillStyle]);
		},
		strokeRect(...args) {
			calls.push(["strokeRect", this.strokeStyle, this.lineWidth, ...args]);
		},
	};
}

test("health bar fill drains from the top while staying anchored at the bottom", () => {
	const context = createContext();
	drawHealthBar(context, 50, 10, 20, 14, 200);

	assert.deepEqual(
		context.calls.filter(([name]) => name === "roundRect"),
		[
			["roundRect", 6, 16, 22, 208, 4],
			["roundRect", 10, 120, 14, 100, 4],
		],
	);
	assert.deepEqual(
		context.calls.filter(([name]) => name === "fill"),
		[
			["fill", "rgba(0, 0, 0, 0.75)"],
			["fill", "#35d05b"],
		],
	);
});

test("health bar clamps health and hides the fill at zero", () => {
	const emptyContext = createContext();
	drawHealthBar(emptyContext, -10, 10, 20, 14, 200);
	assert.deepEqual(
		emptyContext.calls.filter(([name]) => name === "roundRect"),
		[["roundRect", 6, 16, 22, 208, 4]],
	);

	const fullContext = createContext();
	drawHealthBar(fullContext, 120, 10, 20, 14, 200);
	assert.deepEqual(
		fullContext.calls.filter(([name]) => name === "roundRect"),
		[
			["roundRect", 6, 16, 22, 208, 4],
			["roundRect", 10, 20, 14, 200, 4],
		],
	);
});

test("song progress bar draws only a full-width outline", () => {
	const context = createContext();
	drawSongProgressBar(context, 36, 3);
	assert.deepEqual(
		context.calls.filter(([name]) => name === "strokeRect"),
		[["strokeRect", "rgba(130, 230, 255, 0.55)", 1, 0, 36, 640, 3]],
	);
	assert.equal(
		context.calls.some(([name]) => name === "fillRect"),
		false,
	);
});
