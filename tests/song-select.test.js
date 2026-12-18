// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
// import { existsSync, readFileSync } from "node:fs";
import { after, test } from "node:test";
import {
	collectionDefinitions,
	getCollectionOptions,
} from "../src/config/collections.js";
import { songDefinitions } from "../src/config/songs.js";
// import ChartParser from "../src/core/chart/ChartParser.js";
import { CollectionName, SongName, StateName } from "../src/enums.js";
import SongSelectScreen from "../src/game/ui/SongSelectScreen.js";
import SongSelectState from "../src/states/SongSelectState.js";

const previousStorage = Object.getOwnPropertyDescriptor(
	globalThis,
	"localStorage",
);
const storage = new Map();
Object.defineProperty(globalThis, "localStorage", {
	configurable: true,
	value: {
		getItem: (key) => storage.get(key) ?? null,
		setItem: (key, value) => storage.set(key, String(value)),
	},
});
after(() => {
	if (previousStorage) {
		Object.defineProperty(globalThis, "localStorage", previousStorage);
	} else {
		delete globalThis.localStorage;
	}
});

const chartSongMetadata = `[Song]
{
  Name = "Test Song"
  Artist = "Test Artist"
  Album = "Test Album"
  Year = "2025"
  Charter = "Test Charter"
  Genre = "rock"
  Resolution = 192
}`;
const chartWithAllDifficulties = [
	chartSongMetadata,
	...["EasySingle", "MediumSingle", "HardSingle", "ExpertSingle"].map(
		(difficulty) => `[${difficulty}]\n{\n  0 = N 0 0\n}`,
	),
].join("\n");
const expertOnlyChart = `${chartSongMetadata}\n[ExpertSingle]\n{\n  0 = N 0 0\n}`;
// const newSongIds = [
// SongName.BadApple,
// SongName.BasketCase,
// SongName.EnterSandman,
// SongName.LastChristmas,
// SongName.MarryYou,
// SongName.SmokeOnTheWater,
// SongName.SweetChildOMine,
// SongName.TheChain,
// SongName.Thunderstruck,
// SongName.VivaLaVida,
// SongName.WarPigs,
// SongName.WhenIComeAround,
// ];

/** Create a song selector with mocked input, services and chart requests. */
function createSongSelectState() {
	const keys = new Set();
	const changes = [];
	let mouse = { x: 0, y: 0 };
	let clicked = false;
	const canvas = { setAttribute() {} };
	const state = new SongSelectState({
		canvas: { element: canvas },
		input: {
			isKeyPressed(key) {
				const normalized = key.toUpperCase();
				if (!keys.has(normalized)) return false;
				keys.delete(normalized);
				return true;
			},
			isMouseButtonPressed() {
				const wasClicked = clicked;
				clicked = false;
				return wasClicked;
			},
			getMousePosition: () => mouse,
		},
		images: { get: () => undefined },
		transitions: {
			active: false,
			change: (...args) => changes.push(args),
		},
	});

	return {
		state,
		changes,
		press(key) {
			keys.add(key.toUpperCase());
			state.update(0.016);
		},
		click(x, y) {
			mouse = { x, y };
			clicked = true;
			state.update(0.016);
		},
	};
}

// test("new songs reference existing artwork, audio, and playable chart data", () => {
// for (const songId of newSongIds) {
// const song = songDefinitions[songId];
// assert.ok(song, `Song ${songId} is registered`);
// assert.ok(
// existsSync(song.coverPath.slice(2)),
// `${song.name} artwork exists`,
// );
// assert.ok(existsSync(song.audioPath.slice(2)), `${song.name} audio exists`);
// assert.ok(existsSync(song.chartPath.slice(2)), `${song.name} chart exists`);

// const chart = readFileSync(song.chartPath.slice(2), "utf8");
// assert.ok(
// ChartParser.parse(chart, song.difficulty).notes.length > 0,
// `${song.name} default difficulty has notes`,
// );
// }
// });

test("song registrations are alphabetized by display name", () => {
	const names = Object.values(songDefinitions).map(({ name }) =>
		name.toLowerCase(),
	);
	assert.deepEqual(names, [...names].sort());
});

test("difficulty arrows are narrow, taller-than-wide chevrons", () => {
	const paths = [];
	let path;
	const screen = new SongSelectScreen();
	screen.render(
		{
			fillRect() {},
			save() {},
			restore() {},
			beginPath() {
				path = [];
			},
			moveTo(x, y) {
				path.push([x, y]);
			},
			lineTo(x, y) {
				path.push([x, y]);
			},
			stroke() {
				paths.push(path);
			},
		},
		{
			song: songDefinitions[SongName.AloeLite],
			previousSong: "Witches",
			nextSong: "Tell Me You Know",
			metadata: null,
			difficulty: "ExpertSingle",
			difficultyNumber: 4,
			difficultyCount: 4,
			loading: false,
			error: null,
		},
	);

	assert.equal(paths.length, 2);
	for (const points of paths) {
		const xs = points.map(([x]) => x);
		const ys = points.map(([, y]) => y);
		assert.ok(
			Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs),
		);
	}
});

