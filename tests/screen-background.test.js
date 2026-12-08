// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ImageName } from "../src/enums.js";
import { renderScreenBackground } from "../src/game/ui/ScreenBackground.js";

test("screen backgrounds use native-size layers and animate foreground clouds", () => {
	const backdrop = { dataset: {}, style: {} };
	const previousDocument = globalThis.document;
	globalThis.document = { getElementById: () => backdrop };
	try {
		const calls = [];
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
		const context = {
			fillRect() {},
			save() {},
			restore() {},
			translate() {},
			scale() {},
			drawImage: (...args) => calls.push(args),
		};
		renderScreenBackground(context, images, ImageName.SongSelect, 0);
		assert.equal(backdrop.dataset.source, ImageName.OceanSky);
		assert.equal(calls.length, 12);
		assert.deepEqual(
			[...new Set(calls.map(([image]) => image.name))],
			[
				ImageName.OceanSky,
				ImageName.OceanClouds,
				ImageName.OceanCloudsNear,
				ImageName.OceanShore,
			],
		);
		assert.ok(calls.every((args) => args.length === 3));
		for (const cloud of [ImageName.OceanClouds, ImageName.OceanCloudsNear]) {
			const centeredCloud = calls.find(
				([image, x]) => image.name === cloud && x === 32,
			);
			assert.deepEqual(centeredCloud?.slice(1), [32, 0]);
		}
		const initialCloud = calls.find(
			([image, x]) => image.name === ImageName.OceanClouds && x === 32,
		);
		calls.length = 0;
		renderScreenBackground(context, images, ImageName.SongSelect, 10);
		const movingCloud = calls.find(
			([image, x]) => image.name === ImageName.OceanClouds && x > 32,
		);
		assert.ok(initialCloud && movingCloud);
		renderScreenBackground(context, images, ImageName.Options, 0);
		assert.equal(backdrop.dataset.source, ImageName.BeachSky);
	} finally {
		globalThis.document = previousDocument;
	}
});
