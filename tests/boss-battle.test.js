// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { imageDefinitions } from "../src/assets.js";
import { Note } from "../src/core/chart/Note.js";
import { ImageName } from "../src/enums.js";
import BossBattle from "../src/game/play/BossBattle.js";
import PlaySession from "../src/game/play/PlaySession.js";

test("boss scores required notes and alternates five counters before cooldown", () => {
	const optional = new Note(1, 1500);
	optional.optional = true;
	const boss = new BossBattle(
		[new Note(0, 1000), optional, new Note(0, 2000)],
		166,
	);
	boss.update(2000, 30000);
	assert.equal(boss.score, 500);
	boss.update(2500, 30000);
	assert.equal(boss.attack.time, 4900);
	assert.equal(boss.press(4500), false);
	for (const [side, time] of [
		["left", 4900],
		["right", 5800],
		["left", 7300],
		["right", 8200],
		["left", 9700],
	]) {
		assert.equal(boss.attack.side, side);
		assert.equal(boss.attack.time, time);
		assert.equal(boss.press(time), true);
	}
	assert.equal(boss.attack, null);
	boss.update(17699, 30000);
	assert.equal(boss.attack, null);
	boss.update(17700, 30000);
	assert.equal(boss.attack.side, "left");
});

test("missed attack penalizes once, observes grace, and cannot start too close to the end", () => {
	const boss = new BossBattle([], 166);
	boss.update(2500, 12000);
	assert.ok(boss.attack);
	assert.equal(boss.update(5166, 12000, 100), false);
	assert.equal(boss.update(5167, 12000, 100), true);
	assert.equal(boss.update(7000, 12000), false);
	boss.update(15000, 16000);
	assert.equal(boss.attack, null);
});

test("session judges Space independently, freezes attacks during pause, and applies damage", () => {
	const canvas = new EventTarget();
	const context = {
		currentTime: 0,
		state: "running",
		createBufferSource: () => ({
			connect() {},
			disconnect() {},
			start() {},
			stop() {},
		}),
	};
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [],
			audioBuffer: { duration: 40 },
			boss: true,
		},
	);
	const press = (code) => {
		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { code, repeat: false });
		canvas.dispatchEvent(event);
		return event;
	};
	context.currentTime = 2.5;
	session.update();
	session.togglePause();
	context.currentTime = 12.5;
	press("Space");
	assert.equal(session.boss.attack.hits, 0);
	session.togglePause();
	context.currentTime = 14.9;
	assert.equal(press("Space").defaultPrevented, true);
	assert.equal(session.boss.attack.side, "right");
	context.currentTime = 16.2;
	session.update();
	assert.equal(session.engine.health, 90);
	assert.equal(session.engine.misses, 1);
	session.update();
	assert.equal(session.engine.health, 90);
	session.dispose();
});

test("supplied boss sprites are registered at their actual sheet dimensions", () => {
	for (const [name, width, height] of [
		[ImageName.GoodKidThrow, 864, 96],
		[ImageName.BossNote, 256, 32],
		[ImageName.BossNoteThrown, 84, 14],
	]) {
		const asset = imageDefinitions.find((entry) => entry.name === name);
		assert.ok(asset);
		const png = readFileSync(new URL(`../${asset.path}`, import.meta.url));
		assert.equal(png.readUInt32BE(16), width);
		assert.equal(png.readUInt32BE(20), height);
	}
});
