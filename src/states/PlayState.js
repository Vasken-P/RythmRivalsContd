import { Easing } from "@lib/Easing.js";
import Input from "@lib/Input.js";
import State from "@lib/State.js";
import Timer from "@lib/Timer.js";
import {
	addBossRushResults,
	isBossRushFinalSong,
	isBossRushRun,
} from "@src/config/bossRushes.js";
import { isCollectionId, isSongUnlocked } from "@src/config/collections.js";
import { songDefinitions } from "@src/config/songs.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, DEBUG_TOGGLE_KEY } from "@src/config.js";
import { playHitSound } from "@src/core/audio/HitSound.js";
import ChartParser from "@src/core/chart/ChartParser.js";
import { createOptionalNotes } from "@src/core/chart/OptionalNotes.js";
import { DEFAULT_LANES, laneLabel } from "@src/core/input/LaneInput.js";
import { ImageName, StateName } from "@src/enums.js";
import { THROW_DURATION } from "@src/game/play/BossBattle.js";
import {
	percussionPosition,
	renderBossCombo,
	renderBossIdle,
	renderBossImpact,
	renderBossNote,
	renderBossStage,
	renderBossThrow,
	renderPercussionFlip,
	renderPercussionNote,
} from "@src/game/play/BossSprite.js";
import {
	NOTE_LANES,
	renderNoteHead,
	renderNoteTarget,
} from "@src/game/play/NoteRenderer.js";
import PlaySession from "@src/game/play/PlaySession.js";
import PauseOverlay from "@src/game/ui/PauseOverlay.js";
import {
	renderScreenBackground,
	renderSunlight,
} from "@src/game/ui/ScreenBackground.js";
import {
	drawHealthBar,
	drawHint,
	drawSongProgressBar,
	drawText,
} from "@src/game/ui/UiStyle.js";

const MAX_HEALTH = 100;
const DEFAULT_COUNTDOWN_SECONDS = 3;
const HEALTH_TWEEN_DURATION_SECONDS = 0.2;
const MULTIPLAYER_STATS_INTERVAL_SECONDS = 0.5;
const HEALTH_BAR_HEIGHT_RATIO = 0.75;
const LANE_WIDTH = 52;
const TARGET_Y = 288;
const NOTE_TRAVEL_TIME = 1500;
const LANE_TOP = 63;
const LANE_BOTTOM_PADDING = 31;
const LANE_LABEL_INSET = 4;
const LANE_BACKDROP_PADDING = 10;
const HUD_HEIGHT = LANE_TOP;
const PROGRESS_BAR_HEIGHT = 5;
const HUD_GLYPH_WIDTH = 6;
const HUD_STATS_GAP = 16;
const LANE_SPRITE_OPACITY = 0.8;
const TARGET_LINE_HEIGHT = 4;
const NOTE_STEM_WIDTH = 6;
const NOTE_SPAWN_Y = 45;
const NOTE_RENDER_MARGIN = 25;
const HIT_EFFECT_DURATION = 260;
const HIT_EFFECT_SPREAD_START = 22;
const HIT_EFFECT_SPREAD_INTERVAL = 30;
const HIT_EFFECT_MARKER_SIZE = 4;
const GAMEPLAY_STROKE_WIDTH = 2;
const BOSS_NOTE_SPRITE_SIZE = 56;
const BOSS_NOTE_OUTLINE_SIZE = 38;
const BOSS_NOTE_BLINK_INTERVAL = 120;
const BOSS_ATTACK_INDICATOR_SIZE = 36;
const BOSS_ATTACK_SIDE_OFFSET = 24;
const BOSS_CHAIN_FEEDBACK_DURATION = 700;
const BOSS_THROW_START_Y = 245;

/**
 * @typedef {object} SongSelection
 * @property {string} songId ID from the song catalog.
 * @property {string} [difficulty] Selected chart difficulty section.
 * @property {import("@src/config/bossRushes.js").BossRushRun} [bossRush] Active boss-rush run.
 * @property {import("@src/config/collections.js").CollectionId | null} [collectionId] Selected song collection.
 */

/**
 * @param {unknown} props Transition data.
 * @returns {props is SongSelection} Whether the transition contains a full song selection.
 */
function isSongSelection(props) {
	return (
		typeof props === "object" &&
		props !== null &&
		"songId" in props &&
		typeof props.songId === "string" &&
		props.songId.length > 0 &&
		(!("difficulty" in props) || typeof props.difficulty === "string")
	);
}

