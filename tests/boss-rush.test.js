// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	addBossRushResults,
	BOSS_RUSH_DIFFICULTIES,
	bossRushDefinitions,
	createBossRushRun,
	isBossRushFinalSong,
	isBossRushRun,
} from "../src/config/bossRushes.js";
import { BossRushName, SongName, StateName } from "../src/enums.js";
import PlaySession from "../src/game/play/PlaySession.js";
import GameOverState from "../src/states/GameOverState.js";

test("boss rush catalogs bind each set to its configured songs", () => {
	assert.deepEqual(bossRushDefinitions[BossRushName.GKSet1].songIds, [
		SongName.TMYK,
		SongName.Witches,
		SongName.Cicada,
	]);
	assert.deepEqual(bossRushDefinitions[BossRushName.GKSet2].songIds, [
		SongName.AloeLite,
		SongName.Drifting,
		SongName.Bubbly,
	]);
	assert.deepEqual(BOSS_RUSH_DIFFICULTIES, [
		"EasySingle",
		"MediumSingle",
		"HardSingle",
	]);
});

test("rush runs shuffle exactly their set songs and validate progress", () => {
	const run = createBossRushRun(BossRushName.GKSet1, "HardSingle", () => 0);

	assert.deepEqual(run.songIds, [
		SongName.Witches,
		SongName.Cicada,
		SongName.TMYK,
	]);
	assert.equal(run.index, 0);
	assert.equal(run.score, 0);
	assert.equal(run.misses, 0);
	assert.equal(isBossRushRun(run), true);
	assert.equal(isBossRushFinalSong(run), false);
	assert.deepEqual(addBossRushResults(run, 450, 2), {
		...run,
		score: 450,
		misses: 2,
	});
	assert.equal(
		isBossRushFinalSong({ ...run, index: run.songIds.length - 1 }),
		true,
	);
	assert.equal(
		isBossRushRun({
			...run,
			songIds: [SongName.TMYK, SongName.TMYK, SongName.Cicada],
		}),
		false,
	);
});

test("successful rush results require Enter and carry totals into the next song", () => {
	const presses = new Set();
	const changes = [];
	const run = {
		...createBossRushRun(BossRushName.GKSet2, "MediumSingle", () => 0),
		index: 0,
		score: 2400,
		misses: 3,
	};
	const state = new GameOverState({
		canvas: { element: new EventTarget() },
		input: {
			getMousePosition: () => ({ x: 0, y: 0 }),
			isMouseButtonPressed: () => false,
			isKeyPressed(key) {
				if (!presses.has(key.toUpperCase())) return false;
				presses.delete(key.toUpperCase());
				return true;
			},
		},
		transitions: { change: (...args) => changes.push(args) },
	});

	state.enter({
		songId: run.songIds[0],
		difficulty: run.difficulty,
		score: run.score,
		misses: run.misses,
		bossRush: run,
	});
	assert.equal(state.qualifying, false);

	presses.add("ARROWDOWN");
	state.update(0.016);
	assert.deepEqual(changes, []);
	presses.add("ENTER");
	state.update(0.016);

	assert.equal(changes.length, 1);
	assert.equal(changes[0][0], StateName.Play);
	assert.equal(changes[0][1], "gameplay");
	assert.equal(changes[0][2].songId, run.songIds[1]);
	assert.equal(changes[0][2].bossRush.index, 1);
	assert.equal(changes[0][2].bossRush.score, 2400);
	assert.equal(changes[0][2].bossRush.misses, 3);
	state.exit();
});

test("regular play sessions can run without creating a boss battle", () => {
	const context = { currentTime: 0, state: "running" };
	const output = { context };
	const session = new PlaySession(new EventTarget(), output, {
		notes: [],
		audioBuffer: { duration: 10 },
		boss: false,
		countdown: 1,
	});

	assert.equal(session.boss, null);
	session.dispose();
});
