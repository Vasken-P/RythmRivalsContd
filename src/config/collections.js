import { isDarkluxUnlocked } from "../core/saving/Storage.js";
import { CollectionName, SongName } from "../enums.js";
import { songDefinitions } from "./songs.js";

/** @typedef {"beginner-on-easy" | "gk1" | "gk2" | "world-famous" | "darklux"} CollectionId */
/**
 * @typedef {object} SongCollection
 * @property {CollectionId | null} id Stable collection ID, or null for All.
 * @property {string} name Display name.
 * @property {readonly string[]} songIds Songs included in the collection.
 */

// /** @type {Readonly<Record<CollectionId, SongCollection>>} */
/** @type {Readonly<Partial<Record<CollectionId, SongCollection>>>} */
export const collectionDefinitions = Object.freeze({
	[CollectionName.BeginnerOnEasy]: Object.freeze({
		id: CollectionName.BeginnerOnEasy,
		name: "Beginner on Easy",
		songIds: Object.freeze([
			// SongName.MarryYou,
			SongName.TMYK,
			// SongName.TheChain,
			SongName.Witches,
		]),
	}),
	[CollectionName.GK1]: Object.freeze({
		id: CollectionName.GK1,
		name: "GK1",
		songIds: Object.freeze([SongName.TMYK, SongName.Witches]),
	}),
	[CollectionName.GK2]: Object.freeze({
		id: CollectionName.GK2,
		name: "GK2",
		songIds: Object.freeze([SongName.AloeLite, SongName.Drifting]),
	}),
	// [CollectionName.GreenDay]: Object.freeze({
	// id: CollectionName.GreenDay,
	// name: "Green Day",
	// songIds: Object.freeze([SongName.BasketCase, SongName.WhenIComeAround]),
	// }),
	// [CollectionName.WorldFamous]: Object.freeze({
	// id: CollectionName.WorldFamous,
	// name: "World Famous",
	// songIds: Object.freeze([
	// SongName.TTFTF,
	// SongName.Thunderstruck,
	// SongName.SmokeOnTheWater,
	// ]),
	// }),
	// [CollectionName.Darklux]: Object.freeze({
	// id: CollectionName.Darklux,
	// name: "Darklux",
	// songIds: Object.freeze([
	// SongName.EnterSandman,
	// SongName.SweetChildOMine,
	// SongName.WarPigs,
	// ]),
	// }),
});

/** @returns {readonly SongCollection[]} Collections currently available to play. */
export function getCollectionOptions() {
	const darkluxUnlocked = isDarkluxUnlocked();
	// const darkluxSongs = collectionDefinitions[CollectionName.Darklux].songIds;
	/** @type {string[]} */ const darkluxSongs = []; // Darklux songs removed from the public repo
	const allSongIds = Object.keys(songDefinitions).filter(
		(songId) => !darkluxSongs.includes(songId),
	);
	return Object.freeze([
		Object.freeze({
			id: null,
			name: "ALL",
			songIds: Object.freeze(allSongIds),
		}),
		...Object.values(collectionDefinitions).filter(
			(collection) =>
				collection.id !== CollectionName.Darklux || darkluxUnlocked,
		),
	]);
}

/**
 * @param {string} songId Song catalog ID.
 * @returns {boolean} Whether the song is unlocked for play.
 */
export function isSongUnlocked(songId) {
	// const darkluxSongs = collectionDefinitions[CollectionName.Darklux].songIds;
	/** @type {string[]} */ const darkluxSongs = []; // Darklux songs removed from the public repo
	return !darkluxSongs.includes(songId) || isDarkluxUnlocked();
}

/**
 * @param {unknown} value Collection ID.
 * @returns {value is CollectionId} Whether the ID exists in the catalog.
 */
export function isCollectionId(value) {
	if (typeof value !== "string") return false;
	const collection = Object.values(collectionDefinitions).find(
		(candidate) => candidate.id === value,
	);
	return (
		!!collection &&
		(collection.id !== CollectionName.Darklux || isDarkluxUnlocked())
	);
}
