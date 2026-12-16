// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { imageDefinitions } from "../src/assets.js";
import { ImageName } from "../src/enums.js";
import {
	renderBossIdle,
	renderBossStage,
	renderBossThrow,
} from "../src/game/play/BossSprite.js";

test("the stage is registered and positioned beneath Good Kid", () => {
	const definition = imageDefinitions.find(
		(entry) => entry.name === ImageName.GoodKidStage,
	);
	assert.ok(definition);
	const png = readFileSync(new URL(`../${definition.path}`, import.meta.url));
	assert.equal(png.readUInt32BE(16), 112);
	assert.equal(png.readUInt32BE(20), 24);
	const stage = { complete: true, naturalWidth: 112, naturalHeight: 24 };
	const calls = [];
	const context = {
		save() {},
		restore() {},
		drawImage(...args) {
			calls.push(args);
		},
	};
	renderBossStage(context, stage);
	assert.deepEqual(calls, [[stage, 528, 308, 112, 24]]);
	renderBossStage(context, { complete: false });
	assert.equal(calls.length, 1);
});

test("boss idle animation uses the supplied four-frame sheet and loops", () => {
	const definition = imageDefinitions.find(
		(entry) => entry.name === ImageName.GoodKidIdle,
	);
	assert.ok(definition);
	const png = readFileSync(new URL(`../${definition.path}`, import.meta.url));
	assert.equal(png.readUInt32BE(16), 384);
	assert.equal(png.readUInt32BE(20), 96);

	const sprite = { complete: true, naturalWidth: 384, naturalHeight: 96 };
	const calls = [];
	const context = {
		save() {},
		restore() {},
		drawImage(...args) {
			calls.push(args);
		},
	};
	for (const elapsed of [0, 0.21, 0.41, 0.61, 0.81]) {
		renderBossIdle(context, sprite, elapsed);
	}
	assert.deepEqual(
		calls.map((call) => call[1]),
		[0, 96, 192, 288, 0],
	);
	assert.deepEqual(calls[0].slice(2), [0, 96, 96, 512, 186, 128, 128]);
});

test("boss throw animation uses the same enlarged display size as idle", () => {
	const sprite = { complete: true, naturalWidth: 864, naturalHeight: 96 };
	const calls = [];
	const context = {
		save() {},
		restore() {},
		drawImage(...args) {
			calls.push(args);
		},
	};
	renderBossThrow(context, sprite, 0);
	assert.deepEqual(calls, [[sprite, 0, 0, 96, 96, 512, 186, 128, 128]]);
});

test("boss idle does not draw before the sprite sheet loads", () => {
	let drawn = false;
	renderBossIdle({ drawImage: () => (drawn = true) }, { complete: false }, 0);
	assert.equal(drawn, false);
});
