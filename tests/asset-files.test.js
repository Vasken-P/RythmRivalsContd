// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "node:test";
import { backgroundVideos, imageDefinitions } from "../src/assets.js";
import { songDefinitions } from "../src/config/songs.js";

test("registered game assets exist", () => {
	const paths = [
		...imageDefinitions.map((image) => image.path),
		...backgroundVideos,
		...Object.values(songDefinitions).flatMap((song) => [
			song.coverPath,
			song.chartPath,
			song.audioPath,
		]),
	];
	for (const path of paths) {
		assert.ok(statSync(new URL(`../${path}`, import.meta.url)).isFile(), path);
	}
});
