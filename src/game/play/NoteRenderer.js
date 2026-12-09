import { ImageName } from "../../enums.js";

/** Sprite and hold-tail colors in keyboard lane order. */
export const NOTE_LANES = [
	{
		laneImage: ImageName.LaneMaroon,
		image: ImageName.MusicNoteMaroon,
		optionalImage: ImageName.MusicNoteMaroonDisabled,
		color: "#722b37",
	},
	{
		laneImage: ImageName.LaneBrown,
		image: ImageName.MusicNoteBrown,
		optionalImage: ImageName.MusicNoteBrownDisabled,
		color: "#7c563b",
	},
	{
		laneImage: ImageName.LaneLavender,
		image: ImageName.MusicNoteLavender,
		optionalImage: ImageName.MusicNoteLavenderDisabled,
		color: "#ad96da",
	},
	{
		laneImage: ImageName.LaneForest,
		image: ImageName.MusicNoteForest,
		optionalImage: ImageName.MusicNoteForestDisabled,
		color: "#2b693f",
	},
	{
		laneImage: ImageName.LaneSlate,
		image: ImageName.MusicNoteSlate,
		optionalImage: ImageName.MusicNoteSlateDisabled,
		color: "#7a8ea2",
	},
	{
		laneImage: ImageName.LaneBlue,
		image: ImageName.MusicNoteBlue,
		optionalImage: ImageName.MusicNoteBlueDisabled,
		color: "#3a7cbe",
	},
	{
		laneImage: ImageName.LaneNavy,
		image: ImageName.MusicNoteNavy,
		optionalImage: ImageName.MusicNoteNavyDisabled,
		color: "#233772",
	},
	{
		laneImage: ImageName.LaneCharcoal,
		image: ImageName.MusicNoteCharcoal,
		optionalImage: ImageName.MusicNoteCharcoalDisabled,
		color: "#636669",
	},
];

/**
 * Draw a note head and a flashing border for octave notes.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {HTMLImageElement | undefined} image Note sprite.
 * @param {number} x Horizontal center.
 * @param {number} y Vertical center.
 * @param {string} color Lane color.
 * @param {boolean} octave Whether the note requires Shift.
 * @param {number} time Song time in milliseconds.
 * @returns {void}
 */
export function renderNoteHead(context, image, x, y, color, octave, time) {
	const border =
		octave && Math.floor(time / 160) % 2 === 0
			? "#ffffff"
			: octave
				? "#ff64e8"
				: color;
	context.fillStyle = border;
	if (image?.complete && image.naturalWidth && image.naturalHeight) {
		if (octave) context.fillRect(x - 19, y - 19, 38, 38);
		context.imageSmoothingEnabled = false;
		context.drawImage(image, x - 16, y - 16, 32, 32);
	} else {
		context.beginPath();
		context.roundRect(x - 18, y - 6, 36, 12, 4);
		context.fill();
	}
}

/**
 * Draw a target brighter while its lane key is held.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {HTMLImageElement | undefined} image Lane sprite.
 * @param {number} x Horizontal center.
 * @param {number} y Vertical center.
 * @param {string} color Lane color.
 * @param {boolean} pressed Whether the lane key is held.
 * @returns {void}
 */
export function renderNoteTarget(context, image, x, y, color, pressed) {
	context.save();
	context.globalAlpha = pressed ? 1 : 0.5;
	if (pressed) {
		context.strokeStyle = "#fff4a8";
		context.lineWidth = 2;
		context.strokeRect(x - 19, y - 19, 38, 38);
	}
	renderNoteHead(context, image, x, y, color, false, 0);
	context.restore();
}
