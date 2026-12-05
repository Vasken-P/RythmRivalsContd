// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderSunlight } from "../src/game/ui/ScreenBackground.js";

test("sunlight waits for its texture and gently changes with scene time", () => {
	const glow = { complete: false, naturalWidth: 256, naturalHeight: 256 };
	const images = { get: () => ({ image: glow }) };
	const draws = [];
	const context = {
		globalAlpha: 1,
		save() {
			this.saved = this.globalAlpha;
		},
		restore() {
			this.globalAlpha = this.saved;
		},
		drawImage(image, x, y) {
			draws.push({ image, x, y, alpha: this.globalAlpha });
		},
	};
	renderSunlight(context, images, 0);
	assert.equal(draws.length, 0);
	glow.complete = true;
	renderSunlight(context, images, 0);
	renderSunlight(context, images, 2);
	assert.equal(draws.length, 4);
	assert.ok(draws[2].alpha > draws[0].alpha);
	assert.ok(draws.every(({ alpha }) => alpha > 0 && alpha < 0.5));
	assert.equal(context.globalAlpha, 1);
});
