import { SongName } from "../enums.js";

/**
 * @typedef {object} SongDefinition
 * @property {string} name Display name.
 * @property {string} coverPath Album art image URL.
 * @property {string} chartPath Chart file URL.
 * @property {string} audioPath Audio file URL.
 * @property {string} difficulty Chart difficulty section.
 * @property {number} audioStartOffset Seconds added to the first note time; positive values make the chart lead the audio.
 */

/** @type {Readonly<Record<string, SongDefinition>>} */
export const songDefinitions = Object.freeze({
	[SongName.AloeLite]: Object.freeze({
		name: "Aloe Lite",
		coverPath: "./assets/songs/Aloe Lite/album.jpg",
		chartPath: "./assets/songs/Aloe Lite/notes.chart",
		audioPath: "./assets/songs/Aloe Lite/good-kid-aloe-lite-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -0.65,
	}),
	[SongName.TMYK]: Object.freeze({
		name: "Tell Me You Know",
		coverPath: "./assets/songs/TMYK/album.jpg",
		chartPath: "./assets/songs/TMYK/notes.chart",
		audioPath: "./assets/songs/TMYK/good-kid-tmyk-8-bit.mp3",
		difficulty: "ExpertSingle",
		audioStartOffset: -3.1,
	}),
	[SongName.Cicada]: Object.freeze({
		name: "Cicada",
		coverPath: "./assets/songs/Cicada/album.jpg",
		chartPath: "./assets/songs/Cicada/notes.chart",
		audioPath: "./assets/songs/Cicada/good-kid-cicada-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -1.2,
	}),
	[SongName.Witches]: Object.freeze({
		name: "Witches",
		coverPath: "./assets/songs/Witches/album.jpg",
		chartPath: "./assets/songs/Witches/notes.chart",
		audioPath: "./assets/songs/Witches/good-kid-witches-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -0.6,
	}),
	[SongName.TTFTF]: Object.freeze({
		name: "TTF&F",
		coverPath: "./assets/songs/TTF&F/album.jpg",
		chartPath: "./assets/songs/TTF&F/notes.chart",
		audioPath: "./assets/songs/TTF&F/through-the-fire-and-flames.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -0.25,
	}),
	[SongName.RiskItAll]: Object.freeze({
		name: "Risk It All",
		coverPath: "./assets/songs/Risk It All/album.jpg",
		chartPath: "./assets/songs/Risk It All/notes.chart",
		audioPath: "./assets/songs/Risk It All/risk-it-all-8-bit.mp3",
		difficulty: "HardSingle",
		audioStartOffset: -0.2,
	}),
});
