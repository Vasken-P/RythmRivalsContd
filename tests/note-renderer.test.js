// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { imageDefinitions } from "../src/assets.js";
import {
	NOTE_LANES,
	renderNoteHead,
	renderNoteTarget,
} from "../src/game/play/NoteRenderer.js";

test("each lane has a matching registered optional sprite", () => {
	assert.equal(NOTE_LANES.length, 8);
	assert.equal(new Set(NOTE_LANES.map((lane) => lane.image)).size, 8);
	for (const { image, optionalImage } of NOTE_LANES) {
		assert.equal(optionalImage, `${image}-disabled`);
		for (const name of [image, optionalImage]) {
			const definition = imageDefinitions.find((entry) => entry.name === name);
			assert.ok(definition, `Missing image definition for ${name}`);
			const png = readFileSync(
				new URL(`../${definition.path}`, import.meta.url),
			);
			assert.equal(png.readUInt32BE(16), 32);
			assert.equal(png.readUInt32BE(20), 32);
		}
	}
});

test("each lane has a matching registered background sprite", () => {
	assert.equal(new Set(NOTE_LANES.map((lane) => lane.laneImage)).size, 8);
	for (const { laneImage, image } of NOTE_LANES) {
		assert.equal(laneImage, image.replace("music-note-", "lane-"));
		const definition = imageDefinitions.find(
			(entry) => entry.name === laneImage,
		);
		assert.ok(definition, `Missing image definition for ${laneImage}`);
		const png = readFileSync(new URL(`../${definition.path}`, import.meta.url));
		assert.equal(png.readUInt32BE(16), 52);
		assert.equal(png.readUInt32BE(20), 272);
	}
});

test("lane targets light up for as long as their key is held", () => {
	const sprite = { complete: true, naturalWidth: 32, naturalHeight: 32 };
	const calls = [];
	const context = {
		save() {},
		restore() {},
		strokeRect() {
			calls.push(["outline", this.strokeStyle]);
		},
		drawImage(image) {
			calls.push(["sprite", image, this.globalAlpha]);
		},
	};
	renderNoteTarget(context, sprite, 100, 200, "#00ff00", false);
	assert.deepEqual(calls, [["sprite", sprite, 0.5]]);
	calls.length = 0;
	renderNoteTarget(context, sprite, 100, 200, "#00ff00", true);
	assert.deepEqual(calls, [
		["outline", "#fff4a8"],
		["sprite", sprite, 1],
	]);
});

test("note heads use the lane sprite and flash for octave notes", () => {
	const sprite = { complete: true, naturalWidth: 32, naturalHeight: 32 };
	const calls = [];
	const context = {
		fillRect(...args) {
			calls.push(["border", this.fillStyle, ...args]);
		},
		drawImage(...args) {
			calls.push(["sprite", ...args]);
		},
	};
	renderNoteHead(context, sprite, 100, 200, "#00ff00", false, 0);
	assert.deepEqual(calls, [["sprite", sprite, 84, 184, 32, 32]]);
	calls.length = 0;
	renderNoteHead(context, sprite, 100, 200, "#00ff00", true, 160);
	assert.equal(calls[0][1], "#ff64e8");
	assert.equal(calls[1][0], "sprite");
});

test("a note stays visible while its sprite is loading", () => {
	const calls = [];
	const context = {
		beginPath() {},
		roundRect(...args) {
			calls.push(args);
		},
		fill() {
			calls.push(this.fillStyle);
		},
	};
	renderNoteHead(context, { complete: false }, 100, 200, "#00ff00", true, 0);
	assert.deepEqual(calls, [[82, 194, 36, 12, 4], "#ffffff"]);
});
