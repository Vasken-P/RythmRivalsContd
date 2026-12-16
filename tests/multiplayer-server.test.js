// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import WebSocket from "ws";
import { createMultiplayerServer } from "../server/multiplayer-server.js";

async function connect(port) {
	const socket = new WebSocket(`ws://127.0.0.1:${port}/multiplayer`);
	await once(socket, "open");
	let sequence = 0;
	const requests = new Map();
	const events = [];
	const waiters = new Map();
	socket.on("message", (raw) => {
		const message = JSON.parse(raw.toString());
		if (message.type === "response") {
			const request = requests.get(message.requestId);
			if (!request) return;
			requests.delete(message.requestId);
			if (message.ok) request.resolve(message.data);
			else request.reject(new Error(message.error));
			return;
		}
		if (message.type !== "event") return;
		events.push(message);
		const listeners = waiters.get(message.event) ?? [];
		const index = listeners.findIndex((listener) =>
			listener.predicate(message.data),
		);
		if (index >= 0) {
			const [listener] = listeners.splice(index, 1);
			listener.resolve(message.data);
		}
	});
	return {
		socket,
		request(type, data = {}) {
			const requestId = String(++sequence);
			return new Promise((resolve, reject) => {
				requests.set(requestId, { resolve, reject });
				socket.send(JSON.stringify({ type, requestId, ...data }));
			});
		},
		waitFor(event, predicate = () => true) {
			const existing = events.find(
				(message) => message.event === event && predicate(message.data),
			);
			if (existing) return Promise.resolve(existing.data);
			if (!waiters.has(event)) waiters.set(event, []);
			return new Promise((resolve) =>
				waiters.get(event).push({ resolve, predicate }),
			);
		},
	};
}

test("room service synchronizes two-player readiness, stats, attacks, and results", async () => {
	const server = createMultiplayerServer();
	const address = await server.listen(0, "127.0.0.1");
	const host = await connect(address.port);
	const guest = await connect(address.port);
	const third = await connect(address.port);
	try {
		const created = await host.request("create");
		await guest.request("join", { code: created.code.toLowerCase() });
		await assert.rejects(
			third.request("join", { code: created.code }),
			/room is full/i,
		);
		await host.request("set-song", {
			songId: "aloe-lite",
			difficulty: "EasySingle",
		});
		await assert.rejects(
			host.request("set-song", {
				songId: "invalid-song",
				difficulty: "EasySingle",
			}),
			/invalid/i,
		);
		await host.request("ready", { ready: true });
		await guest.request("ready", { ready: true });

		const [hostStart, guestStart] = await Promise.all([
			host.waitFor("start"),
			guest.waitFor("start"),
		]);
		assert.equal(hostStart.startAt, guestStart.startAt);
		assert.ok(hostStart.startAt > Date.now());

		const attackPromise = guest.waitFor(
			"attack",
			(attack) => attack.attack.kind === "test-event",
		);
		await host.request("attack", { attack: { kind: "test-event" } });
		assert.equal((await attackPromise).attack.kind, "test-event");

		await host.request("finish", {
			stats: { score: 1200, combo: 8, misses: 1, health: 80 },
		});
		await guest.request("finish", {
			stats: { score: 1500, combo: 12, misses: 0, health: 90 },
		});
		const [hostResults, guestResults] = await Promise.all([
			host.waitFor("results"),
			guest.waitFor("results"),
		]);
		assert.deepEqual(
			hostResults.players.map((player) => player.score),
			[1200, 1500],
		);
		assert.deepEqual(guestResults, hostResults);
	} finally {
		host.socket.close();
		guest.socket.close();
		third.socket.close();
		await Promise.all([
			once(host.socket, "close"),
			once(guest.socket, "close"),
			once(third.socket, "close"),
		]);
		await server.close();
	}
});

test("room service serves the browser game from the same origin", async () => {
	const server = createMultiplayerServer();
	const address = await server.listen(0, "127.0.0.1");
	try {
		const response = await fetch(`http://127.0.0.1:${address.port}/`);
		assert.equal(response.status, 200);
		assert.match(await response.text(), /src="\.\/src\/main\.js"/);
	} finally {
		await server.close();
	}
});
