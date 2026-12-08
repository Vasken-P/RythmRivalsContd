// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import Sounds from "../lib/Sounds.js";

test("master volume updates the shared output gain and clamps its range", () => {
	const sounds = Object.create(Sounds.prototype);
	sounds.masterVolume = 1;
	sounds.output = { gain: { value: 1 } };

	sounds.setMasterVolume(0.35);
	assert.equal(sounds.masterVolume, 0.35);
	assert.equal(sounds.output.gain.value, 0.35);

	sounds.setMasterVolume(2);
	assert.equal(sounds.output.gain.value, 1);
	sounds.setMasterVolume(-1);
	assert.equal(sounds.output.gain.value, 0);
	assert.throws(() => sounds.setMasterVolume(Number.NaN), TypeError);
});
