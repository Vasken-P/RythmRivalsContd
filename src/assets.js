import { ImageName } from "./enums.js";

// Central manifest passed to Game while it constructs image, font, and sound services.
// Add an entry here for every asset in assets/, using a name from enums.js.

/**
 * Font assets loaded during game initialization.
 *
 * @type {readonly FontDefinition[]}
 */
export const fontDefinitions = [];

/**
 * Image assets loaded during game initialization.
 *
 * @type {readonly ImageDefinition[]}
 */
export const imageDefinitions = [
	{
		name: ImageName.BeachSky,
		path: "./assets/Candidates/nature%203/1.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.BeachClouds,
		path: "./assets/Candidates/nature%203/2.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.BeachWater,
		path: "./assets/Candidates/nature%203/3.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.BeachPalm,
		path: "./assets/Candidates/nature%203/4.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanSky,
		path: "./assets/Candidates/Ocean_3/1.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanShore,
		path: "./assets/Candidates/Ocean_3/2.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanClouds,
		path: "./assets/Candidates/Ocean_3/3.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanCloudsNear,
		path: "./assets/Candidates/Ocean_3/4.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.CloudSky,
		path: "./assets/Candidates/background%203/1.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.CloudFar,
		path: "./assets/Candidates/background%203/2.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.CloudNear,
		path: "./assets/Candidates/background%203/4.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandSky,
		path: "./assets/Candidates/Ocean_4/1.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandClouds,
		path: "./assets/Candidates/Ocean_4/2.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandFar,
		path: "./assets/Candidates/Ocean_4/3.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandNear,
		path: "./assets/Candidates/Ocean_4/4.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.SunGlow,
		path: "./assets/Candidates/FREE%20Textures%20Of%20Light/Light_alpha/256x256/256x256%20textures%20(1).png",
		width: 256,
		height: 256,
	},
];

/**
 * Sound assets loaded during game initialization.
 *
 * @type {readonly SoundDefinition[]}
 */
export const soundDefinitions = [
	{
    name: "Aloe Lite ",
    path: "./assets/songs/Aloe Lite/good-kid-aloe-lite-8-bit.mp3",
    volume: 0.8,
    loop: true,  // For background music
  },
];

export const songDefinitions = [
  {
    name: "Aloe Lite ",
    path: "./assets/songs/Aloe Lite/",
	difficulty: "easy",
    volume: 1,
	chart: "easy.chart",
    audio: "good-kid-aloe-lite-8-bit.mp3",
  },
];

/** Placeholder gameplay video. */
export const backgroundVideos = ["./assets/Videos/GameBackground.mp4"];
