// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { imageDefinitions } from "../src/assets.js";
import { Note } from "../src/core/chart/Note.js";
import { ImageName } from "../src/enums.js";
import BossBattle from "../src/game/play/BossBattle.js";
import {
	percussionPosition,
	renderBossCombo,
	renderBossImpact,
	renderPercussionFlip,
	renderPercussionNote,
} from "../src/game/play/BossSprite.js";
import PlaySession from "../src/game/play/PlaySession.js";

test("a regular chart note starts the five-bounce chain and cooldown", () => {
	const optional = new Note(1, 4900);
	optional.optional = true;
	const hold = new Note(0, 4950, 500);
	const special = new Note(2, 5000);
	const next = new Note(0, 26000);
	const boss = new BossBattle([optional, hold, special, next], 166);
	boss.update(2500, 40000);
	assert.equal(boss.specialNote, special);
	assert.equal(boss.attack, null);
	assert.equal(boss.press(5000), false);
	assert.equal(boss.startChain(5000), false);
	special.status = "hit";
	assert.equal(boss.startChain(5000), true);
	assert.deepEqual(boss.impact, {
		time: 5000,
		side: "chart",
		count: 0,
		lane: 2,
	});
	for (const [side, time, count] of [
		["left", 6500, 1],
		["right", 8500, 2],
		["left", 10400, 3],
		["right", 12200, 4],
		["left", 13900, 5],
	]) {
		assert.equal(boss.attack.side, side);
		assert.equal(boss.attack.time, time);
		assert.equal(
			boss.attack.time - boss.attack.start - (count > 1 ? 600 : 0),
			1500 - (count - 1) * 100,
		);
		assert.equal(boss.press(time), true);
		assert.equal(boss.impact.count, count);
	}
	assert.equal(boss.attack, null);
	boss.update(21899, 40000);
	assert.equal(boss.specialNote, null);
	boss.update(21900, 40000);
	assert.equal(boss.specialNote, next);
	assert.equal(boss.score, 500);
});

test("missed yellow note or bounce ends the attack, and short songs do not start a chain", () => {
	const special = new Note(0, 5000);
	const boss = new BossBattle([special], 166);
	boss.update(2500, 20000);
	special.status = "missed";
	assert.equal(boss.update(5300, 20000), "special");
	assert.equal(boss.attack, null);
	assert.equal(boss.update(5400, 20000), null);

	const other = new Note(0, 5000);
	const bounce = new BossBattle([other], 166);
	bounce.update(2500, 20000);
	other.status = "hit";
	bounce.startChain(5000);
	assert.equal(bounce.update(6766, 20000, 100), null);
	assert.equal(bounce.update(6767, 20000, 100), "bounce");
	assert.equal(bounce.update(7000, 20000), null);

	const short = new BossBattle([new Note(0, 5000)], 166);
	short.update(2500, 10000);
	assert.equal(short.specialNote, null);
});

test("the full chain fits before the song ends even with late hits", () => {
	const note = new Note(0, 5000);
	const end = 5000 + 8900 + 6 * 166 + 100;
	const short = new BossBattle([note], 166);
	short.update(2500, end - 1);
	assert.equal(short.specialNote, null);
	const boss = new BossBattle([note], 166);
	boss.update(2500, end);
	assert.equal(boss.specialNote, note);
	note.status = "hit";
	boss.startChain(5166);
	let finalHit = 0;
	for (let i = 0; i < 5; i++) {
		finalHit = boss.attack.time + 166;
		assert.equal(boss.press(finalHit), true);
	}
	assert.equal(finalHit, end - 100);
});

test("session requires the chart lane before Space, freezes on pause, and damages on a missed bounce", () => {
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
	const special = new Note(0, 5000);
	const session = new PlaySession(
		canvas,
		{ context },
		{
			notes: [special],
			audioBuffer: { duration: 40 },
			boss: true,
		},
	);
	const press = (code, shiftKey = false) => {
		const event = new Event("keydown", { cancelable: true });
		Object.assign(event, { code, repeat: false, shiftKey });
		canvas.dispatchEvent(event);
		return event;
	};
	context.currentTime = 2.5;
	session.update();
	assert.equal(session.boss.specialNote, special);
	press("Space");
	assert.equal(session.boss.attack, null);
	session.togglePause();
	context.currentTime = 12.5;
	press("KeyQ");
	assert.equal(special.status, "pending");
	session.togglePause();
	context.currentTime = 15;
	press("KeyQ");
	assert.equal(special.status, "hit");
	assert.equal(session.boss.attack.side, "left");
	assert.equal(session.feedback, "BOUNCE CHAIN! PRESS SPACE!");
	context.currentTime = 16.5;
	assert.equal(press("Space").defaultPrevented, true);
	assert.equal(session.boss.attack.side, "right");
	assert.equal(session.boss.impact.count, 1);
	context.currentTime = 16.8;
	session.togglePause();
	const position = percussionPosition(
		session.boss.attack,
		session.conductor.songPosition,
		100,
		500,
		45,
		280,
	);
	context.currentTime = 26.8;
	session.update();
	assert.deepEqual(
		percussionPosition(
			session.boss.attack,
			session.conductor.songPosition,
			100,
			500,
			45,
			280,
		),
		position,
	);
	session.togglePause();
	context.currentTime = 28.8;
	session.update();
	assert.equal(session.engine.health, 50);
	assert.equal(session.engine.misses, 1);
	session.update();
	assert.equal(session.engine.health, 50);
	session.dispose();
});