/**
 * @param {unknown} props Transition data.
 * @returns {boolean} Whether a partial song selection was supplied.
 */
function hasSongSelection(props) {
	return (
		typeof props === "object" &&
		props !== null &&
		("songId" in props ||
			"chartPath" in props ||
			"audioPath" in props ||
			"difficulty" in props)
	);
}

/**
 * @param {unknown} props Transition data.
 * @returns {props is { multiplayer: MultiplayerPlayInfo }} Whether multiplayer data is prepared.
 */
function hasPreparedMultiplayerSong(props) {
	if (!props || typeof props !== "object" || !("multiplayer" in props))
		return false;
	const multiplayer = props.multiplayer;
	if (
		!multiplayer ||
		typeof multiplayer !== "object" ||
		!("prepared" in multiplayer)
	)
		return false;
	const prepared = multiplayer.prepared;
	return (
		!!prepared &&
		typeof prepared === "object" &&
		"notes" in prepared &&
		Array.isArray(prepared.notes) &&
		"songId" in prepared &&
		typeof prepared.songId === "string" &&
		"difficulty" in prepared &&
		typeof prepared.difficulty === "string" &&
		"bpm" in prepared &&
		typeof prepared.bpm === "number" &&
		"audioBuffer" in prepared &&
		prepared.audioBuffer !== null &&
		typeof prepared.audioBuffer === "object" &&
		"audioStartDelay" in prepared &&
		typeof prepared.audioStartDelay === "number" &&
		"startAt" in multiplayer &&
		typeof multiplayer.startAt === "number" &&
		"client" in multiplayer
	);
}

/**
 * Runs a chart-driven rhythm session or the built-in timing demo.
 *
 * @extends {State<unknown>}
 */
export default class PlayState extends State {
	/** @type {PauseOverlay} */
	pauseOverlay = new PauseOverlay();

	/** @type {PlaySession | null} */
	session = null;

	/** @type {number} */
	health = MAX_HEALTH;

	/** @type {number} */
	displayHealth = MAX_HEALTH;

	/** @type {(() => void) | null} */
	healthSubscription = null;

	/** @type {string | null} */
	error = null;

	/** @type {boolean} */
	loading = false;

	/** @type {GainNode | null} */
	output = null;

	/** @type {number} */
	loadGeneration = 0;

	/** @type {string | null} */
	difficulty = null;

	/** @type {string | null} */
	chartDifficulty = null;

	/** @type {number} */
	laneCount = DEFAULT_LANES.length;

	/** @type {string | null} */
	songId = null;

	/** @type {import("@src/config/collections.js").CollectionId | null} */
	collectionId = null;

	/** @type {import("@src/config/bossRushes.js").BossRushRun | null} */
	bossRush = null;

	/** @type {boolean} */
	bossEnabled = false;

	/** @type {Set<string>} */
	spriteErrorsReported = new Set();

	/** @type {number} */
	bossIdleTime = 0;

	/** @type {import("@src/core/multiplayer/RoomClient.js").default | null} */
	multiplayerClient = null;

	/** @type {(() => void) | null} */
	multiplayerUnsubscribe = null;

	/** @type {MultiplayerRoomPlayer | null} */
	remotePlayer = null;

	multiplayerStatsElapsed = 0;
	multiplayerFinishing = false;

	/** @type {Timer} */
	playTimer = new Timer();

