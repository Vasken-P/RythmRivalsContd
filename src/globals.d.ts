// Every typedef used by more than one file goes in here, so the whole game
// shares one definition. A typedef only one file uses can stay in that file.
//
// For example:
//
// /** Where an enemy spawns, read from a level's JSON. */
// type SpawnPoint = {
// 	x: number;
// 	y: number;
// 	type: EnemyType;
// };

declare global {
	interface Navigator {
		readonly keyboard?: {
			lock: (keys: string[]) => Promise<void>;
			unlock: () => void;
		};
	}

	/** One frame's rectangle on a sprite sheet, used by Sprite.loadByConfig(). */
	type SpriteFrameDefinition = {
		x: number;
		y: number;
		width: number;
		height: number;
	};

	/** Raw chart file sections before parsing */
	type ChartSections = {
		[section: string]: string | undefined;
		Song?: string;
		SyncTrack?: string;
		Events?: string;
		EasySingle?: string;
		MediumSingle?: string;
		HardSingle?: string;
		ExpertSingle?: string;
	};

	/** Song metadata from [Song] section */
	type SongMetadata = {
		readonly [key: string]: string | number | undefined;
		readonly resolution: number;
	};

	/** Single entry in [SyncTrack] section */
	type SyncTrackEntry = {
		readonly tick: string;
		readonly type: string;
		readonly value: string;
	};

	/** Single entry in [Events] section */
	type EventEntry = {
		readonly tick: string;
		readonly type: string;
		readonly value: string;
	};

	/** Single note from difficulty section ([EasySingle], etc.) */
	type NoteEntry = {
		readonly tick: number;
		readonly lane: number;
		readonly duration: number;
		readonly octave: boolean;
	};

	/** Tempo change with its position in chart ticks, beats, and milliseconds. */
	type TempoChange = {
		readonly tick: number;
		readonly bpm: number;
		readonly time: number;
		readonly beat: number;
	};

	/** Parsed chart data return value */
	type ParsedChart = {
		readonly notes: Note[];
		readonly maxLane: number;
		readonly metadata: SongMetadata;
		readonly bpm: number;
		readonly tempoMap: readonly TempoChange[];
		readonly resolution: number;
	};

	/** Song selected by the host for an online room. */
	type MultiplayerSongSelection = {
		songId: string;
		difficulty: string;
	};

	/** Live player entry sent by the multiplayer room service. */
	type MultiplayerRoomPlayer = {
		id: string;
		name: string;
		slot: 1 | 2;
		ready: boolean;
		connected: boolean;
		finished: boolean;
		score: number;
		combo: number;
		misses: number;
		health: number;
	};

	/** Current two-player room snapshot. */
	type MultiplayerRoom = {
		code: string;
		hostId: string;
		song: MultiplayerSongSelection | null;
		startAt: number | null;
		players: MultiplayerRoomPlayer[];
	};

	/** Final scores shown on the co-op podium. */
	type MultiplayerResults = {
		players: Omit<MultiplayerRoomPlayer, "ready" | "finished">[];
	};

	/** Assets and parsed chart held ready until the synchronized start. */
	type MultiplayerPreparedSong = {
		songId: string;
		difficulty: string;
		notes: Note[];
		bpm: number;
		audioBuffer: AudioBuffer;
		audioStartDelay: number;
	};

	/** Data carried between the multiplayer menu, song select, and lobby. */
	type MultiplayerSessionInfo = {
		client: import("./core/multiplayer/RoomClient.js").default;
		roomCode: string;
		host: boolean;
	};

	/** Prepared start data passed from the room lobby to gameplay. */
	type MultiplayerPlayInfo = {
		client: import("./core/multiplayer/RoomClient.js").default;
		startAt: number;
		prepared: MultiplayerPreparedSong;
	};

	/** Events emitted by the WebSocket room service. */
	type MultiplayerServerEvents = {
		room: MultiplayerRoom;
		start: { startAt: number; song: MultiplayerSongSelection };
		results: MultiplayerResults;
		attack: { playerId: string; attack: Record<string, unknown> };
		closed: { message: string };
		disconnect: Record<string, never>;
		error: { message: string };
	};

	// Uncomment if you load lib/Matter.js in index.html.
	// // biome-ignore lint/suspicious/noExplicitAny: this copy of Matter ships without types.
	// const Matter: any;
}

export {};
