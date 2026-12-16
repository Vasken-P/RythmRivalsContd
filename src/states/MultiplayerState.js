import Input from "../../lib/Input.js";
import State from "../../lib/State.js";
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

/** Create or join an online co-op room. */
/** @extends {State<unknown>} */
export default class MultiplayerState extends State {
	selected = 0;
	code = "";
	error = "";
	busy = false;
	time = 0;
	/** @type {RoomClient | null} */
	client = null;
	/** @type {((event: KeyboardEvent) => void) | null} */
	onKeyDown = null;

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.selected = 0;
		this.code = "";
		this.error = "";
		this.busy = false;
		this.time = 0;
		this.client = null;
		this.onKeyDown = (event) => {
			if (this.busy || event.repeat) return;
			if (event.key === "ArrowUp" || event.key === "ArrowDown") {
				event.preventDefault();
				this.selected = this.selected === 0 ? 1 : 0;
				return;
			}
			if (event.key.length === 1 && /^[a-z0-9]$/i.test(event.key)) {
				event.preventDefault();
				this.selected = 1;
				if (this.code.length < 6) this.code += event.key.toUpperCase();
				this.error = "";
				return;
			}
			if (event.key === "Backspace" && this.code.length > 0) {
				event.preventDefault();
				this.selected = 1;
				this.code = this.code.slice(0, -1);
				this.error = "";
				return;
			}
			if (event.key === "Enter") {
				event.preventDefault();
				void (this.selected === 0 ? this.createRoom() : this.joinRoom());
			} else if (event.key === "Escape") {
				event.preventDefault();
				this.game.transitions.change(StateName.TitleScreen, "back", {
					menuPage: "play",
				});
			}
		};
		this.game.canvas.element.addEventListener("keydown", this.onKeyDown);
		this.game.canvas.element.setAttribute(
			"aria-label",
			"Online multiplayer. Create a room or enter a six-character room code to join. Use up and down to select, Enter to confirm, Escape to go back.",
		);
	}

	/** @returns {void} Remove the local input listener. */
	exit() {
		if (this.onKeyDown)
			this.game.canvas.element.removeEventListener("keydown", this.onKeyDown);
		this.onKeyDown = null;
		this.client?.socket.close();
		this.client = null;
		super.exit();
	}

	/** @returns {Promise<void>} Create a room and let the host choose a song. */
	async createRoom() {
		if (this.busy) return;
		this.busy = true;
		this.error = "";
		/** @type {RoomClient | null} */
		let client = null;
		try {
			client = new RoomClient();
			this.client = client;
			const code = await client.createRoom();
			this.client = null;
			this.game.transitions.change(StateName.SongSelect, "forward", {
				multiplayer: { client, roomCode: code, host: true },
			});
		} catch (error) {
			this.client?.socket.close();
			this.client = null;
			this.error =
				error instanceof Error ? error.message : "Could not create a room.";
			this.busy = false;
		}
	}

	/** @returns {Promise<void>} Join the room entered by the player. */
	async joinRoom() {
		if (this.busy) return;
		if (this.code.length !== 6) {
			this.error = "ENTER A SIX-CHARACTER ROOM CODE";
			return;
		}
		this.busy = true;
		this.error = "";
		/** @type {RoomClient | null} */
		let client = null;
		try {
			client = new RoomClient();
			this.client = client;
			await client.joinRoom(this.code);
			this.client = null;
			this.game.transitions.change(StateName.MultiplayerLobby, "forward", {
				multiplayer: { client, roomCode: this.code, host: false },
			});
		} catch (error) {
			this.client?.socket.close();
			this.client = null;
			this.error =
				error instanceof Error ? error.message : "Could not join that room.";
			this.busy = false;
		}
	}

	/** @param {number} dt Elapsed seconds. @returns {void} */
	update(dt) {
		this.time += Math.max(0, dt);
		if (this.busy) return;
		const input = this.game.input;
		const mouse = input.getMousePosition();
		const clicked = input.isMouseButtonPressed(Input.MOUSE.LEFT);
		if (
			clicked &&
			mouse.x >= 40 &&
			mouse.x <= 296 &&
			mouse.y >= 120 &&
			mouse.y < 152
		) {
			this.selected = 0;
			void this.createRoom();
		} else if (
			clicked &&
			mouse.x >= 40 &&
			mouse.x <= 296 &&
			mouse.y >= 164 &&
			mouse.y < 196
		) {
			this.selected = 1;
			void this.joinRoom();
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
		drawText(context, "ONLINE", 40, 62, 24, "#fff4d6");
		drawText(context, "CO-OP", 40, 98, 24, "#ff6b57");
		drawButton(
			context,
			this.busy ? "CONNECTING..." : "CREATE ROOM",
			40,
			120,
			this.selected === 0,
		);
		drawButton(context, "JOIN ROOM", 40, 164, this.selected === 1);
		context.fillStyle = "rgba(5, 18, 30, 0.9)";
		context.fillRect(40, 208, 256, 38);
		context.strokeStyle = this.selected === 1 ? "#ffd23f" : "#1d727c";
		context.lineWidth = 2;
		context.strokeRect(40, 208, 256, 38);
		drawText(
			context,
			`ROOM CODE: ${this.code.padEnd(6, "_")}`,
			48,
			233,
			12,
			"#fff4d6",
		);
		if (this.error)
			drawText(
				context,
				this.error.toUpperCase().slice(0, 38),
				40,
				266,
				8,
				"#ffb2a8",
			);
		drawText(context, "HOST CHOOSES THE SONG", 40, 298, 8, "#9ce5d8");
		drawHint(
			context,
			this.error || "UP / DOWN SELECT   TYPE CODE   ENTER CONFIRM   ESC BACK",
		);
	}
}