	/** @param {unknown} props Transition data. @returns {void} */
	enter(props) {
		super.enter(props);
		this.healthSubscription?.();
		this.healthSubscription = null;
		this.playTimer.cancelAll();
		this.health = MAX_HEALTH;
		this.displayHealth = MAX_HEALTH;
		this.loadGeneration++;
		this.session = null;
		this.loading = false;
		this.error = null;
		this.difficulty = null;
		this.chartDifficulty = null;
		this.songId = isSongSelection(props) ? props.songId : null;
		this.collectionId =
			typeof props === "object" &&
			props !== null &&
			"collectionId" in props &&
			isCollectionId(props.collectionId)
				? props.collectionId
				: null;
		this.bossRush = null;
		this.bossEnabled = false;
		this.pauseOverlay.reset();
		this.laneCount = DEFAULT_LANES.length;
		this.bossIdleTime = 0;
		this.spriteErrorsReported.clear();
		this.multiplayerClient = null;
		this.multiplayerUnsubscribe?.();
		this.multiplayerUnsubscribe = null;
		this.remotePlayer = null;
		this.multiplayerStatsElapsed = 0;
		this.multiplayerFinishing = false;
		const rushValue =
			typeof props === "object" && props !== null && "bossRush" in props
				? props.bossRush
				: undefined;
		if (rushValue !== undefined) {
			if (
				!isBossRushRun(rushValue) ||
				!isSongSelection(props) ||
				props.songId !== rushValue.songIds[rushValue.index] ||
				props.difficulty !== rushValue.difficulty
			) {
				this.error =
					"Boss rush selection is invalid. Return to title and try again.";
				return;
			}
			this.bossRush = rushValue;
			this.bossEnabled = isBossRushFinalSong(rushValue);
		}
		this.output = this.game.sounds.getOutput();

		if (!this.output) {
			this.error = "Audio unavailable. Return to title and try again.";
			return;
		}

		if (hasPreparedMultiplayerSong(props)) {
			const multiplayer = props.multiplayer;
			const prepared = multiplayer.prepared;
			if (!isSongUnlocked(prepared.songId)) {
				this.error =
					"This song is locked. Find the Darklux easter egg to play it.";
				return;
			}
			const client = multiplayer.client;
			this.multiplayerClient = client;
			this.songId = prepared.songId;
			this.difficulty = prepared.difficulty.replace(/Single$/, "");
			this.chartDifficulty = prepared.difficulty;
			this.laneCount = Math.max(
				1,
				...prepared.notes.map((note) => note.lane + 1),
			);
			this.multiplayerUnsubscribe = client.on("room", (room) => {
				this.remotePlayer =
					room.players.find((player) => player.id !== client.playerId) ?? null;
			});
			const countdown = Math.max(
				0,
				(multiplayer.startAt - client.serverNow()) / 1000,
			);
			this.startSession(this.output, {
				notes: prepared.notes,
				bpm: prepared.bpm,
				audioBuffer: prepared.audioBuffer,
				audioStartDelay: prepared.audioStartDelay,
				timer: this.game.timer,
				countdown,
				allowPause: false,
			});
			return;
		}

		if (isSongSelection(props)) {
			if (!isSongUnlocked(props.songId)) {
				this.error =
					"This song is locked. Find the Darklux easter egg to play it.";
				return;
			}
			const song = songDefinitions[props.songId];
			if (!song) {
				this.error = `Song "${props.songId}" is not configured. Return to title and try again.`;
				return;
			}
			this.loading = true;
			void this.loadSong(
				this.output,
				song,
				this.loadGeneration,
				props.difficulty ?? song.difficulty,
			);
			return;
		}

		if (hasSongSelection(props)) {
			this.error = "Song selection is invalid. Return to title and try again.";
			return;
		}

		this.startSession(this.output, {});
	}

	/** @returns {void} */
	exit() {
		this.loadGeneration++;
		this.healthSubscription?.();
		this.healthSubscription = null;
		this.multiplayerUnsubscribe?.();
		this.multiplayerUnsubscribe = null;
		this.playTimer.cancelAll();
		this.session?.dispose();
		this.session = null;
		this.output = null;
		this.loading = false;
		this.difficulty = null;
		this.chartDifficulty = null;
		this.songId = null;
		this.collectionId = null;
		this.bossRush = null;
		this.bossEnabled = false;
		this.laneCount = DEFAULT_LANES.length;
		this.multiplayerClient = null;
		this.remotePlayer = null;
		this.game.animationsPaused = false;
		super.exit();
	}

