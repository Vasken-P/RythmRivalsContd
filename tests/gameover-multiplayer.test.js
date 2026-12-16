// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import GameOverState from "../src/states/GameOverState.js";

test("multiplayer results render two podium columns for the two players", () => {
	const rectangles = [];
	const context = {
		fillRect: (...rectangle) => rectangles.push(rectangle),
		strokeRect() {},
	};
	const state = new GameOverState({});
	state.multiplayerResults = {
		players: [
			{
				id: "one",
				name: "PLAYER 1",
				slot: 1,
				connected: true,
				score: 1200,
				combo: 8,
				misses: 1,
				health: 80,
			},
			{
				id: "two",
				name: "PLAYER 2",
				slot: 2,
				connected: true,
				score: 900,
				combo: 5,
				misses: 2,
				health: 70,
			},
		],
	};

	state.renderMultiplayerResults(context);

	assert.ok(
		rectangles.some(
			([x, y, width, height]) =>
				x === 108 && y === 118 && width === 136 && height === 142,
		),
	);
	assert.ok(
		rectangles.some(
			([x, y, width, height]) =>
				x === 372 && y === 162 && width === 136 && height === 98,
		),
	);
});
