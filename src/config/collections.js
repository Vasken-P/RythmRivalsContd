import { songDefinitions } from "./songs.js";
import { CollectionName, SongName } from "../enums.js";

/** @typedef {"beginner-on-easy" | "gk1" | "gk2" | "gk4" | "world-famous"} CollectionId */
/**
 * @typedef {object} SongCollection
 * @property {CollectionId | null} id Stable collection ID, or null for All.
 * @property {string} name Display name.
 * @property {readonly string[]} songIds Songs included in the collection.
 */

/** @type {Readonly<Record<CollectionId, SongCollection>>} */
export const collectionDefinitions = Object.freeze({
	[CollectionName.BeginnerOnEasy]: Object.freeze({
		id: CollectionName.BeginnerOnEasy,
		name: "Beginner on Easy",
		songIds: Object.freeze([SongName.Witches, SongName.TMYK]),
	}),
	[CollectionName.GK1]: Object.freeze({
		id: CollectionName.GK1,
		name: "GK1",
		songIds: Object.freeze([SongName.TMYK, SongName.Witches]),
	}),
	[CollectionName.GK2]: Object.freeze({
		id: CollectionName.GK2,
		name: "GK2",
		songIds: Object.freeze([
			SongName.AloeLite,
			SongName.Drifting,
		]),
	}),
	[CollectionName.GK4]: Object.freeze({
		id: CollectionName.GK4,
		name: "GK4",
		songIds: Object.freeze([SongName.Bubbly]),
	}),
	[CollectionName.WorldFamous]: Object.freeze({
		id: CollectionName.WorldFamous,
		name: "World Famous",
		songIds: Object.freeze([SongName.TTFTF]),
	}),
});

/** @type {readonly SongCollection[]} */
export const collectionOptions = Object.freeze([
	Object.freeze({
		id: null,
		name: "ALL",
		songIds: Object.freeze(Object.keys(songDefinitions)),
	}),
	...Object.values(collectionDefinitions),
]);

/**
 * @param {unknown} value Collection ID.
 * @returns {value is CollectionId} Whether the ID exists in the catalog.
 */
export function isCollectionId(value) {
	return (
		typeof value === "string" &&
		Object.values(collectionDefinitions).some(
			(collection) => collection.id === value,
		)
	);
}
