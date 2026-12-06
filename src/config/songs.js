import { SongName } from "../enums.js";

/**
 * @typedef {object} SongDefinition
 * @property {string} name Display name.
 * @property {string} chartPath Chart file URL.
 * @property {string} audioPath Audio file URL.
 * @property {string} difficulty Chart difficulty section.
 * @property {number} audioStartOffset Seconds subtracted from the first note time.
 */

/** @type {Readonly<Record<string, SongDefinition>>} */
export const songDefinitions = Object.freeze({
	[SongName.AloeLite]: Object.freeze({
		name: "Aloe Lite",
		chartPath: "./assets/songs/Aloe Lite/notes.chart",
		audioPath: "./assets/songs/Aloe Lite/good-kid-aloe-lite-8-bit.mp3",
		//audioPath: "./assets/songs/Aloe Lite/song.opus",
		difficulty: "EasySingle",
		audioStartOffset: 0.7,
	}),
});
