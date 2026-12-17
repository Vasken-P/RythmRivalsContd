// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import { installFullscreen } from "../src/game/ui/Fullscreen.js";

test("fullscreen does not bind a keyboard shortcut", () => {
	const previousWindow = globalThis.window;
	const previousDocument = globalThis.document;
	const windowEvents = [];
	const documentEvents = [];
	globalThis.window = {
		addEventListener: (type) => windowEvents.push(type),
	};
	globalThis.document = {
		addEventListener: (type) => documentEvents.push(type),
	};

	try {
		installFullscreen();
		assert.deepEqual(windowEvents, []);
		assert.deepEqual(documentEvents, ["fullscreenchange"]);
	} finally {
		if (previousWindow === undefined) delete globalThis.window;
		else globalThis.window = previousWindow;
		if (previousDocument === undefined) delete globalThis.document;
		else globalThis.document = previousDocument;
	}
});
