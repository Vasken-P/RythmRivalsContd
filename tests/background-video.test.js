// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import BackgroundVideo from "../src/game/play/BackgroundVideo.js";

test("background follows gameplay pause and releases its media on exit", async () => {
	class Video extends EventTarget {
		paused = true;
		plays = 0;
		loaded = false;
		play() {
			this.paused = false;
			this.plays++;
			return Promise.resolve();
		}
		pause() {
			this.paused = true;
		}
		removeAttribute(name) {
			this.removed = name;
		}
		load() {
			this.loaded = true;
		}
	}
	const video = new Video();
	const background = new BackgroundVideo(video);
	background.update(true);
	background.update(true);
	assert.equal(video.plays, 1);
	await new Promise((resolve) => setImmediate(resolve));
	background.update(false);
	assert.equal(video.paused, true);
	background.update(true);
	assert.equal(video.plays, 2);
	background.dispose();
	assert.equal(video.paused, true);
	assert.equal(video.removed, "src");
	assert.equal(video.loaded, true);
});

test("background retries if a pending play is interrupted by pause", async () => {
	class Video extends EventTarget {
		paused = true;
		plays = 0;
		play() {
			this.plays++;
			if (this.plays === 1) {
				return new Promise((_resolve, reject) => {
					this.rejectPlay = reject;
				});
			}
			this.paused = false;
			return Promise.resolve();
		}
		pause() {
			this.paused = true;
		}
	}
	const video = new Video();
	const background = new BackgroundVideo(video);
	background.update(true);
	background.update(false);
	background.update(true);
	video.rejectPlay(new Error("Playback interrupted"));
	await new Promise((resolve) => setImmediate(resolve));
	background.update(true);
	assert.equal(video.plays, 2);
	assert.equal(background.failed, false);
});

test("background crops to cover the canvas and darkens the video", () => {
	const video = new EventTarget();
	Object.assign(video, { readyState: 2, videoWidth: 1920, videoHeight: 1080 });
	const background = new BackgroundVideo(video);
	const calls = [];
	const context = {
		drawImage: (...args) => calls.push(args),
		fillRect: (...args) => calls.push(args),
	};
	background.render(context, 640, 480);
	assert.equal(calls[0][0], video);
	assert.ok(Math.abs(calls[0][1] + 106.6667) < 0.001);
	assert.ok(Math.abs(calls[0][3] - 853.3333) < 0.001);
	assert.equal(calls[0][2], 0);
	assert.equal(calls[0][4], 480);
	assert.equal(context.fillStyle, "rgba(0, 0, 0, 0.6)");
	assert.deepEqual(calls[1], [0, 0, 640, 480]);
});