test("percussion flips across both sides before falling without teleporting", () => {
	const note = new Note(0, 5000);
	const boss = new BossBattle([note], 166);
	boss.update(2500, 30000);
	note.status = "hit";
	boss.startChain(5000);
	const first = percussionPosition(boss.attack, 5000, 100, 500, 45, 280);
	assert.deepEqual(first, { x: 100, y: 45, jumping: false, frame: 0 });
	assert.equal(boss.press(6450), true);
	const start = percussionPosition(boss.attack, 6450, 100, 500, 45, 280);
	assert.equal(start.x, 100);
	assert.ok(start.y < 280);
	assert.equal(start.frame, 0);
	const middle = percussionPosition(boss.attack, 6750, 100, 500, 45, 280);
	assert.equal(middle.x, 300);
	assert.equal(middle.frame, 6);
	assert.ok(middle.y < start.y);
	const end = percussionPosition(boss.attack, 7050, 100, 500, 45, 280);
	assert.deepEqual(end, { x: 500, y: 45, jumping: false, frame: 0 });
	assert.equal(percussionPosition(boss.attack, 8450, 100, 500, 45, 280).y, 280);
	assert.equal(boss.press(8450), true);
	assert.equal(percussionPosition(boss.attack, 8450, 100, 500, 45, 280).x, 500);
	assert.equal(percussionPosition(boss.attack, 9050, 100, 500, 45, 280).x, 100);
});

test("bounce count appears outside the highway on the side just hit", () => {
	const boxes = [];
	const context = {
		fillRect: (...args) => boxes.push(args),
	};
	renderBossCombo(context, "left", 112, 528, 280, 1, 100);
	const leftBox = boxes[0];
	assert.ok(leftBox[0] >= 0);
	assert.ok(leftBox[0] + leftBox[2] < 112);
	boxes.length = 0;
	renderBossCombo(context, "right", 112, 528, 280, 2, 100);
	const rightBox = boxes[0];
	assert.ok(rightBox[0] > 528);
	assert.ok(rightBox[0] + rightBox[2] <= 640);
	boxes.length = 0;
	renderBossCombo(context, "right", 112, 528, 280, 5, 700);
	assert.equal(boxes.length, 0);
});

test("a missed yellow chart note costs 50 health, counts once and cannot go below zero", () => {
	for (const [health, expected] of [
		[100, 50],
		[30, 0],
	]) {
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
				notes: [new Note(0, 5000)],
				audioBuffer: { duration: 40 },
				boss: true,
			},
		);
		context.currentTime = 2.5;
		session.update();
		session.engine.health = health;
		context.currentTime = 5.3;
		session.update();
		assert.equal(session.engine.health, expected);
		assert.equal(session.engine.misses, 1);
		assert.equal(session.boss.attack, null);
		assert.equal(session.done, expected === 0);
		session.update();
		assert.equal(session.engine.health, expected);
		session.dispose();
	}
});

test("percussion sprite and rising impact feedback use supplied assets", () => {
	const asset = imageDefinitions.find(
		(entry) => entry.name === ImageName.PercussionNote,
	);
	const png = readFileSync(new URL(`../${asset.path}`, import.meta.url));
	assert.equal(png.readUInt32BE(16), 128);
	assert.equal(png.readUInt32BE(20), 32);
	const calls = [];
	const context = {
		save() {},
		restore() {},
		drawImage: (...args) => calls.push(args),
		strokeRect() {},
		fillRect: () => calls.push("spark"),
	};
	const image = { complete: true, naturalWidth: 128, naturalHeight: 32 };
	renderPercussionNote(context, image, 20, 30, 200);
	assert.equal(calls[0][1], 64);
	const flip = imageDefinitions.find(
		(entry) => entry.name === ImageName.PercussionFlip,
	);
	const flipPng = readFileSync(new URL(`../${flip.path}`, import.meta.url));
	assert.equal(flipPng.readUInt32BE(16), 384);
	assert.equal(flipPng.readUInt32BE(20), 32);
	renderPercussionFlip(context, image, 20, 30, 11);
	assert.equal(calls[1][1], 352);
	calls.length = 0;
	renderBossImpact(context, 20, 30, 200, 1);
	const first = calls.length;
	calls.length = 0;
	renderBossImpact(context, 20, 30, 200, 5);
	assert.ok(calls.length > first);
});