	/**
	 * Loads the selected chart and audio, then starts gameplay once both are ready.
	 * @param {GainNode} output Shared audio output.
	 * @param {import("@src/config/songs.js").SongDefinition} song Selected song configuration.
	 * @param {number} generation Current state-entry generation.
	 * @param {string} difficulty Selected chart difficulty section.
	 * @returns {Promise<void>}
	 */
	async loadSong(output, song, generation, difficulty) {
		try {
			const [chartResponse, audioResponse] = await Promise.all([
				fetch(song.chartPath),
				fetch(song.audioPath),
			]);
			if (!chartResponse.ok) {
				throw new Error(
					`Chart request failed (${chartResponse.status} ${chartResponse.statusText}).`,
				);
			}
			if (!audioResponse.ok) {
				throw new Error(
					`Audio request failed (${audioResponse.status} ${audioResponse.statusText}).`,
				);
			}

			const [chartText, audioData] = await Promise.all([
				chartResponse.text(),
				audioResponse.arrayBuffer(),
			]);
			const chart = ChartParser.parse(chartText, difficulty);
			const audioBuffer = await output.context.decodeAudioData(audioData);

			if (generation !== this.loadGeneration) return;
			const firstNoteTime = (chart.notes[0]?.strumTime ?? 0) / 1000;
			this.difficulty = difficulty.replace(/Single$/, "");
			this.chartDifficulty = difficulty;
			this.laneCount = chart.maxLane + 1;
			this.startSession(output, {
				notes: [
					...chart.notes,
					...createOptionalNotes(chart.notes, chart.tempoMap, this.laneCount),
				],
				bpm: chart.bpm,
				audioBuffer,
				audioStartDelay: firstNoteTime + (song.audioStartOffset ?? 0),
				timer: this.game.timer,
			});
		} catch (error) {
			if (generation !== this.loadGeneration) return;
			this.loading = false;
			this.error =
				error instanceof Error
					? `Could not load song: ${error.message}`
					: "Could not load song. Check the chart and audio files.";
			console.error("Could not load selected song:", error);
		}
	}

	/**
	 * Creates a session from the prepared song data or demo defaults.
	 * @param {GainNode} output Shared audio output.
	 * @param {{ notes?: import("@src/core/chart/Note.js").Note[], bpm?: number, audioBuffer?: AudioBuffer, audioStartDelay?: number, timer?: import("@lib/Timer.js").default, countdown?: number, allowPause?: boolean }} options Prepared gameplay data.
	 * @returns {void}
	 */
	startSession(output, options) {
		this.session = new PlaySession(
			this.game.canvas.element,
			output,
			{
				...options,
				boss: this.bossEnabled,
				countdown: options.countdown ?? DEFAULT_COUNTDOWN_SECONDS,
				allowPause: options.allowPause ?? true,
				onHit: (judgement) => playHitSound(output, judgement),
			},
			(paused) => {
				this.game.animationsPaused = paused;
				if (paused) {
					this.pauseOverlay.reset();
					this.game.input.isAnyKeyPressed();
				}
			},
		);
		this.healthSubscription = this.session.engine.subscribeHealth((health) => {
			this.health = health;

			//ai's idea
			if (this.displayHealth === health) return;

			this.playTimer.cancelAll();
			this.playTimer.tween(
				this,
				{ displayHealth: health },
				HEALTH_TWEEN_DURATION_SECONDS,
				{
					easing: Easing.easeOutQuad,
				},
			);
		});
		this.loading = false;
		this.error = null;
	}

	/** @param {number} _dt Elapsed seconds. @returns {void} */
	update(_dt) {
		const { debug, input, transitions } = this.game;
		if (
			input.isKeyPressed(DEBUG_TOGGLE_KEY) &&
			!this.session?.lanes.includes(`Key${DEBUG_TOGGLE_KEY}`)
		) {
			debug.setVisible(!debug.isVisible);
		}

		if (
			this.error &&
			(input.isKeyPressed(Input.KEYS.ESCAPE) ||
				input.isKeyPressed(Input.KEYS.ENTER))
		) {
			transitions.change(StateName.TitleScreen, "back");
			return;
		}

		if (!this.session) return;

		if (!this.session.paused) this.playTimer.update(_dt);

		input.isKeyPressed(Input.KEYS.P);
		input.isKeyPressed(Input.KEYS.ESCAPE);
		if (this.session.paused) {
			const action = this.pauseOverlay.update(input);
			if (action === "resume") {
				this.session.togglePause();
			} else if (action === "songs") {
				transitions.change(
					StateName.SongSelect,
					"back",
					this.songId
						? {
								songId: this.songId,
								collectionId: this.collectionId,
							}
						: undefined,
				);
			} else if (action === "volume-up" || action === "volume-down") {
				const direction = action === "volume-up" ? 1 : -1;
				const volume = this.game.sounds.masterVolume;
				this.game.sounds.setMasterVolume(
					Math.round((volume + direction * 0.1) * 10) / 10,
				);
			}
			return;
		}
		input.isMouseButtonPressed(Input.MOUSE.LEFT);
		this.bossIdleTime += _dt;
		this.session.update(_dt);
		if (this.multiplayerClient) {
			this.multiplayerStatsElapsed += Math.max(0, _dt);
			if (this.multiplayerStatsElapsed >= MULTIPLAYER_STATS_INTERVAL_SECONDS) {
				this.multiplayerStatsElapsed %= MULTIPLAYER_STATS_INTERVAL_SECONDS;
				void this.sendMultiplayerStats(false);
			}
		}
		const failed = this.session.engine.health <= 0;
		if (
			this.session.done &&
			(!failed || this.displayHealth <= 0) &&
			!this.multiplayerFinishing
		) {
			this.multiplayerFinishing = Boolean(this.multiplayerClient);
			if (this.multiplayerClient) void this.sendMultiplayerStats(true);
			const nextRush = this.bossRush
				? addBossRushResults(
						this.bossRush,
						this.session.engine.score,
						this.session.engine.misses,
					)
				: null;
			const score = nextRush?.score ?? this.session.engine.score;
			const misses = nextRush?.misses ?? this.session.engine.misses;
			transitions.change(StateName.GameOver, "forward", {
				score,
				misses,
				bossScore: this.session.boss?.score,
				failed,
				songId: this.songId,
				difficulty: this.chartDifficulty,
				...(this.multiplayerClient
					? { multiplayer: { client: this.multiplayerClient } }
					: {}),
				...(nextRush ? { bossRush: nextRush } : {}),
			});
		}
	}