test("collection catalog includes the requested song memberships", () => {
	assert.deepEqual(
		collectionDefinitions[CollectionName.BeginnerOnEasy].songIds,
		[SongName.Witches, SongName.TMYK],
	);
	assert.deepEqual(collectionDefinitions[CollectionName.GK1].songIds, [
		SongName.TMYK,
		SongName.Witches,
	]);
	assert.deepEqual(collectionDefinitions[CollectionName.GK2].songIds, [
		SongName.AloeLite,
		SongName.Drifting,
	]);
	assert.deepEqual(collectionDefinitions[CollectionName.GK4].songIds, [
		SongName.Bubbly,
	]);
	assert.deepEqual(collectionDefinitions[CollectionName.WorldFamous].songIds, [
		SongName.TTFTF,
		SongName.Thunderstruck,
		SongName.SmokeOnTheWater,
	]);
});

test("album art is centered without cropping or an opaque overlay", () => {
	const originalImage = globalThis.Image;
	const drawCalls = [];
	const fills = [];
	globalThis.Image = class {
		constructor() {
			this.complete = true;
			this.naturalWidth = 512;
			this.naturalHeight = 512;
		}
	};

	try {
		const screen = new SongSelectScreen();
		screen.render(
			{
				fillRect(...args) {
					fills.push(args);
				},
				drawImage(...args) {
					drawCalls.push(args);
				},
				save() {},
				restore() {},
				beginPath() {},
				moveTo() {},
				lineTo() {},
				stroke() {},
			},
			{
				song: songDefinitions[SongName.AloeLite],
				previousSong: "Witches",
				nextSong: "Tell Me You Know",
				metadata: null,
				difficulty: "MediumSingle",
				difficultyNumber: 2,
				difficultyCount: 4,
				loading: false,
				error: null,
			},
		);

		assert.equal(drawCalls.length, 1);
		assert.deepEqual(drawCalls[0].slice(1), [230, 0, 180, 180]);
		assert.equal(
			fills.some((args) => args.join(",") === "0,0,640,180"),
			false,
		);
	} finally {
		if (originalImage === undefined) delete globalThis.Image;
		else globalThis.Image = originalImage;
	}
});

test("song selector reads chart difficulties and launches the chosen one", async () => {
	const originalFetch = globalThis.fetch;
	globalThis.fetch = async () => ({
		ok: true,
		text: async () => chartWithAllDifficulties,
	});

	try {
		const { state, changes, press } = createSongSelectState();
		state.enter({});
		await new Promise(setImmediate);

		assert.deepEqual(state.difficulties, [
			"EasySingle",
			"MediumSingle",
			"HardSingle",
			"ExpertSingle",
		]);
		const defaultDifficultyIndex = state.difficulties.indexOf(
			songDefinitions[SongName.AloeLite].difficulty,
		);
		const previousDifficulty =
			state.difficulties[
				(defaultDifficultyIndex - 1 + state.difficulties.length) %
					state.difficulties.length
			];
		assert.equal(
			state.selectedDifficulty,
			state.difficulties[defaultDifficultyIndex],
		);
		assert.equal(state.metadata.Artist, "Test Artist");
		assert.equal(state.metadata.Album, "Test Album");

		press("A");
		assert.equal(
			state.selectedDifficulty,
			state.difficulties[
				(defaultDifficultyIndex - 1 + state.difficulties.length) %
					state.difficulties.length
			],
		);
		press("D");
		assert.equal(
			state.selectedDifficulty,
			state.difficulties[defaultDifficultyIndex],
		);
		press("A");
		assert.equal(
			state.selectedDifficulty,
			state.difficulties[
				(defaultDifficultyIndex - 1 + state.difficulties.length) %
					state.difficulties.length
			],
		);
		press("Enter");

		assert.deepEqual(changes, [
			[
				StateName.Play,
				"gameplay",
				{
					songId: SongName.AloeLite,
					difficulty: previousDifficulty,
					collectionId: null,
				},
			],
		]);
	} finally {
		globalThis.fetch = originalFetch;
	}
});

