import Graphic from "../../../lib/Graphic.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";
import {
	drawCenteredText,
	drawCollectionArrowButton,
	drawDifficultyArrow,
	drawHint,
	drawText,
} from "./UiStyle.js";

const TRACK_METADATA_FIELDS = [
	["ARTIST", "Artist"],
	["ALBUM", "Album"],
	["YEAR", "Year"],
	["CHARTER", "Charter"],
	["GENRE", "Genre"],
];

/** Renders song and difficulty selection for the song-select state. */
export default class SongSelectScreen {
	constructor() {
		/** @type {Map<string, Graphic>} */
		this.coverGraphics = new Map();
	}

	/**
	 * @param {string} path Album art URL.
	 * @returns {HTMLImageElement | null} Cached cover image.
	 */
	getCoverImage(path) {
		if (typeof Image === "undefined") return null;
		let graphic = this.coverGraphics.get(path);
		if (!graphic) {
			graphic = new Graphic(path, 512, 512);
			this.coverGraphics.set(path, graphic);
		}
		return graphic.image;
	}

	/**
	 * @param {CanvasRenderingContext2D} context Canvas context.
	 * @param {{
	 *   song: import("../../config/songs.js").SongDefinition,
	 *   previousSong: string,
	 *   nextSong: string,
	 *   collection?: string,
	 *   carousel?: { name: string, baseline: number, opacity: number, selected: boolean }[],
	 *   metadata: SongMetadata | null,
	 *   difficulty: string,
	 *   difficultyNumber: number,
	 *   difficultyCount: number,
	 *   loading: boolean,
	 *   error: string | null,
	 *   multiplayer?: boolean
	 * }} selection Current selection and loading status.
	 * @returns {void}
	 */
	render(context, selection) {
		const { song } = selection;
		const image = this.getCoverImage(song.coverPath);
		const artTop = Math.floor(CANVAS_HEIGHT / 2);

		if (image?.complete && image.naturalWidth && image.naturalHeight) {
			const scale = Math.min(
				CANVAS_WIDTH / image.naturalWidth,
				artTop / image.naturalHeight,
			);
			const width = image.naturalWidth * scale;
			const height = image.naturalHeight * scale;
			context.drawImage(
				image,
				Math.floor((CANVAS_WIDTH - width) / 2),
				Math.floor((artTop - height) / 2),
				width,
				height,
			);
		}
		context.fillStyle = "#ffca62";
		context.fillRect(0, artTop - 2, CANVAS_WIDTH, 2);

		context.fillStyle = "rgba(12, 72, 81, 0.9)";
		context.fillRect(0, artTop, CANVAS_WIDTH, CANVAS_HEIGHT - artTop);
		drawText(context, "TRACK INFO", 16, 207, 12, "#9ce5d8");
		const metadataLines = TRACK_METADATA_FIELDS.flatMap(([label, key]) => {
			const rawValue = selection.metadata?.[key];
			if (typeof rawValue !== "string" || !rawValue.trim()) return [];
			const value = rawValue.trim().replace(/^,\s*/, "").toUpperCase();
			const shortened = value.length > 14 ? `${value.slice(0, 11)}...` : value;
			return [`${label}: ${shortened}`];
		});
		metadataLines.forEach((line, index) => {
			drawText(context, line, 16, 229 + index * 20, 12, "#c2d0d0");
		});

		const songCenterX = CANVAS_WIDTH / 2;
		const collection = (selection.collection ?? "ALL").toUpperCase();
		const collectionWidth = collection.length * 12;
		const collectionX = Math.floor(songCenterX - collectionWidth / 2);
		drawCollectionArrowButton(context, collectionX - 32, 190, -1);
		drawText(context, collection, collectionX, 211, 16, "#e1c4ff");
		drawCollectionArrowButton(
			context,
			collectionX + collectionWidth + 8,
			190,
			1,
		);
		const carousel = selection.carousel ?? [
			{
				name: selection.previousSong,
				baseline: 250,
				opacity: 1,
				selected: false,
			},
			{
				name: song.name,
				baseline: 280,
				opacity: 1,
				selected: true,
			},
			{
				name: selection.nextSong,
				baseline: 310,
				opacity: 1,
				selected: false,
			},
		];
		for (const item of carousel) {
			if (item.opacity <= 0) continue;
			context.save();
			context.globalAlpha = item.opacity;
			drawCenteredText(
				context,
				item.name.toUpperCase(),
				songCenterX,
				item.baseline,
				item.selected ? 16 : 12,
				item.selected ? "#fff4d6" : "#a3b8b9",
			);
			context.restore();
		}

		const difficultyCenterX = 550;
		drawCenteredText(
			context,
			"DIFFICULTY",
			difficultyCenterX,
			240,
			12,
			"#9ce5d8",
		);
		const difficulty = songDifficultyLabel(selection.difficulty);
		const difficultyWidth = difficulty.length * 12;
		const difficultyX = Math.floor(difficultyCenterX - difficultyWidth / 2);
		drawDifficultyArrow(context, difficultyX - 18, 260, -1);
		drawText(context, difficulty, difficultyX, 276, 16, "#ffca62");
		drawDifficultyArrow(context, difficultyX + difficultyWidth + 10, 260, 1);
		drawCenteredText(
			context,
			selection.loading
				? "READING CHART..."
				: selection.error
					? "CHART ERROR"
					: `${selection.difficultyNumber}/${selection.difficultyCount} AVAILABLE`,
			difficultyCenterX,
			300,
			12,
			selection.error ? "#ffb2a8" : "#c2d0d0",
		);
		drawHint(
			context,
			selection.multiplayer
				? "UP/DOWN SONG  LEFT/RIGHT DIFF  ENTER SET ROOM SONG  ESC BACK"
				: "UP/DOWN SONG  LEFT/RIGHT A/D DIFF  ENTER PLAY  ESC BACK",
			10,
		);
	}
}

/**
 * @param {string} difficulty Chart section name.
 * @returns {string} User-facing difficulty name.
 */
function songDifficultyLabel(difficulty) {
	return difficulty.replace(/Single$/, "").toUpperCase();
}