	/** @param {boolean} finished Whether this is the final snapshot. @returns {Promise<void>} Send this player's latest score to the room. */
	async sendMultiplayerStats(finished) {
		if (!this.multiplayerClient || !this.session) return;
		const stats = {
			score: this.session.engine.score,
			combo: this.session.engine.combo,
			misses: this.session.engine.misses,
			health: this.session.engine.health,
		};
		try {
			if (finished) await this.multiplayerClient.finish(stats);
			else await this.multiplayerClient.sendStats(stats);
		} catch (error) {
			this.error =
				error instanceof Error
					? error.message
					: "Could not sync multiplayer score.";
		}
	}

	/** @param {CanvasRenderingContext2D} context Rendering context. @returns {void} */
	render(context) {
		const songTime = Math.max(
			0,
			(this.session?.conductor.songPosition ?? 0) / 1000,
		);
		renderScreenBackground(
			context,
			this.game.images,
			ImageName.Menu,
			songTime,
			true,
		);
		renderSunlight(context, this.game.images, songTime);

		if (!this.session) {
			if (this.error) {
				drawText(context, this.error, 24, CANVAS_HEIGHT / 2, 8, "#fff4d6");
				drawHint(context, "ENTER OR ESCAPE  RETURN TO TITLE");
			} else {
				drawText(
					context,
					this.loading ? "LOADING SONG..." : "PREPARING AUDIO...",
					40,
					CANVAS_HEIGHT / 2,
					16,
					"#fff4d6",
				);
			}
			return;
		}

		const session = this.session;
		const laneLeft = (CANVAS_WIDTH - LANE_WIDTH * this.laneCount) / 2;
		const LANE_HEIGHT = TARGET_Y + LANE_BOTTOM_PADDING - LANE_TOP;
		context.fillStyle = "rgba(14, 42, 56, 0.98)";
		context.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);

		const scoreText = `SCORE: ${(this.bossRush?.score ?? 0) + session.engine.score}`;
		const missesText = `MISSES: ${session.engine.misses}`;
		const comboText = `COMBO: ${session.engine.combo}`;
		const difficultyText = `DIFFICULTY: ${this.difficulty?.toUpperCase() ?? "DEMO"}`;
		/** @param {string} text @returns {number} */
		const textWidth = (text) => text.length * HUD_GLYPH_WIDTH;
		const statsWidth =
			textWidth(missesText) + HUD_STATS_GAP + textWidth(comboText);
		const statsLeft = Math.floor((CANVAS_WIDTH - statsWidth) / 2);
		drawText(context, scoreText, 12, 24, 8, "#fff4d6");
		drawText(context, missesText, statsLeft, 24, 8, "#fff4d6");
		drawText(
			context,
			comboText,
			statsLeft + textWidth(missesText) + HUD_STATS_GAP,
			24,
			8,
			"#fff4d6",
		);
		drawText(
			context,
			difficultyText,
			CANVAS_WIDTH - 12 - textWidth(difficultyText),
			24,
			8,
			"#fff4d6",
		);
		if (this.multiplayerClient && this.remotePlayer) {
			const remote = this.remotePlayer;
			const remoteStatsText = `P${remote.slot} SCORE: ${remote.score}  COMBO: ${remote.combo}`;
			drawText(
				context,
				remoteStatsText,
				Math.floor(
					(CANVAS_WIDTH - textWidth(remoteStatsText)) / 2,
				),
				36,
				8,
				"#9ce5d8",
			);
		}
		if (session.boss) {
			drawText(
				context,
				`GOOD KID: ${session.boss.score}`,
				450,
				12,
				8,
				"#fff4d6",
			);
		}

