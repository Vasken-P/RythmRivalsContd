import { Note } from "./Note.js";

/** Parses Clone Hero-style .chart files into timed gameplay notes. */
const ChartParser = {
	/**
	 * @param {string} chartText Raw .chart file content.
	 * @param {string} [difficulty="EasySingle"] Difficulty section to parse.
	 * @returns {ParsedChart}
	 */
	parse(chartText, difficulty = "EasySingle") {
		const sections = ChartParser.splitSections(chartText);
		const metadata = ChartParser.parseSongMetadata(sections.Song);
		const tempoMap = ChartParser.parseSyncTrack(
			sections.SyncTrack,
			metadata.resolution,
		);
		const chartNotes = ChartParser.parseNoteSection(sections[difficulty]);

		if (chartNotes.length === 0) {
			throw new Error(`Chart difficulty "${difficulty}" has no notes.`);
		}

		const maxLane = chartNotes.reduce(
			(maximum, note) => Math.max(maximum, note.lane),
			0,
		);

		return {
			notes: ChartParser.ticksToNotes(
				chartNotes,
				tempoMap,
				metadata.resolution,
			),
			maxLane,
			metadata,
			bpm: tempoMap[0].bpm,
			tempoMap,
			resolution: metadata.resolution,
		};
	},

	/**
	 * @param {string} text Raw chart content.
	 * @returns {ChartSections} Parsed chart sections.
	 */
	splitSections(text) {
		/** @type {ChartSections} */
		const sections = {};
		const regex = /\[(\w+)\]\s*\{([\s\S]*?)\}/g;
		while (true) {
			const match = regex.exec(text);
			if (!match) break;
			sections[match[1]] = match[2];
		}

		return sections;
	},

	/**
	 * @param {string | undefined} sectionText Raw Song section.
	 * @returns {SongMetadata} Parsed metadata and resolution.
	 */
	parseSongMetadata(sectionText) {
		if (!sectionText) {
			throw new Error('Chart is missing the required "Song" section.');
		}

		/** @type {Record<string, string>} */
		const values = {};
		for (const line of sectionText.split(/\r?\n/)) {
			const trimmed = line.trim();
			if (!trimmed.includes("=")) continue;

			const [key, ...valueParts] = trimmed.split("=");
			values[key.trim()] = valueParts.join("=").trim().replace(/^"|"$/g, "");
		}

		const resolution = Number(values.Resolution ?? 192);
		if (!Number.isInteger(resolution) || resolution <= 0) {
			throw new RangeError("Chart resolution must be a positive integer.");
		}

		return { ...values, resolution };
	},

	/**
	 * Builds a timed tempo map from the SyncTrack section.
	 * @param {string | undefined} sectionText Raw SyncTrack section.
	 * @param {number} resolution Ticks per beat.
	 * @returns {TempoChange[]} Tempo changes.
	 */
	parseSyncTrack(sectionText, resolution) {
		if (!sectionText) {
			throw new Error('Chart is missing the required "SyncTrack" section.');
		}

		/** @type {Map<number, number>} */
		const changesByTick = new Map();
		for (const line of sectionText.split(/\r?\n/)) {
			const match = line.match(/^\s*(\d+)\s*=\s*B\s+(\d+)\s*$/);
			if (!match) continue;

			const tick = Number(match[1]);
			const parsedBpm = Number(match[2]) / 1000;
			if (
				!Number.isSafeInteger(tick) ||
				!Number.isFinite(parsedBpm) ||
				parsedBpm <= 0
			) {
				throw new RangeError(
					"Chart tempo changes must have valid ticks and positive BPMs.",
				);
			}
			changesByTick.set(tick, parsedBpm);
		}

		if (!changesByTick.has(0)) {
			throw new Error("Chart SyncTrack must define a positive BPM at tick 0.");
		}

		const changes = [...changesByTick]
			.map(([tick, bpm]) => ({ tick, bpm }))
			.sort((first, second) => first.tick - second.tick);
		/** @type {TempoChange[]} */
		const tempoMap = [];
		for (const change of changes) {
			const previous = tempoMap[tempoMap.length - 1];
			const time = previous
				? previous.time +
					((change.tick - previous.tick) * 60000) / (previous.bpm * resolution)
				: 0;
			const beat = previous
				? previous.beat + ((time - previous.time) * previous.bpm) / 60000
				: 0;
			tempoMap.push({ ...change, time, beat });
		}
		return tempoMap;
	},

	/**
	 * @param {string | undefined} sectionText Raw difficulty section.
	 * @returns {NoteEntry[]} Parsed note entries.
	 */
	parseNoteSection(sectionText) {
		if (!sectionText) {
			throw new Error("Chart is missing the selected difficulty section.");
		}

		/** @type {NoteEntry[]} */
		const notes = [];
		/** @type {{tick: number, lane: number}[]} */
		const octaveMarkers = [];
		for (const line of sectionText.split(/\r?\n/)) {
			const marker = line.match(/^\s*(\d+)\s*=\s*E\s+"octave\s+(\d+)"\s*$/);
			if (marker) {
				octaveMarkers.push({
					tick: Number(marker[1]),
					lane: Number(marker[2]),
				});
				continue;
			}
			const match = line.match(/^\s*(\d+)\s*=\s*N\s+(\d+)\s+(\d+)\s*$/);
			if (!match) continue;

			const [, tickText, laneText, durationText] = match;
			const tick = Number(tickText);
			const lane = Number(laneText);
			const duration = Number(durationText);
			if (lane > 7) {
				throw new RangeError(
					`Chart lane ${lane} is unsupported; this game supports lanes 0-7.`,
				);
			}
			notes.push({ tick, lane, duration, octave: false });
		}

		for (const marker of octaveMarkers) {
			const matching = notes.filter(
				(note) => note.tick === marker.tick && note.lane === marker.lane,
			);
			if (matching.length !== 1 || matching[0].octave) {
				throw new Error(
					`Octave marker at tick ${marker.tick}, lane ${marker.lane} must match exactly one unmarked note.`,
				);
			}
			const index = notes.indexOf(matching[0]);
			notes[index] = { ...matching[0], octave: true };
		}
		return notes;
	},

	/**
	 * Converts chart ticks to milliseconds using each active tempo segment.
	 * @param {NoteEntry[]} chartNotes Parsed note entries.
	 * @param {TempoChange[]} tempoMap Tempo changes.
	 * @param {number} resolution Ticks per beat.
	 * @returns {Note[]} Timed notes sorted by strum time.
	 */
	ticksToNotes(chartNotes, tempoMap, resolution) {
		/** @param {number} tick @returns {number} */
		const tickToMilliseconds = (tick) => {
			let segment = tempoMap[0];
			for (const change of tempoMap) {
				if (change.tick > tick) break;
				segment = change;
			}
			return (
				segment.time +
				((tick - segment.tick) * 60000) / (segment.bpm * resolution)
			);
		};

		return chartNotes
			.map(
				({ tick, lane, duration, octave }) =>
					new Note(
						lane,
						tickToMilliseconds(tick),
						tickToMilliseconds(tick + duration) - tickToMilliseconds(tick),
						tick,
						octave,
					),
			)
			.sort((first, second) => first.strumTime - second.strumTime);
	},
};

export default ChartParser;
