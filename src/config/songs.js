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
	// [SongName.BadApple]: Object.freeze({
	// name: "Bad Apple!! (ft. nomico)",
	// coverPath: "./assets/songs/Bad Apple/album.jpg",
	// chartPath: "./assets/songs/Bad Apple/notes.chart",
	// audioPath: "./assets/songs/Bad Apple/bad-apple-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -14.09,
	// }),
	// [SongName.BasketCase]: Object.freeze({
	// name: "Basket Case",
	// coverPath: "./assets/songs/Basket Case/album.jpg",
	// chartPath: "./assets/songs/Basket Case/notes.chart",
	// audioPath: "./assets/songs/Basket Case/basket-case-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.5,
	// }),
	[SongName.Bubbly]: Object.freeze({
		name: "Bubbly",
		coverPath: "./assets/songs/Bubbly/album.jpg",
		chartPath: "./assets/songs/Bubbly/notes.chart",
		audioPath: "./assets/songs/Bubbly/good-kid-bubbly-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -3.35,
	}),
	// [SongName.BurnItDown]: Object.freeze({
	// name: "Burn It Down",
	// coverPath: "./assets/songs/Burn It Down/album.jpg",
	// chartPath: "./assets/songs/Burn It Down/notes.chart",
	// audioPath: "./assets/songs/Burn It Down/burn-it-down-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.65,
	// }),
	[SongName.Cicada]: Object.freeze({
		name: "Cicada",
		coverPath: "./assets/songs/Cicada/album.jpg",
		chartPath: "./assets/songs/Cicada/notes.chart",
		audioPath: "./assets/songs/Cicada/good-kid-cicada-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -1.18,
	}),
	// [SongName.Discipline]: Object.freeze({
	// name: "Discipline",
	// coverPath: "./assets/songs/Discipline/album.jpg",
	// chartPath: "./assets/songs/Discipline/notes.chart",
	// audioPath: "./assets/songs/Discipline/discipline-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -1.2,
	// }),
	[SongName.Drifting]: Object.freeze({
		name: "Drifting",
		coverPath: "./assets/songs/Drifting/album.jpg",
		chartPath: "./assets/songs/Drifting/notes.chart",
		audioPath: "./assets/songs/Drifting/good-kid-drifting-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -1.5,
	}),
	// [SongName.EnterSandman]: Object.freeze({
	// name: "Enter Sandman",
	// coverPath: "./assets/songs/Enter Sandman/album.jpg",
	// chartPath: "./assets/songs/Enter Sandman/notes.chart",
	// audioPath: "./assets/songs/Enter Sandman/enter-sandman-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.29,
	// }),
	// [SongName.LastChristmas]: Object.freeze({
	// name: "Last Christmas",
	// coverPath: "./assets/songs/Last Christmas/album.png",
	// chartPath: "./assets/songs/Last Christmas/notes.chart",
	// audioPath: "./assets/songs/Last Christmas/last-christmas-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.51,
	// }),
	// [SongName.MarryYou]: Object.freeze({
	// name: "Marry You",
	// coverPath: "./assets/songs/Marry You/album.jpg",
	// chartPath: "./assets/songs/Marry You/notes.chart",
	// audioPath: "./assets/songs/Marry You/marry-you-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.17,
	// }),
	// [SongName.SmokeOnTheWater]: Object.freeze({
	// name: "Smoke on the Water",
	// coverPath: "./assets/songs/Smoke on the Water/album.jpg",
	// chartPath: "./assets/songs/Smoke on the Water/notes.chart",
	// audioPath: "./assets/songs/Smoke on the Water/smoke-on-the-water-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -2.32,
	// }),
	// [SongName.SweetChildOMine]: Object.freeze({
	// name: "Sweet Child o' Mine",
	// coverPath: "./assets/songs/Sweet Child o' Mine/album.jpg",
	// chartPath: "./assets/songs/Sweet Child o' Mine/notes.chart",
	// audioPath:
	// "./assets/songs/Sweet Child o' Mine/sweet-child-o-mine-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.66,
	// }),
	[SongName.TMYK]: Object.freeze({
		name: "Tell Me You Know",
		coverPath: "./assets/songs/TMYK/album.jpg",
		chartPath: "./assets/songs/TMYK/notes.chart",
		audioPath: "./assets/songs/TMYK/good-kid-tmyk-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -3.1,
	}),
	// [SongName.TheChain]: Object.freeze({
	// name: "The Chain",
	// coverPath: "./assets/songs/The Chain/album.jpg",
	// chartPath: "./assets/songs/The Chain/notes.chart",
	// audioPath: "./assets/songs/The Chain/the-chain-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -3.36,
	// }),
	// [SongName.Thunderstruck]: Object.freeze({
	// name: "Thunderstruck",
	// coverPath: "./assets/songs/Thunderstruck/album.jpg",
	// chartPath: "./assets/songs/Thunderstruck/notes.chart",
	// audioPath: "./assets/songs/Thunderstruck/thunderstruck-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.53,
	// }),
	// [SongName.TTFTF]: Object.freeze({
	// name: "TTF&F",
	// coverPath: "./assets/songs/TTF&F/album.jpg",
	// chartPath: "./assets/songs/TTF&F/notes.chart",
	// audioPath: "./assets/songs/TTF&F/through-the-fire-and-flames.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.25,
	// }),
	// [SongName.VivaLaVida]: Object.freeze({
	// name: "Viva la Vida",
	// coverPath: "./assets/songs/Viva la Vida/album.jpg",
	// chartPath: "./assets/songs/Viva la Vida/notes.chart",
	// audioPath: "./assets/songs/Viva la Vida/viva-la-vida-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.54,
	// }),
	// [SongName.WarPigs]: Object.freeze({
	// name: "War Pigs",
	// coverPath: "./assets/songs/War Pigs/album.jpg",
	// chartPath: "./assets/songs/War Pigs/notes.chart",
	// audioPath: "./assets/songs/War Pigs/war-pigs-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -0.18,
	// }),
	// [SongName.WhenIComeAround]: Object.freeze({
	// name: "When I Come Around",
	// coverPath: "./assets/songs/When I Come Around/album.jpg",
	// chartPath: "./assets/songs/When I Come Around/notes.chart",
	// audioPath: "./assets/songs/When I Come Around/when-i-come-around-8-bit.mp3",
	// difficulty: "EasySingle",
	// audioStartOffset: -2.61,
	// }),
	[SongName.Witches]: Object.freeze({
		name: "Witches",
		coverPath: "./assets/songs/Witches/album.jpg",
		chartPath: "./assets/songs/Witches/notes.chart",
		audioPath: "./assets/songs/Witches/good-kid-witches-8-bit.mp3",
		difficulty: "EasySingle",
		audioStartOffset: -0.6,
	}),
});