		var progress =
			session.clock.currentTime / session.clock.buffer.duration > 0
				? session.clock.currentTime / session.clock.buffer.duration
				: 0;

		drawSongProgressBar(
			context,
			HUD_HEIGHT - PROGRESS_BAR_HEIGHT,
			PROGRESS_BAR_HEIGHT,
			progress,
		);

		const healthBarHeight = LANE_HEIGHT * HEALTH_BAR_HEIGHT_RATIO;

		drawHealthBar(
			context,
			this.displayHealth,
			laneLeft - 24,
			LANE_TOP + (LANE_HEIGHT - healthBarHeight) / 2,
			8,
			healthBarHeight,
		);

		const getSprite = (/** @type {string} */ name) => {
			const sprite = this.game.images.get(name)?.image;
			if (
				!this.spriteErrorsReported.has(name) &&
				(!sprite ||
					(sprite.complete && (!sprite.naturalWidth || !sprite.naturalHeight)))
			) {
				console.error(`Could not load gameplay sprite: ${name}.`);
				this.spriteErrorsReported.add(name);
			}
			return sprite;
		};

		const bossTime = session.conductor.songPosition;
		const throwElapsed = bossTime - (session.boss?.throwStart ?? -Infinity);
		if (session.boss) {
			renderBossStage(context, getSprite(ImageName.GoodKidStage));
			if (throwElapsed >= 0 && throwElapsed < THROW_DURATION) {
				renderBossThrow(
					context,
					getSprite(ImageName.GoodKidThrow),
					throwElapsed,
				);
			} else {
				renderBossIdle(
					context,
					getSprite(ImageName.GoodKidIdle),
					this.bossIdleTime,
				);
			}
		}
		
		context.fillStyle = "rgba(0, 0, 0, 0.8)";
		context.beginPath();
		context.roundRect(
			laneLeft - LANE_BACKDROP_PADDING,
			HUD_HEIGHT,
			LANE_WIDTH * this.laneCount + LANE_BACKDROP_PADDING * 2,
			LANE_HEIGHT + LANE_BACKDROP_PADDING,
			4,
		);
		context.fill();

		for (let lane = 0; lane < this.laneCount; lane++) {
			const x = laneLeft + lane * LANE_WIDTH;
			const label = laneLabel(session.lanes[lane]);
			const sprite = getSprite(NOTE_LANES[lane].laneImage);
			if (sprite?.complete && sprite.naturalWidth && sprite.naturalHeight) {
				context.save();
				context.globalAlpha *= LANE_SPRITE_OPACITY;
				context.drawImage(sprite, x, LANE_TOP, LANE_WIDTH, LANE_HEIGHT);
				context.restore();
			} else {
				context.fillStyle = "rgba(0, 0, 0, 0.82)";
				context.fillRect(x, LANE_TOP, LANE_WIDTH, LANE_HEIGHT);
				context.strokeStyle = "#555";
				context.strokeRect(x, LANE_TOP, LANE_WIDTH, LANE_HEIGHT);
			}
			drawText(
				context,
				label,
				Math.round(x + LANE_WIDTH / 2 - textWidth(label) / 2),
				LANE_TOP + LANE_HEIGHT - LANE_LABEL_INSET,
				8,
				"#fff4d6",
			);
		}

