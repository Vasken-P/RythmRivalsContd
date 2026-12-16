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
		name: ImageName.GoodKidIdle,
		path: "./assets/Images/Boss%20Animation/Good%20kid/GoodKid_idle_sheet.png",
		width: 384,
		height: 96,
	},
	{
		name: ImageName.GoodKidStage,
		path: "./assets/Images/Boss%20Animation/Good%20kid/GoodKid_stage.png",
		width: 112,
		height: 24,
	},
	{
		name: ImageName.GoodKidThrow,
		path: "./assets/Images/Boss%20Animation/Good%20kid/GoodKid_throw_withnote_sheet.png",
		width: 864,
		height: 96,
	},
	{
		name: ImageName.BossNote,
		path: "./assets/Images/Boss%20Animation/Good%20kid/SpecialNote_sheet.png",
		width: 256,
		height: 32,
	},
	{
		name: ImageName.BossNoteThrown,
		path: "./assets/Images/Boss%20Animation/Good%20kid/SpecialNote_thrown_sheet.png",
		width: 84,
		height: 14,
	},
	{
		name: ImageName.PercussionNote,
		path: "./assets/Images/Boss%20Animation/Good%20kid/PercussionNote_sheet.png",
		width: 128,
		height: 32,
	},
	{
		name: ImageName.PercussionFlip,
		path: "./assets/Images/Boss%20Animation/Good%20kid/PercussionFlip_sheet.png",
		width: 384,
		height: 32,
	},
	...[
		{ name: ImageName.LaneMaroon, color: "Maroon" },
		{ name: ImageName.LaneBrown, color: "Brown" },
		{ name: ImageName.LaneLavender, color: "Lavender" },
		{ name: ImageName.LaneForest, color: "Forest" },
		{ name: ImageName.LaneSlate, color: "Slate" },
		{ name: ImageName.LaneBlue, color: "Blue" },
		{ name: ImageName.LaneNavy, color: "Navy" },
		{ name: ImageName.LaneCharcoal, color: "Charcoal" },
	].map(({ name, color }) => ({
		name,
		path: `./assets/Images/Lane%20Sprites/MusicNoteLane_${color}.png`,
		width: 52,
		height: 272,
	})),
	...[
		{ name: ImageName.MusicNoteBlue, color: "blue" },
		{ name: ImageName.MusicNoteBrown, color: "brown" },
		{ name: ImageName.MusicNoteCharcoal, color: "charcoal" },
		{ name: ImageName.MusicNoteForest, color: "forest" },
		{ name: ImageName.MusicNoteLavender, color: "lavender" },
		{ name: ImageName.MusicNoteMaroon, color: "maroon" },
		{ name: ImageName.MusicNoteNavy, color: "navy" },
		{ name: ImageName.MusicNoteSlate, color: "slate" },
	].map(({ name, color }) => ({
		name,
		path: `./assets/Images/Music%20notes/Music_Note_${color}.png`,
		width: 32,
		height: 32,
	})),
	...[
		{ name: ImageName.MusicNoteBlueDisabled, color: "blue" },
		{ name: ImageName.MusicNoteBrownDisabled, color: "brown" },
		{ name: ImageName.MusicNoteCharcoalDisabled, color: "charcoal" },
		{ name: ImageName.MusicNoteForestDisabled, color: "forest" },
		{ name: ImageName.MusicNoteLavenderDisabled, color: "lavender" },
		{ name: ImageName.MusicNoteMaroonDisabled, color: "maroon" },
		{ name: ImageName.MusicNoteNavyDisabled, color: "navy" },
		{ name: ImageName.MusicNoteSlateDisabled, color: "slate" },
	].map(({ name, color }) => ({
		name,
		path: `./assets/Images/Grayed%20out%20notes/Music_Note_${color}_disabled.png`,
		width: 32,
		height: 32,
	})),
	{
		name: ImageName.BeachSky,
		path: "./assets/Images/Backgrounds/beach/sky.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.BeachClouds,
		path: "./assets/Images/Backgrounds/beach/clouds.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.BeachWater,
		path: "./assets/Images/Backgrounds/beach/water.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.BeachPalm,
		path: "./assets/Images/Backgrounds/beach/palm.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanSky,
		path: "./assets/Images/Backgrounds/ocean/sky.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanShore,
		path: "./assets/Images/Backgrounds/ocean/shore.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanClouds,
		path: "./assets/Images/Backgrounds/ocean/clouds.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.OceanCloudsNear,
		path: "./assets/Images/Backgrounds/ocean/clouds-near.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.CloudSky,
		path: "./assets/Images/Backgrounds/clouds/sky.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.CloudFar,
		path: "./assets/Images/Backgrounds/clouds/far.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.CloudNear,
		path: "./assets/Images/Backgrounds/clouds/near.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandSky,
		path: "./assets/Images/Backgrounds/island/sky.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandClouds,
		path: "./assets/Images/Backgrounds/island/clouds.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandFar,
		path: "./assets/Images/Backgrounds/island/far.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.IslandNear,
		path: "./assets/Images/Backgrounds/island/near.png",
		width: 576,
		height: 324,
	},
	{
		name: ImageName.SunGlow,
		path: "./assets/Images/Lighting/sun-glow.png",
		width: 256,
		height: 256,
	},
];

/**
 * Sound assets loaded during game initialization.
 *
 * @type {readonly SoundDefinition[]}
 */
export const soundDefinitions = [];

/** Placeholder gameplay video. */
export const backgroundVideos = ["./assets/Videos/GameBackground.mp4"];