test("changing songs resets difficulty to the new song default and Escape returns to modes", async () => {
	const originalFetch = globalThis.fetch;
	globalThis.fetch = async (path) => ({
		ok: true,
		text: async () =>
			String(path).includes("TMYK")
				? expertOnlyChart
				: chartWithAllDifficulties,
	});

	try {
		const { state, changes, press } = createSongSelectState();
		state.enter({});
		await new Promise(setImmediate);
		const defaultDifficultyIndex = state.difficulties.indexOf(
			songDefinitions[SongName.AloeLite].difficulty,
		);
		press("A");
		assert.equal(
			state.selectedDifficulty,
			state.difficulties[
				(defaultDifficultyIndex - 1 + state.difficulties.length) %
					state.difficulties.length
			],
		);

		for (
			let remainingSongs = state.songs.length;
			state.currentChoice.id !== SongName.TMYK && remainingSongs > 0;
			remainingSongs--
		) {
			press("S");
		}
		assert.equal(state.currentChoice.id, SongName.TMYK);
		assert.equal(
			state.selectedDifficulty,
			songDefinitions[SongName.TMYK].difficulty,
		);
		const selectedCarouselItem = state.carouselItems.find(
			(item) => item.slot === 0,
		);
		const secondNextCarouselItem = state.carouselItems.find(
			(item) => item.slot === 2,
		);
		await new Promise(setImmediate);
		assert.deepEqual(state.difficulties, ["ExpertSingle"]);

		const previousSongId =
			state.songs[
				(state.selectedSongIndex - 1 + state.songs.length) % state.songs.length
			].id;
		press("W");
		assert.equal(state.currentChoice.id, previousSongId);
		assert.equal(selectedCarouselItem.slot, 1);
		assert.equal(secondNextCarouselItem.slot, 3);
		assert.equal(
			state.selectedDifficulty,
			songDefinitions[previousSongId].difficulty,
		);
		await new Promise(setImmediate);

		press("S");
		assert.equal(state.currentChoice.id, SongName.TMYK);
		const departingSelectedItem = state.carouselItems.find(
			(item) => item.slot === -1,
		);
		const enteringNextItem = state.carouselItems.find(
			(item) => item.slot === 1,
		);
		assert.ok(departingSelectedItem);
		assert.ok(enteringNextItem);
		assert.ok(enteringNextItem.opacity < 1);
		state.update(0.125);
		assert.ok(enteringNextItem.y < 340);
		assert.ok(enteringNextItem.y > 310);
		state.update(0.125);
		assert.equal(departingSelectedItem.y, 250);
		assert.equal(enteringNextItem.y, 310);
		await new Promise(setImmediate);

		press("Escape");
		assert.deepEqual(changes, [
			[StateName.TitleScreen, "back", { menuPage: "play" }],
		]);
	} finally {
		globalThis.fetch = originalFetch;
	}
});

test("collection arrow controls filter songs and preserve the selected song", async () => {
	const originalFetch = globalThis.fetch;
	globalThis.fetch = async () => ({
		ok: true,
		text: async () => chartWithAllDifficulties,
	});

	try {
		const { state, changes, click, press } = createSongSelectState();
		state.enter({ songId: SongName.Witches });
		await new Promise(setImmediate);
		assert.equal(state.currentCollection.name, "ALL");
		assert.equal(state.songs.length, getCollectionOptions()[0].songIds.length);

		click(360, 202);
		assert.equal(state.currentCollection.name, "Beginner on Easy");
		assert.deepEqual(
			state.songs.map(({ id }) => id),
			[SongName.Witches, SongName.TMYK],
		);
		assert.equal(state.currentChoice.id, SongName.Witches);
		await new Promise(setImmediate);

		click(360, 202);
		assert.equal(state.currentCollection.name, "GK1");
		assert.deepEqual(
			state.songs.map(({ id }) => id),
			[SongName.TMYK, SongName.Witches],
		);
		assert.equal(state.currentChoice.id, SongName.Witches);
		await new Promise(setImmediate);

		press("Enter");
		assert.deepEqual(changes[0], [
			StateName.Play,
			"gameplay",
			{
				songId: SongName.Witches,
				difficulty: "EasySingle",
				collectionId: CollectionName.GK1,
			},
		]);
	} finally {
		globalThis.fetch = originalFetch;
	}
});

test("re-entering song selection restores the song but resets its difficulty", async () => {
	const originalFetch = globalThis.fetch;
	globalThis.fetch = async () => ({
		ok: true,
		text: async () => chartWithAllDifficulties,
	});

	try {
		const { state } = createSongSelectState();
		state.enter({ songId: SongName.TMYK });

		assert.equal(state.currentChoice.id, SongName.TMYK);
		assert.equal(
			state.selectedDifficulty,
			songDefinitions[SongName.TMYK].difficulty,
		);
		await new Promise(setImmediate);
		assert.equal(state.metadata.Artist, "Test Artist");
	} finally {
		globalThis.fetch = originalFetch;
	}
});