		const noteImages = NOTE_LANES.map(({ image }) => getSprite(image));
		const optionalImages = NOTE_LANES.map(({ optionalImage }) =>
			getSprite(optionalImage),
		);
		context.save();
		context.beginPath();
		context.rect(laneLeft, LANE_TOP, LANE_WIDTH * this.laneCount, LANE_HEIGHT);
		context.clip();
		context.fillStyle = "#ffffff";
		context.fillRect(
			laneLeft,
			TARGET_Y - TARGET_LINE_HEIGHT / 2,
			LANE_WIDTH * this.laneCount,
			TARGET_LINE_HEIGHT,
		);
		for (let lane = 0; lane < this.laneCount; lane++) {
			renderNoteTarget(
				context,
				noteImages[lane],
				laneLeft + lane * LANE_WIDTH + LANE_WIDTH / 2,
				TARGET_Y,
				NOTE_LANES[lane].color,
				session.heldLanes.has(lane),
			);
		}
		for (const note of session.engine.notes) {
			if (
				note.status !== "pending" &&
				note.status !== "holding" &&
				!(note.status === "missed" && session.engine.hasPendingSustain(note))
			)
				continue;
			const y =
				TARGET_Y -
				((note.strumTime - session.conductor.songPosition) / NOTE_TRAVEL_TIME) *
					(TARGET_Y - NOTE_SPAWN_Y);
			const endY =
				y - (note.duration / NOTE_TRAVEL_TIME) * (TARGET_Y - NOTE_SPAWN_Y);
			if (endY > TARGET_Y + NOTE_RENDER_MARGIN || y < NOTE_SPAWN_Y) continue;

			context.fillStyle = NOTE_LANES[note.lane]?.color ?? "#ffffff";
			if (note.duration > 0) {
				const top = Math.max(NOTE_SPAWN_Y, endY);
				const bottom = Math.min(TARGET_Y, y);
				if (bottom > top) {
					context.fillRect(
						laneLeft +
							note.lane * LANE_WIDTH +
							LANE_WIDTH / 2 -
							NOTE_STEM_WIDTH / 2,
						Math.round(top),
						NOTE_STEM_WIDTH,
						Math.ceil(bottom - top),
					);
				}
			}
			if (note.status !== "pending" || y > TARGET_Y + NOTE_RENDER_MARGIN)
				continue;
			const x = laneLeft + note.lane * LANE_WIDTH + LANE_WIDTH / 2;
			if (note === session.boss?.specialNote) {
				context.save();
				context.strokeStyle =
					Math.floor(bossTime / BOSS_NOTE_BLINK_INTERVAL) % 2
						? "#ffffff"
						: "#ffd23f";
				context.lineWidth = GAMEPLAY_STROKE_WIDTH;
				const outlineInset = BOSS_NOTE_OUTLINE_SIZE / 2;
				context.strokeRect(
					x - outlineInset,
					Math.round(y) - outlineInset,
					BOSS_NOTE_OUTLINE_SIZE,
					BOSS_NOTE_OUTLINE_SIZE,
				);
				renderBossNote(
					context,
					getSprite(ImageName.BossNote),
					x,
					Math.round(y),
					bossTime,
				);
				context.restore();
			} else {
				renderNoteHead(
					context,
					note.optional ? optionalImages[note.lane] : noteImages[note.lane],
					x,
					Math.round(y),
					note.optional
						? "#999999"
						: (NOTE_LANES[note.lane]?.color ?? "#ffffff"),
				);
			}
		}
		for (let lane = 0; lane < this.laneCount; lane++) {
			const hit = session.recentHits[lane];
			if (!hit) continue;
			const age = session.conductor.songPosition - hit.time;
			if (age < 0 || age >= HIT_EFFECT_DURATION) continue;
			const x = laneLeft + lane * LANE_WIDTH + LANE_WIDTH / 2;
			const spread =
				HIT_EFFECT_SPREAD_START +
				Math.floor(age / HIT_EFFECT_SPREAD_INTERVAL);
			context.save();
			context.globalAlpha = 1 - age / HIT_EFFECT_DURATION;
			context.strokeStyle = hit.judgement === "perfect" ? "#fff4a8" : "#ffffff";
			context.lineWidth = GAMEPLAY_STROKE_WIDTH;
			context.strokeRect(x - spread, TARGET_Y - spread, spread * 2, spread * 2);
			context.fillStyle = hit.judgement === "perfect" ? "#fff4a8" : "#ffffff";
			const markerInset = HIT_EFFECT_MARKER_SIZE / 2;
			context.fillRect(
				x - spread - markerInset,
				TARGET_Y - markerInset,
				HIT_EFFECT_MARKER_SIZE,
				HIT_EFFECT_MARKER_SIZE,
			);
			context.fillRect(
				x + spread - markerInset,
				TARGET_Y - markerInset,
				HIT_EFFECT_MARKER_SIZE,
				HIT_EFFECT_MARKER_SIZE,
			);
			context.restore();
		}
		context.restore();

