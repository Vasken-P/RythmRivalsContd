// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Input from "../lib/Input.js";

test("quick key presses are consumed once even after release", () => {
	const canvas = new EventTarget();
	const input = new Input(canvas);
	const keydown = new Event("keydown");
	Object.assign(keydown, { key: "Escape" });
	const keyup = new Event("keyup");
	Object.assign(keyup, { key: "Escape" });
	canvas.dispatchEvent(keydown);
	canvas.dispatchEvent(keyup);
	assert.equal(input.isKeyHeld("Escape"), false);
	assert.equal(input.isKeyPressed("Escape"), true);
	assert.equal(input.isKeyPressed("Escape"), false);
});
