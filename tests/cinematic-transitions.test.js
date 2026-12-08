// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import BackgroundVideo from "../src/game/play/BackgroundVideo.js";
import Menu from "../src/game/ui/Menu.js";
import ScreenFade from "../src/game/ui/ScreenFade.js";

test("crossfade pauses both videos and alternates them after each blend", async () => {
	class Video extends EventTarget {
		paused = true;
		currentTime = 0;
		duration = 10;
		readyState = 4;
		play() {
			this.paused = false;
			return Promise.resolve();
		}
		pause() {
			this.paused = true;
		}
		removeAttribute() {}
		load() {}
	}
	const first = new Video();
	const second = new Video();
	const background = new BackgroundVideo(first, second, 0.35);
	background.update(true);
	first.currentTime = 9;
	background.update(true);
	assert.equal(background.crossfading, true);
	assert.equal(second.paused, false);
	second.currentTime = 0.5;
	background.update(false);
	assert.equal(first.paused, true);
	assert.equal(second.paused, true);
	await new Promise((resolve) => setImmediate(resolve));
	background.update(true);
	second.currentTime = 1;
	background.update(true);
	assert.equal(background.video, second);
	assert.equal(background.nextVideo, first);
	assert.equal(first.currentTime, 0);
	background.dispose();
});

test("screen fade completes only after its elapsed duration", () => {
	const fade = new ScreenFade(false);
	fade.start();
	assert.equal(fade.update(0.1), false);
	assert.equal(fade.update(0.1), true);
	assert.equal(fade.active, false);
});

test("song select state is entered only after the outgoing fade", () => {
	const canvas = new EventTarget();
	canvas.setAttribute = () => {};
	const changes = [];
	const menu = new Menu(
		{
			canvas: { element: canvas },
			input: { isKeyPressed: () => false, isMouseButtonPressed: () => false },
			stateMachine: { change: (name) => changes.push(name) },
		},
		false,
	);
	menu.go("start");
	for (let i = 0; i < 2; i++) menu.update(0.1);
	assert.deepEqual(changes, []);
	menu.update(0.1);
	assert.deepEqual(changes, ["song-select"]);
	menu.dispose();
});