		const specialNote = session.boss?.specialNote;
		if (specialNote && throwElapsed >= 0 && throwElapsed < THROW_DURATION) {
			const progress = throwElapsed / THROW_DURATION;
			const targetX = laneLeft + specialNote.lane * LANE_WIDTH + LANE_WIDTH / 2;
			renderBossNote(
				context,
				getSprite(ImageName.BossNoteThrown),
				(CANVAS_WIDTH - BOSS_NOTE_SPRITE_SIZE) * (1 - progress) +
					targetX * progress,
				BOSS_THROW_START_Y * (1 - progress) + NOTE_SPAWN_Y * progress,
				bossTime,
				true,
			);
		}
		const attack = session.boss?.attack;
		if (attack) {
			const leftX = laneLeft - BOSS_ATTACK_SIDE_OFFSET;
			const rightX =
				laneLeft + LANE_WIDTH * this.laneCount + BOSS_ATTACK_SIDE_OFFSET;
			const x = attack.side === "left" ? leftX : rightX;
			context.save();
			context.strokeStyle = "#fff4a8";
			context.lineWidth = GAMEPLAY_STROKE_WIDTH;
			const indicatorInset = BOSS_ATTACK_INDICATOR_SIZE / 2;
			context.strokeRect(
				x - indicatorInset,
				TARGET_Y - indicatorInset,
				BOSS_ATTACK_INDICATOR_SIZE,
				BOSS_ATTACK_INDICATOR_SIZE,
			);
			drawText(
				context,
				"SPACE",
				x - textWidth("SPACE") / 2,
				LANE_TOP + LANE_HEIGHT - LANE_LABEL_INSET,
				6,
				"#fff4d6",
			);
			if (bossTime >= attack.start) {
				const position = percussionPosition(
					attack,
					bossTime,
					leftX,
					rightX,
					NOTE_SPAWN_Y,
					TARGET_Y,
				);
				if (position.jumping) {
					renderPercussionFlip(
						context,
						getSprite(ImageName.PercussionFlip),
						position.x,
						position.y,
						position.frame,
					);
				} else if (position.y <= TARGET_Y + NOTE_RENDER_MARGIN) {
					renderPercussionNote(
						context,
						getSprite(ImageName.PercussionNote),
						position.x,
						position.y,
						bossTime,
					);
				}
			}
			context.restore();
		}
		const impact = session.boss?.impact;
		if (impact) {
			const age = bossTime - impact.time;
			const x =
				impact.side === "chart"
					? laneLeft + impact.lane * LANE_WIDTH + LANE_WIDTH / 2
					: impact.side === "left"
						? laneLeft - BOSS_ATTACK_SIDE_OFFSET
						: laneLeft + LANE_WIDTH * this.laneCount + BOSS_ATTACK_SIDE_OFFSET;
			renderBossImpact(context, x, TARGET_Y, age, impact.count);
			if (impact.side !== "chart") {
				renderBossCombo(
					context,
					impact.side,
					laneLeft,
					laneLeft + LANE_WIDTH * this.laneCount,
					TARGET_Y,
					impact.count,
					age,
				);
			} else if (age >= 0 && age < BOSS_CHAIN_FEEDBACK_DURATION) {
				context.fillStyle = "rgba(14, 42, 56, 0.9)";
				context.fillRect(220, 48, 200, 20);
				drawText(context, "BOUNCE CHAIN! SPACE!", 232, 62, 8, "#fff4a8");
			}
		}

		if (session.paused) {
			this.pauseOverlay.render(context, this.game.sounds.masterVolume);
			return;
		}
		if (session.countdown > 0) {
			context.fillStyle = "rgba(0, 0, 0, 0.65)";
			context.fillRect(250, 120, 140, 90);
			drawText(
				context,
				String(Math.ceil(session.countdown)),
				308,
				185,
				48,
				"#fff4d6",
			);
		}
		drawHint(context, session.feedback);
		if (session.clock.output.context.state !== "running") {
			drawText(
				context,
				"Audio is suspended; pause and resume to retry.",
				40,
				65,
				8,
				"#fff4d6",
			);
		}
	}
}
