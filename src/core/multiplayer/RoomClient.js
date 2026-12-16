/** Browser client for the two-player room service. */
export default class RoomClient {
	/** @param {string} [url] WebSocket endpoint. */
	constructor(url = defaultRoomUrl()) {
		this.socket = new WebSocket(url);
		this.nextRequestId = 0;
		/** @type {Map<string, { resolve: (value: Record<string, unknown>) => void, reject: (error: Error) => void, timeout: ReturnType<typeof setTimeout>, sentAt: number }>} */
		this.pending = new Map();
		/** @type {Map<string, Set<(data: unknown) => void>>} */
		this.listeners = new Map();
		/** @type {MultiplayerRoom | null} */
		this.room = null;
		/** @type {MultiplayerResults | null} */
		this.results = null;
		/** @type {string | null} */
		this.playerId = null;
		this.serverOffset = 0;
		this.closed = false;
		this.ready = new Promise((resolve, reject) => {
			this.socket.addEventListener("open", resolve, { once: true });
			this.socket.addEventListener(
				"error",
				() => reject(new Error("Could not connect to the multiplayer server.")),
				{ once: true },
			);
		});
		this.socket.addEventListener("message", (event) => this.receive(event));
		this.socket.addEventListener("close", () => {
			this.closed = true;
			for (const request of this.pending.values()) {
				clearTimeout(request.timeout);
				request.reject(new Error("Disconnected from the multiplayer server."));
			}
			this.pending.clear();
			this.emit("disconnect", {});
		});
	}

	/** @param {MessageEvent} event Incoming WebSocket message. @returns {void} */
	receive(event) {
		let message;
		try {
			message = JSON.parse(String(event.data));
		} catch {
			this.emit("error", { message: "Received an invalid server message." });
			return;
		}
		if (!message || typeof message !== "object") return;
		if (message.type === "response") {
			const request = this.pending.get(message.requestId);
			if (!request) return;
			clearTimeout(request.timeout);
			this.pending.delete(message.requestId);
			if (Number.isFinite(message.serverTime)) {
				const receivedAt = Date.now();
				this.serverOffset =
					message.serverTime - (request.sentAt + receivedAt) / 2;
			}
			if (
				message.ok &&
				message.data &&
				typeof message.data === "object" &&
				!Array.isArray(message.data)
			)
				request.resolve(message.data);
			else
				request.reject(
					new Error(message.error || "Received an invalid server response."),
				);
			return;
		}
		if (message.type === "event") {
			if (message.event === "room") this.room = message.data;
			if (message.event === "results") this.results = message.data;
			this.emit(message.event, message.data);
			return;
		}
		if (message.type === "error")
			this.emit("error", { message: message.error });
	}

	/**
	 * @template {keyof MultiplayerServerEvents} K
	 * @param {K} event Event name.
	 * @param {(data: MultiplayerServerEvents[K]) => void} listener Callback.
	 * @returns {() => void} Unsubscribe callback.
	 */
	on(event, listener) {
		let subscriptions = this.listeners.get(event);
		if (!subscriptions) {
			subscriptions = new Set();
			this.listeners.set(event, subscriptions);
		}
		const wrapped = (/** @type {unknown} */ data) =>
			listener(/** @type {MultiplayerServerEvents[K]} */ (data));
		subscriptions.add(wrapped);
		return () => subscriptions.delete(wrapped);
	}

	/** @param {keyof MultiplayerServerEvents} event Event name. @param {unknown} data Payload. @returns {void} */
	emit(event, data) {
		for (const listener of this.listeners.get(event) ?? []) listener(data);
	}

	/** @param {string} type Request type. @param {Record<string, unknown>} [data] Request payload. @returns {Promise<Record<string, unknown>>} Server response. */
	async request(type, data = {}) {
		await this.ready;
		if (this.closed || this.socket.readyState !== WebSocket.OPEN)
			throw new Error("Disconnected from the multiplayer server.");
		const requestId = String(++this.nextRequestId);
		return new Promise((resolve, reject) => {
			const sentAt = Date.now();
			const timeout = setTimeout(() => {
				this.pending.delete(requestId);
				reject(new Error("The multiplayer server did not respond."));
			}, 5000);
			this.pending.set(requestId, { resolve, reject, timeout, sentAt });
			this.socket.send(JSON.stringify({ type, requestId, ...data }));
		});
	}

	/** @returns {Promise<string>} New room code. */
	async createRoom() {
		const response = await this.request("create");
		if (
			typeof response.playerId !== "string" ||
			typeof response.code !== "string"
		)
			throw new Error("The server returned an invalid room.");
		this.playerId = response.playerId;
		return response.code;
	}

	/** @param {string} code Room code. @returns {Promise<void>} */
	async joinRoom(code) {
		const response = await this.request("join", { code });
		if (typeof response.playerId !== "string")
			throw new Error("The server returned an invalid player.");
		this.playerId = response.playerId;
	}

	/** @param {string} songId Catalog song ID. @param {string} difficulty Chart section. @returns {Promise<void>} */
	async setSong(songId, difficulty) {
		await this.request("set-song", { songId, difficulty });
	}

	/** @param {boolean} ready Ready status. @returns {Promise<void>} */
	async setReady(ready) {
		await this.request("ready", { ready });
	}

	/** @param {{ score: number, combo: number, misses: number, health: number }} stats Snapshot. @returns {Promise<void>} */
	async sendStats(stats) {
		await this.request("stats", { stats });
	}

	/** @param {{ score: number, combo: number, misses: number, health: number }} stats Final snapshot. @returns {Promise<void>} */
	async finish(stats) {
		await this.request("finish", { stats });
	}

	/** @param {Record<string, unknown>} attack Attack event. @returns {Promise<void>} */
	async sendAttack(attack) {
		await this.request("attack", { attack });
	}

	/** @returns {number} Server time based on the latest message. */
	serverNow() {
		return Date.now() + this.serverOffset;
	}

	/** @returns {Promise<void>} Close the room connection. */
	async leave() {
		if (this.closed) return;
		try {
			await this.request("leave");
		} finally {
			this.socket.close();
		}
	}
}

/** @returns {string} Same-origin WebSocket endpoint. */
function defaultRoomUrl() {
	const protocol = location.protocol === "https:" ? "wss:" : "ws:";
	return `${protocol}//${location.host}/multiplayer`;
}
