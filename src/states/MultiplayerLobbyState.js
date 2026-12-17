import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
import { isSongUnlocked } from "../config/collections.js";
import { songDefinitions } from "../config/songs.js";
import ChartParser from "../core/chart/ChartParser.js";
import { createOptionalNotes } from "../core/chart/OptionalNotes.js";
import RoomClient from "../core/multiplayer/RoomClient.js";
import { ImageName, StateName } from "../enums.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "../game/ui/ScreenBackground.js";
import {
	drawButton,
	drawHint,
	drawMenuPanel,
	drawText,
} from "../game/ui/UiStyle.js";

/** @param {unknown} value Transition payload. @returns {value is MultiplayerSessionInfo} */
function isMultiplayerSessionInfo(value) {
	return (
		!!value &&
		typeof value === "object" &&
		"client" in value &&
		value.client instanceof RoomClient &&
		"roomCode" in value &&
		typeof value.roomCode === "string" &&
		"host" in value &&
		typeof value.host === "boolean"
	);
}

/** Wait for the second player, prepare the selected song, and synchronize start. */
/** @extends {State<unknown>} */
export default class MultiplayerLobbyState extends State {
	/** @type {import("../core/multiplayer/RoomClient.js").default | null} */
	client = null;
	/** @type {MultiplayerRoom | null} */
	room = null;
	/** @type {string} */
	roomCode = "";
	/** @type {boolean} */
	host = false;
	/** @type {string | null} */
	error = null;
	/** @type {boolean} */
	loading = false;
	/** @type {boolean} */
	prepared = false;
	/** @type {boolean} */
	ready = false;
	/** @type {number} */
	generation = 0;
	/** @type {number} */
	time = 0;
	/** @type {(() => void)[]} */
	unsubscribe = [];
	/** @type {MultiplayerPreparedSong | null} */
	preparedSong = null;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		const multiplayer =
			props && typeof props === "object" && "multiplayer" in props
				? props.multiplayer
				: null;
		if (!isMultiplayerSessionInfo(multiplayer)) {
			this.error =
				"Room information is missing. Return to the multiplayer menu.";
			return;
		}
		const client = multiplayer.client;
		this.client = client;
		this.roomCode = multiplayer.roomCode;
		this.host = multiplayer.host === true;
		this.room = client.room;
		this.error = null;
		this.loading = false;
		this.prepared = false;
		this.ready = false;
		this.generation++;
		this.time = 0;
		this.preparedSong = null;
		this.unsubscribe = [
			client.on("room", (room) => this.receiveRoom(room)),
			client.on("start", (start) => this.startGame(start)),
			client.on("disconnect", () => {
				if (!this.error)
					this.error = "Disconnected from the multiplayer server.";
			}),
			client.on("error", (message) => {
				this.error = message.message ?? "Multiplayer connection error.";
			}),
			client.on("closed", (message) => {
				this.error = message.message ?? "The room is no longer available.";
			}),
		];
		if (this.room?.song) this.prepareSong(this.room.song);
		this.game.canvas.element.setAttribute(
			"aria-label",
			`Online co-op room ${this.roomCode}. Waiting for the other player and song preparation. Press Enter to ready or Escape to leave.`,
		);
	}

	/** @returns {void} Remove room event listeners and invalidate pending loads. */
	exit() {
		this.generation++;
		for (const unsubscribe of this.unsubscribe) unsubscribe();
		this.unsubscribe = [];
		this.client = null;
		super.exit();
	}

	/** @param {MultiplayerRoom} room Latest server room snapshot. @returns {void} */
	receiveRoom(room) {
		const previousSong = this.room?.song;
		this.room = room;
		this.roomCode = room.code;
		if (
			room.song &&
			(previousSong?.songId !== room.song.songId ||
				previousSong?.difficulty !== room.song.difficulty)
		) {
			this.ready = false;
			void this.prepareSong(room.song);
		}
	}

	/** @param {{ songId: string, difficulty: string }} selection Song from the host. @returns {Promise<void>} */
	async prepareSong(selection) {
		if (!isSongUnlocked(selection.songId)) {
			this.error = "The host selected a song that is locked in this game.";
			return;
		}
		const song = songDefinitions[selection.songId];
		if (!song) {
			this.error =
				"The host selected a song that is not available in this build.";
			return;
		}
		const generation = ++this.generation;
		this.loading = true;
		this.prepared = false;
		this.error = null;
		try {
			const [chartResponse, audioResponse] = await Promise.all([
				fetch(song.chartPath),
				fetch(song.audioPath),
			]);
			if (!chartResponse.ok)
				throw new Error(`Chart request failed (${chartResponse.status}).`);
			if (!audioResponse.ok)
				throw new Error(`Audio request failed (${audioResponse.status}).`);
			const [chartText, audioData] = await Promise.all([
				chartResponse.text(),
				audioResponse.arrayBuffer(),
			]);
			const chart = ChartParser.parse(chartText, selection.difficulty);
			const output = this.game.sounds.getOutput();
			if (!output) throw new Error("Audio is unavailable in this browser.");
			const audioBuffer = await output.context.decodeAudioData(audioData);
			if (generation !== this.generation) return;
			this.preparedSong = {
				songId: selection.songId,
				difficulty: selection.difficulty,
				notes: [
					...chart.notes,
					...createOptionalNotes(
						chart.notes,
						chart.tempoMap,
						chart.maxLane + 1,
					),
				],
				bpm: chart.bpm,
				audioBuffer,
				audioStartDelay:
					(chart.notes[0]?.strumTime ?? 0) / 1000 +
					(song.audioStartOffset ?? 0),
			};
			this.prepared = true;
			this.loading = false;
		} catch (error) {
			if (generation !== this.generation) return;
			this.loading = false;
			this.error =
				error instanceof Error ? error.message : "Could not prepare the song.";
		}
	}

	/** @returns {Promise<void>} Toggle readiness after song assets are loaded. */
	async toggleReady() {
		if (this.error && this.room?.song) {
			await this.prepareSong(this.room.song);
			return;
		}
		if (!this.client || !this.prepared || this.loading || this.error) return;
		const next = !this.ready;
		this.ready = next;
		try {
			if (next) {
				const output = this.game.sounds.getOutput();
				if (
					output &&
					typeof AudioContext !== "undefined" &&
					output.context instanceof AudioContext &&
					output.context.state !== "running"
				)
					await output.context.resume();
			}
			await this.client.setReady(next);
		} catch (error) {
			this.ready = !next;
			this.error =
				error instanceof Error ? error.message : "Could not update readiness.";
		}
	}

	/** @param {{ startAt: number, song: { songId: string, difficulty: string } }} start Shared start event. @returns {void} */
	startGame(start) {
		if (!this.client || !this.preparedSong) {
			this.error =
				"The room started before this device finished preparing the song.";
			return;
		}
		this.game.transitions.change(StateName.Play, "forward", {
			songId: this.preparedSong.songId,
			difficulty: this.preparedSong.difficulty,
			multiplayer: {
				client: this.client,
				startAt: start.startAt,
				prepared: this.preparedSong,
			},
		});
	}

	/** @returns {void} Leave the room and return to the multiplayer menu. */
	leaveRoom() {
		void this.client?.leave().catch((error) => {
			console.error("Could not leave multiplayer room:", error);
		});
		this.game.transitions.change(StateName.Multiplayer, "back");
	}

	/** @param {number} dt Elapsed seconds. @returns {void} */
	update(dt) {
		this.time += Math.max(0, dt);
		if (
			this.game.input.isKeyPressed(Input.KEYS.ESCAPE) ||
			this.game.input.isKeyPressed(Input.KEYS.BACKSPACE)
		) {
			this.leaveRoom();
			return;
		}
		const mouse = this.game.input.getMousePosition();
		const clicked = this.game.input.isMouseButtonPressed(Input.MOUSE.LEFT);
		if (
			clicked &&
			mouse.x >= 40 &&
			mouse.x < 296 &&
			mouse.y >= 286 &&
			mouse.y < 318
		) {
			void this.toggleReady();
		} else if (this.game.input.isKeyPressed(Input.KEYS.ENTER)) {
			void this.toggleReady();
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. @returns {void} */
	render(context) {
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.Multiplayer,
			this.time,
		);
		renderSunlight(context, this.game.images, this.time);
		drawMenuPanel(context);
		drawText(
			context,
			this.host ? "HOST ROOM" : "JOINED ROOM",
			40,
			58,
			24,
			"#fff4d6",
		);
		drawText(context, `ROOM: ${this.roomCode}`, 40, 96, 16, "#ffca62");
		const song = this.room?.song;
		const selectedSong = song ? songDefinitions[song.songId] : null;
		drawText(
			context,
			selectedSong
				? `SONG: ${selectedSong.name.toUpperCase()}`
				: "WAITING FOR HOST SONG",
			40,
			132,
			12,
			"#9ce5d8",
		);
		if (song)
			drawText(
				context,
				`DIFFICULTY: ${song.difficulty.replace(/Single$/, "").toUpperCase()}`,
				40,
				154,
				8,
				"#fff4d6",
			);
		const players = this.room?.players ?? [];
		players.forEach((player, index) => {
			const ready = player.ready ? "READY" : "NOT READY";
			const connection = player.connected ? "" : " - DISCONNECTED";
			drawText(
				context,
				`${player.name}: ${ready}${connection}`,
				40,
				194 + index * 24,
				12,
				player.connected ? "#fff4d6" : "#ffb2a8",
			);
		});
		const waiting = players.length < 2;
		const label = this.loading
			? "PREPARING SONG..."
			: this.error
				? "RETRY PREPARATION"
				: this.ready
					? "CANCEL READY"
					: "READY";
		drawButton(context, label, 40, 286, true, this.ready);
		const status = this.error
			? this.error.toUpperCase()
			: waiting
				? "SHARE THE ROOM CODE WITH YOUR FRIEND"
				: this.loading
					? "LOADING CHART AND AUDIO ON THIS DEVICE"
					: "BOTH PLAYERS MUST BE READY TO START";
		if (status)
			drawText(
				context,
				status.slice(0, 40),
				40,
				270,
				8,
				this.error ? "#ffb2a8" : "#9ce5d8",
			);
		drawHint(context, "ENTER READY   ESC / BACKSPACE LEAVE ROOM");
	}
}
