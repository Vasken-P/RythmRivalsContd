import { randomBytes, randomUUID } from "node:crypto";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocket, WebSocketServer } from "ws";
import { songDefinitions } from "../src/config/songs.js";

const ROOT = resolve(fileURLToPath(new URL("../", import.meta.url)));
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";
const ROOM_CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_PLAYERS = 2;
const START_DELAY_MS = 5000;
const DIFFICULTIES = new Set([
	"EasySingle",
	"MediumSingle",
	"HardSingle",
	"ExpertSingle",
]);
/** @type {Record<string, string>} */
const MIME_TYPES = {
	".css": "text/css; charset=utf-8",
	".html": "text/html; charset=utf-8",
	".jpg": "image/jpeg",
	".js": "text/javascript; charset=utf-8",
	".jpeg": "image/jpeg",
	".json": "application/json; charset=utf-8",
	".mp3": "audio/mpeg",
	".mp4": "video/mp4",
	".png": "image/png",
	".svg": "image/svg+xml",
	".chart": "text/plain; charset=utf-8",
	".webm": "video/webm",
};

/** Create the game and room server. */
export function createMultiplayerServer() {
	const rooms = new Map();
	const httpServer = createServer((request, response) => {
		const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
		const requestedPath = decodeURIComponent(url.pathname);
		const filePath = resolve(
			ROOT,
			`.${requestedPath === "/" ? "/index.html" : requestedPath}`,
		);
		if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${sep}`)) {
			response.writeHead(403).end("Forbidden");
			return;
		}
		if (!existsSync(filePath) || !statSync(filePath).isFile()) {
			response.writeHead(404).end("Not found");
			return;
		}
		response.writeHead(200, {
			"Content-Type":
				MIME_TYPES[extname(filePath)] ?? "application/octet-stream",
			"X-Content-Type-Options": "nosniff",
		});
		createReadStream(filePath).pipe(response);
	});
	const websocketServer = new WebSocketServer({
		noServer: true,
		maxPayload: 16 * 1024,
	});

	httpServer.on("upgrade", (request, socket, head) => {
		const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
		if (url.pathname !== "/multiplayer") {
			socket.destroy();
			return;
		}
		if (request.headers.origin) {
			try {
				if (
					new URL(request.headers.origin).host.toLowerCase() !==
					request.headers.host?.toLowerCase()
				) {
					socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
					socket.destroy();
					return;
				}
			} catch {
				socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
				socket.destroy();
				return;
			}
		}
		websocketServer.handleUpgrade(request, socket, head, (client) => {
			websocketServer.emit("connection", client, request);
		});
	});

	websocketServer.on("connection", (socket) => {
		/** @type {{ room: Room, player: RoomPlayer } | null} */
		let membership = null;
		socket.on("message", (raw) => {
			let request;
			try {
				request = JSON.parse(raw.toString());
			} catch {
				sendError(socket, null, "Invalid JSON message.");
				return;
			}
			if (
				!request ||
				typeof request !== "object" ||
				typeof request.type !== "string"
			) {
				sendError(socket, request?.requestId, "Invalid message.");
				return;
			}
			try {
				const result = handleRequest(request, socket, membership, rooms);
				if (result.membership !== undefined) membership = result.membership;
				if (request.requestId)
					send(socket, {
						type: "response",
						requestId: request.requestId,
						ok: true,
						data: result.data ?? {},
					});
			} catch (error) {
				sendError(
					socket,
					request.requestId,
					error instanceof Error ? error.message : "Request failed.",
				);
			}
		});
		socket.on("close", () => {
			if (!membership) return;
			membership.room.clients.delete(socket);
			membership.player.connected = false;
			membership.player.ready = false;
			membership.player.finished = true;
			if (
				membership.player.id === membership.room.hostId &&
				membership.room.startAt === null
			) {
				publishEvent(membership.room, "closed", {
					message: "The host left the room.",
				});
				rooms.delete(membership.room.code);
				for (const client of membership.room.clients)
					client.close(4001, "Host left");
				return;
			}
			publishRoom(membership.room);
			publishResultsIfReady(membership.room);
			if (
				![...membership.room.players.values()].some(
					(player) => player.connected,
				)
			)
				rooms.delete(membership.room.code);
		});
	});

	return {
		httpServer,
		websocketServer,
		rooms,
		listen(port = PORT, host = HOST) {
			return new Promise((resolveListen, reject) => {
				httpServer.once("error", reject);
				httpServer.listen(port, host, () => {
					httpServer.removeListener("error", reject);
					resolveListen(httpServer.address());
				});
			});
		},
		/** @returns {Promise<void>} Close both listeners. */
		close() {
			for (const client of websocketServer.clients) client.close();
			return /** @type {Promise<void>} */ (
				new Promise((resolveClose, reject) => {
					websocketServer.close((wsError) => {
						httpServer.close((httpError) => {
							const error = wsError ?? httpError;
							if (error) reject(error);
							else resolveClose(undefined);
						});
					});
				})
			);
		},
	};
}

/**
 * @typedef {object} RoomPlayer
 * @property {string} id
 * @property {string} name
 * @property {1 | 2} slot
 * @property {boolean} ready
 * @property {boolean} connected
 * @property {boolean} finished
 * @property {{ score: number, combo: number, misses: number, health: number }} stats
 */

/**
 * @typedef {object} Room
 * @property {string} code
 * @property {string} hostId
 * @property {Map<string, RoomPlayer>} players
 * @property {Set<WebSocket>} clients
 * @property {{ songId: string, difficulty: string } | null} song
 * @property {number | null} startAt
 * @property {boolean} resultsPublished
 */

/**
 * @param {Record<string, unknown>} request Incoming request.
 * @param {WebSocket} socket Client socket.
 * @param {{ room: Room, player: RoomPlayer } | null} membership Current membership.
 * @param {Map<string, Room>} rooms Active rooms.
 */
function handleRequest(request, socket, membership, rooms) {
	if (request.type === "create") {
		if (membership) throw new Error("You are already in a room.");
		const room = {
			code: createRoomCode(rooms),
			hostId: randomUUID(),
			players: new Map(),
			clients: new Set([socket]),
			song: null,
			startAt: null,
			resultsPublished: false,
		};
		const player = createPlayer(room.hostId, "PLAYER 1", 1);
		room.players.set(player.id, player);
		rooms.set(room.code, room);
		publishRoom(room);
		return {
			data: { code: room.code, playerId: player.id },
			membership: { room, player },
		};
	}
	if (request.type === "join") {
		if (membership) throw new Error("You are already in a room.");
		const code =
			typeof request.code === "string" ? request.code.toUpperCase() : "";
		const room = rooms.get(code);
		if (!room) throw new Error("Room not found. Check the code and try again.");
		if (room.startAt !== null || room.resultsPublished)
			throw new Error("That room has already started.");
		if (room.players.size >= MAX_PLAYERS) throw new Error("That room is full.");
		const player = createPlayer(randomUUID(), "PLAYER 2", 2);
		room.players.set(player.id, player);
		room.clients.add(socket);
		publishRoom(room);
		return {
			data: { code: room.code, playerId: player.id },
			membership: { room, player },
		};
	}
	if (!membership) throw new Error("Join or create a room first.");
	const { room, player } = membership;
	if (request.type === "leave") {
		if (player.id === room.hostId && room.startAt === null) {
			publishEvent(room, "closed", { message: "The host left the room." });
			rooms.delete(room.code);
			for (const client of room.clients) {
				if (client !== socket) client.close(4001, "Host left");
			}
			room.clients.clear();
			room.players.clear();
			return { data: {}, membership: null };
		}
		if (room.startAt !== null) {
			player.connected = false;
			player.finished = true;
			room.clients.delete(socket);
			publishRoom(room);
			publishResultsIfReady(room);
			return { data: {}, membership: null };
		}
		room.players.delete(player.id);
		room.clients.delete(socket);
		publishRoom(room);
		if (room.players.size === 0) rooms.delete(room.code);
		return { data: {}, membership: null };
	}
	if (request.type === "set-song") {
		if (player.id !== room.hostId)
			throw new Error("Only the host can choose the song.");
		if (room.startAt !== null) throw new Error("The room has already started.");
		const songId = request.songId;
		const difficulty = request.difficulty;
		if (
			typeof songId !== "string" ||
			!Object.hasOwn(songDefinitions, songId) ||
			typeof difficulty !== "string" ||
			!DIFFICULTIES.has(difficulty)
		)
			throw new Error("The selected song or difficulty is invalid.");
		room.song = { songId, difficulty };
		room.startAt = null;
		room.resultsPublished = false;
		for (const roomPlayer of room.players.values()) {
			roomPlayer.ready = false;
			roomPlayer.finished = false;
			roomPlayer.stats = emptyStats();
		}
		publishRoom(room);
		return { data: {} };
	}
	if (request.type === "ready") {
		if (!room.song) throw new Error("The host has not selected a song.");
		if (room.startAt !== null) throw new Error("The game is already starting.");
		player.ready = request.ready === true;
		publishRoom(room);
		if (
			room.players.size === MAX_PLAYERS &&
			[...room.players.values()].every((roomPlayer) => roomPlayer.ready)
		) {
			room.startAt = Date.now() + START_DELAY_MS;
			publishRoom(room);
			publishEvent(room, "start", {
				startAt: room.startAt,
				song: room.song,
			});
		}
		return { data: {} };
	}
	if (request.type === "stats") {
		player.stats = parseStats(request.stats);
		publishRoom(room);
		return { data: {} };
	}
	if (request.type === "attack") {
		const attack = request.attack;
		if (
			!attack ||
			typeof attack !== "object" ||
			Array.isArray(attack) ||
			!("kind" in attack) ||
			typeof attack.kind !== "string" ||
			attack.kind.length > 32
		)
			throw new Error("Attack event is invalid.");
		publishEvent(room, "attack", {
			playerId: player.id,
			attack: /** @type {Record<string, unknown>} */ (attack),
		});
		return { data: {} };
	}
	if (request.type === "finish") {
		player.stats = parseStats(request.stats);
		player.finished = true;
		publishRoom(room);
		publishResultsIfReady(room);
		return { data: {} };
	}
	throw new Error("Unknown request.");
}

/** @param {string} id Player ID. @param {string} name Display name. @param {1 | 2} slot Player slot. */
function createPlayer(id, name, slot) {
	return {
		id,
		name,
		slot,
		ready: false,
		connected: true,
		finished: false,
		stats: emptyStats(),
	};
}

/** @returns {{ score: number, combo: number, misses: number, health: number }} */
function emptyStats() {
	return { score: 0, combo: 0, misses: 0, health: 100 };
}

/** @param {unknown} value Stats sent by a client. */
function parseStats(value) {
	if (!value || typeof value !== "object")
		throw new Error("Player stats are invalid.");
	const stats = /** @type {Record<string, unknown>} */ (value);
	const score = boundedInteger(
		stats.score,
		"score",
		0,
		Number.MAX_SAFE_INTEGER,
	);
	const combo = boundedInteger(stats.combo, "combo", 0, 1000000);
	const misses = boundedInteger(stats.misses, "misses", 0, 1000000);
	const health = boundedInteger(stats.health, "health", 0, 100);
	return { score, combo, misses, health };
}

/** @param {unknown} value Input number. @param {string} label Field name. @param {number} min Minimum. @param {number} max Maximum. */
function boundedInteger(value, label, min, max) {
	if (
		typeof value !== "number" ||
		!Number.isSafeInteger(value) ||
		value < min ||
		value > max
	)
		throw new Error(`Player ${label} is invalid.`);
	return value;
}

/** @param {Room} room Room to check. @returns {void} */
function publishResultsIfReady(room) {
	if (
		room.resultsPublished ||
		![...room.players.values()].every(
			(player) => player.finished || !player.connected,
		)
	)
		return;
	room.resultsPublished = true;
	const players = [...room.players.values()]
		.sort((left, right) => left.slot - right.slot)
		.map((player) => ({
			id: player.id,
			name: player.name,
			slot: player.slot,
			connected: player.connected,
			...player.stats,
		}));
	publishEvent(room, "results", { players });
}

/** @param {Room} room Room to broadcast. @returns {void} */
function publishRoom(room) {
	publishEvent(room, "room", {
		code: room.code,
		hostId: room.hostId,
		song: room.song,
		startAt: room.startAt,
		players: [...room.players.values()].map((player) => ({
			id: player.id,
			name: player.name,
			slot: player.slot,
			ready: player.ready,
			connected: player.connected,
			finished: player.finished,
			...player.stats,
		})),
	});
}

/** @param {Room} room Active room. @param {string} event Event name. @param {unknown} data Payload. */
function publishEvent(room, event, data) {
	for (const client of room.clients) {
		if (client.readyState === WebSocket.OPEN)
			send(client, { type: "event", event, data });
	}
}

/** @param {WebSocket} socket Destination. @param {unknown} message Payload. */
function send(socket, message) {
	if (socket.readyState === WebSocket.OPEN)
		socket.send(
			JSON.stringify({
				.../** @type {object} */ (message),
				serverTime: Date.now(),
			}),
		);
}

/** @param {WebSocket} socket Destination. @param {string | null} requestId ID. @param {string} message Error text. */
function sendError(socket, requestId, message) {
	send(socket, {
		type: requestId ? "response" : "error",
		requestId,
		ok: false,
		error: message,
	});
}

/** @param {Map<string, Room>} rooms Active rooms. @returns {string} A unique short code. */
function createRoomCode(rooms) {
	for (let attempt = 0; attempt < 20; attempt++) {
		const bytes = randomBytes(6);
		let code = "";
		for (const byte of bytes)
			code += ROOM_CODE_CHARACTERS[byte % ROOM_CODE_CHARACTERS.length];
		if (!rooms.has(code)) return code;
	}
	throw new Error("Could not allocate a room code. Try again.");
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	const multiplayerServer = createMultiplayerServer();
	multiplayerServer.listen().then((address) => {
		console.log(`Rhythm Rivals available at http://localhost:${address.port}`);
	});
}
