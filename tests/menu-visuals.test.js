// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ImageName } from "../src/enums.js";
import Menu from "../src/game/ui/Menu.js";
import { drawPixelText } from "../src/game/ui/PixelFont.js";

test("menu selection previews distinct options, instructions and multiplayer scenes", () => {
	const previousDocument = globalThis.document;
	const backdrop = { dataset: {}, style: {} };
	globalThis.document = {
		getElementById: () => backdrop,
		addEventListener() {},
		removeEventListener() {},
	};
	try {
		let mouse = { x: 0, y: 0 };
		const canvas = new EventTarget();
		canvas.setAttribute = () => {};
		const menu = new Menu(
			{
				canvas: { element: canvas },
				input: {
					isKeyPressed: () => false,
					isMouseButtonPressed: () => false,
					getMousePosition: () => mouse,
				},
				images: {
					get: (name) => ({
						image: {
							complete: true,
							naturalWidth: 576,
							naturalHeight: 324,
							currentSrc: name,
						},
					}),
				},
				stateMachine: { change() {} },
			},
			true,
		);
		const context = {
			save() {},
			restore() {},
			fillRect() {},
			beginPath() {},
			moveTo() {},
			lineTo() {},
			closePath() {},
			fill() {},
			stroke() {},
			translate() {},
			scale() {},
			drawImage() {},
		};
		const scene = () => {
			menu.render(context);
			return backdrop.dataset.source;
		};
		const press = (key) => {
			const event = new Event("keydown", { cancelable: true });
			Object.assign(event, { key, repeat: false });
			canvas.dispatchEvent(event);
			menu.update(0.016);
		};
		assert.equal(scene(), ImageName.BeachSky);
		press("ArrowDown");
		assert.equal(scene(), ImageName.CloudSky);
		mouse = { x: 60, y: 220 };
		menu.update(0.016);
		assert.equal(scene(), ImageName.OceanSky);
		menu.page = "play";
		menu.selected = 1;
		assert.equal(scene(), ImageName.IslandSky);
		menu.page = "options";
		assert.equal(scene(), ImageName.CloudSky);
		menu.dispose();
	} finally {
		globalThis.document = previousDocument;
	}
});

test("bitmap text uses whole-pixel coordinates and has distinct glyphs", () => {
	const rectangles = [];
	drawPixelText(
		{ fillRect: (...rect) => rectangles.push(rect) },
		"A?",
		2.4,
		20.8,
		2,
	);
	drawPixelText(
		{ fillRect: (...rect) => rectangles.push(rect) },
		"A",
		18.4,
		20.8,
		1.5,
	);
	assert.ok(rectangles.length > 0);
	assert.ok(rectangles.every((rect) => rect.every(Number.isInteger)));
	assert.ok(rectangles.some(([x]) => x >= 14));
});
