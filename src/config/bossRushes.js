import { BossRushName, SongName } from "../enums.js";

/** @typedef {"EasySingle" | "MediumSingle" | "HardSingle"} BossRushDifficulty */
/** @typedef {"gk-set-1" | "gk-set-2"} BossRushId */
/**
 * @typedef {object} BossRushRun
 * @property {BossRushId} setId Set catalog ID.
 * @property {string[]} songIds Shuffled songs for this run.
 * @property {number} index Current song index.
 * @property {BossRushDifficulty} difficulty Selected chart difficulty.
 * @property {number} score Score accumulated before the current song.
 * @property {number} misses Misses accumulated before the current song.
 */
/**
 * @typedef {object} BossRushDefinition
 * @property {BossRushId} id Stable set ID.
 * @property {string} name Display name.
 * @property {readonly string[]} songIds Songs included in the set.
 */

/** @type {readonly BossRushDifficulty[]} */
export const BOSS_RUSH_DIFFICULTIES = Object.freeze([
	"EasySingle",
	"MediumSingle",
	"HardSingle",
]);

/**
 * @param {unknown} value Difficulty value.
 * @returns {value is BossRushDifficulty} Whether the difficulty is supported.
 */
function isBossRushDifficulty(value) {
	return BOSS_RUSH_DIFFICULTIES.some((difficulty) => difficulty === value);
}

/** @type {Readonly<Record<BossRushId, BossRushDefinition>>} */
export const bossRushDefinitions = Object.freeze({
	[BossRushName.GKSet1]: Object.freeze({
		id: BossRushName.GKSet1,
		name: "GK Set 1",
		songIds: Object.freeze([SongName.TMYK, SongName.Witches, SongName.Cicada]),
	}),
	[BossRushName.GKSet2]: Object.freeze({
		id: BossRushName.GKSet2,
		name: "GK Set 2",
		songIds: Object.freeze([
			SongName.AloeLite,
			SongName.Drifting,
			SongName.Bubbly,
		]),
	}),
});

/**
 * Build a new run with a shuffled order and empty cumulative totals.
 * @param {BossRushId} setId Set catalog ID.
 * @param {BossRushDifficulty} difficulty Selected chart difficulty.
 * @param {() => number} [random] Random source returning a value in [0, 1).
 * @returns {BossRushRun} A playable boss-rush run.
 */
export function createBossRushRun(setId, difficulty, random = Math.random) {
	const definition = bossRushDefinitions[setId];
	if (!definition) throw new Error(`Unknown boss rush set "${setId}".`);
	if (!BOSS_RUSH_DIFFICULTIES.includes(difficulty)) {
		throw new Error(`Unsupported boss rush difficulty "${difficulty}".`);
	}

	const songIds = [...definition.songIds];
	for (let index = songIds.length - 1; index > 0; index--) {
		const sample = random();
		if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
			throw new RangeError(
				"Boss rush random source must return a value in [0, 1).",
			);
		}
		const swapIndex = Math.floor(sample * (index + 1));
		[songIds[index], songIds[swapIndex]] = [songIds[swapIndex], songIds[index]];
	}

	return { setId, songIds, index: 0, difficulty, score: 0, misses: 0 };
}

/**
 * Check that a run contains exactly the songs from its set and valid progress.
 * @param {unknown} value Run data.
 * @returns {value is BossRushRun} Whether the value is a valid run.
 */
export function isBossRushRun(value) {
	if (
		typeof value !== "object" ||
		value === null ||
		!("setId" in value) ||
		typeof value.setId !== "string" ||
		!("songIds" in value) ||
		!Array.isArray(value.songIds) ||
		!("index" in value) ||
		typeof value.index !== "number" ||
		!("difficulty" in value) ||
		!isBossRushDifficulty(value.difficulty) ||
		!("score" in value) ||
		typeof value.score !== "number" ||
		!("misses" in value) ||
		typeof value.misses !== "number"
	)
		return false;

	const definition = Object.values(bossRushDefinitions).find(
		(set) => set.id === value.setId,
	);
	return (
		definition !== undefined &&
		value.songIds.length === definition.songIds.length &&
		value.songIds.every(
			(songId) =>
				typeof songId === "string" && definition.songIds.includes(songId),
		) &&
		new Set(value.songIds).size === definition.songIds.length &&
		Number.isSafeInteger(value.index) &&
		value.index >= 0 &&
		value.index < value.songIds.length &&
		BOSS_RUSH_DIFFICULTIES.includes(value.difficulty) &&
		Number.isSafeInteger(value.score) &&
		value.score >= 0 &&
		Number.isSafeInteger(value.misses) &&
		value.misses >= 0
	);
}

/**
 * @param {unknown} run Run data.
 * @returns {boolean} Whether Good Kid should appear in this run's current song.
 */
export function isBossRushFinalSong(run) {
	return isBossRushRun(run) && run.index === run.songIds.length - 1;
}

/**
 * Add a completed song's results to the run totals.
 * @param {BossRushRun} run Current run.
 * @param {number} score Score from the completed song.
 * @param {number} misses Misses from the completed song.
 * @returns {BossRushRun} Updated run totals.
 */
export function addBossRushResults(run, score, misses) {
	if (!isBossRushRun(run))
		throw new TypeError("Boss rush run data is invalid.");
	if (
		!Number.isSafeInteger(score) ||
		score < 0 ||
		!Number.isSafeInteger(misses) ||
		misses < 0
	) {
		throw new RangeError(
			"Boss rush results must be non-negative safe integers.",
		);
	}
	const totalScore = run.score + score;
	const totalMisses = run.misses + misses;
	if (!Number.isSafeInteger(totalScore) || !Number.isSafeInteger(totalMisses)) {
		throw new RangeError(
			"Boss rush totals exceed the supported integer range.",
		);
	}
	return { ...run, score: totalScore, misses: totalMisses };
}
