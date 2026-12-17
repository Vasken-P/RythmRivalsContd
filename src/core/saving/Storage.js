const LEADERBOARD_SIZE = 10;
const STORAGE_KEY = "rhythm-rivals-highscores";
const DARKLUX_UNLOCK_KEY = "rhythm-rivals-darklux-unlocked";
export const LEADERBOARD_NAME_MAX_LENGTH = 6;

/**
 * @typedef {{ name: string, score: number, misses: number }} LeaderboardEntry
 */

/** @type {Record<string, LeaderboardEntry[]>} */
let leaderboards = {};
let enabled = false;

/**
 * @param {string} songId Song catalog ID.
 * @param {string} difficulty Chart difficulty section.
 * @returns {string} Stable storage key for one leaderboard.
 */
function boardKey(songId, difficulty) {
	if (!songId || !difficulty) {
		throw new Error("A song and difficulty are required for a leaderboard.");
	}
	return JSON.stringify([songId, difficulty]);
}

/**
 * @param {LeaderboardEntry} left First score.
 * @param {LeaderboardEntry} right Second score.
 * @returns {number} Sort order: higher scores, then fewer misses.
 */
function compareEntries(left, right) {
	return right.score - left.score || left.misses - right.misses;
}

/**
 * @returns {Storage} The browser's persistent storage.
 */
function getLocalStorage() {
	try {
		if (typeof localStorage === "undefined") {
			throw new Error("Browser local storage is unavailable.");
		}
		return localStorage;
	} catch (error) {
		throw new Error(
			`Could not access browser local storage: ${error instanceof Error ? error.message : String(error)}`,
		);
	}
}

/** @returns {boolean} Whether the Darklux collection has been unlocked. */
export function isDarkluxUnlocked() {
	return getLocalStorage().getItem(DARKLUX_UNLOCK_KEY) === "true";
}

/**
 * Persist the Darklux unlock once.
 * @returns {boolean} Whether this call newly unlocked the collection.
 */
export function unlockDarklux() {
	const storage = getLocalStorage();
	if (storage.getItem(DARKLUX_UNLOCK_KEY) === "true") return false;
	storage.setItem(DARKLUX_UNLOCK_KEY, "true");
	return true;
}

/**
 * @param {string} contents Saved JSON string.
 * @returns {Record<string, LeaderboardEntry[]>} Validated saved leaderboards.
 */
function parseLeaderboards(contents) {
	let parsed;
	try {
		parsed = JSON.parse(contents);
	} catch (error) {
		throw new Error(
			`Saved highscores are invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
		);
	}
	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
		throw new Error("Saved highscores must contain a leaderboard object.");
	}

	/** @type {Record<string, LeaderboardEntry[]>} */
	const boards = {};
	for (const [key, entries] of Object.entries(parsed)) {
		if (!Array.isArray(entries)) {
			throw new Error(`Saved highscores contain an invalid board: ${key}.`);
		}
		boards[key] = entries
			.filter(
				(entry) =>
					entry &&
					typeof entry.name === "string" &&
					entry.name.trim().length > 0 &&
					entry.name.trim().length <= LEADERBOARD_NAME_MAX_LENGTH &&
					Number.isSafeInteger(entry.score) &&
					entry.score >= 0 &&
					Number.isSafeInteger(entry.misses) &&
					entry.misses >= 0,
			)
			.map((entry) => ({
				name: entry.name.trim(),
				score: entry.score,
				misses: entry.misses,
			}))
			.sort(compareEntries)
			.slice(0, LEADERBOARD_SIZE);
	}
	return boards;
}

/**
 * @param {Storage} storage Browser storage instance.
 * @returns {Record<string, LeaderboardEntry[]>} Current saved leaderboards.
 */
function readStoredLeaderboards(storage) {
	try {
		const contents = storage.getItem(STORAGE_KEY);
		return contents ? parseLeaderboards(contents) : {};
	} catch (error) {
		throw new Error(
			`Could not load browser highscores: ${error instanceof Error ? error.message : String(error)}`,
		);
	}
}

/**
 * Load browser-saved scores and enable the highscore service.
 * @returns {Promise<void>}
 */
export async function loadLocalLeaderboards() {
	leaderboards = readStoredLeaderboards(getLocalStorage());
	enabled = true;
}

/** @returns {boolean} Whether the highscore service is enabled this session. */
export function isHighscoresEnabled() {
	return enabled;
}

/** @returns {void} Disable highscore features without discarding loaded scores. */
export function disableHighscores() {
	enabled = false;
}

/**
 * @param {string} songId Song catalog ID.
 * @param {string} difficulty Chart difficulty section.
 * @returns {LeaderboardEntry[]} The top scores for this song and difficulty.
 */
export function getLeaderboard(songId, difficulty) {
	return leaderboards[boardKey(songId, difficulty)] ?? [];
}

/**
 * @param {string} songId Song catalog ID.
 * @param {string} difficulty Chart difficulty section.
 * @param {number} score Run score.
 * @param {number} misses Run misses.
 * @returns {boolean} Whether the run would be included in the top ten.
 */
export function isLeaderboardWorthy(songId, difficulty, score, misses) {
	if (!enabled) return false;
	const board = getLeaderboard(songId, difficulty);
	if (
		!Number.isSafeInteger(score) ||
		score < 0 ||
		!Number.isSafeInteger(misses) ||
		misses < 0
	) {
		return false;
	}
	if (board.length < LEADERBOARD_SIZE) return true;
	const lowestEntry = board.at(-1);
	if (!lowestEntry) return true;
	return compareEntries({ name: "", score, misses }, lowestEntry) < 0;
}

/**
 * @param {string} songId Song catalog ID.
 * @param {string} difficulty Chart difficulty section.
 * @param {string} name Player-entered display name.
 * @param {number} score Run score.
 * @param {number} misses Run misses.
 * @returns {Promise<boolean>} Whether the entry was saved to the top ten.
 */
export async function submitLeaderboardScore(
	songId,
	difficulty,
	name,
	score,
	misses,
) {
	const key = boardKey(songId, difficulty);
	const normalizedName = name
		.trim()
		.replace(/\s+/g, " ")
		.slice(0, LEADERBOARD_NAME_MAX_LENGTH);
	if (
		!normalizedName ||
		!/^[a-z0-9 ]+$/i.test(normalizedName) ||
		!Number.isSafeInteger(score) ||
		score < 0 ||
		!Number.isSafeInteger(misses) ||
		misses < 0
	) {
		throw new Error("A valid name, score, and miss count are required.");
	}
	if (!enabled) {
		throw new Error("Enable highscores before saving scores.");
	}

	const storage = getLocalStorage();
	const latestLeaderboards = readStoredLeaderboards(storage);
	const board = latestLeaderboards[key] ?? [];
	const entry = { name: normalizedName, score, misses };
	const updated = [...board, entry]
		.sort(compareEntries)
		.slice(0, LEADERBOARD_SIZE);
	if (!updated.includes(entry)) {
		leaderboards = latestLeaderboards;
		return false;
	}
	latestLeaderboards[key] = updated;

	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(latestLeaderboards));
	} catch (error) {
		throw new Error(
			`Could not save highscores in browser storage: ${error instanceof Error ? error.message : String(error)}`,
		);
	}
	leaderboards = readStoredLeaderboards(storage);
	return (leaderboards[key] ?? []).some(
		(saved) =>
			saved.name === entry.name &&
			saved.score === entry.score &&
			saved.misses === entry.misses,
	);
}
