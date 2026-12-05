// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ImageName } from "../src/enums.js";
import { renderScreenBackground } from "../src/game/ui/ScreenBackground.js";

test("gameplay beach pans each layer by its depth without moving the sky", () => {
	const previousDocument = globalThis.document;
	globalThis.document = {
		getElementById: () => ({ dataset: {}, style: {} }),
	};
	try {
		const images = {
			get: (name) => ({
				image: {
					name,
					complete: true,
					naturalWidth: 576,
					naturalHeight: 324,
					currentSrc: name,
				},
			}),
		};
		const positions = (time) => {
			const calls = new Map();
			let translation = 0;
			const stack = [];
			const context = {
				fillRect() {},
				save() {
					stack.push(translation);
				},
				restore() {
					translation = stack.pop();
				},
				translate(x) {
					translation += x;
				},
				scale() {},
				drawImage(image, x) {
					const list = calls.get(image.name) ?? [];
					list.push(x + translation);
					calls.set(image.name, list);
				},
			};
			renderScreenBackground(context, images, ImageName.Menu, time, true);
			return calls;
		};
		const start = positions(0);
		const later = positions(7);
		const movement = (layer) => later.get(layer)[1] - start.get(layer)[1];
		assert.equal(movement(ImageName.BeachSky), 0);
		assert.equal(movement(ImageName.BeachClouds), 8);
		assert.equal(movement(ImageName.BeachWater), 16);
		assert.equal(movement(ImageName.BeachPalm), 28);
	} finally {
		globalThis.document = previousDocument;
	}
});
