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
		const bpm = ChartParser.parseSyncTrack(sections.SyncTrack);
		const chartNotes = ChartParser.parseNoteSection(sections[difficulty]);

		if (chartNotes.length === 0) {
			throw new Error(`Chart difficulty "${difficulty}" has no notes.`);
		}

		const maxLane = chartNotes.reduce(
			(maximum, note) => Math.max(maximum, note.lane),
			0,
		);

		return {
			notes: ChartParser.ticksToNotes(chartNotes, bpm, metadata.resolution),
			maxLane,
			metadata,
			bpm,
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
	 * Reads the initial BPM from the SyncTrack section.
	 * @param {string | undefined} sectionText Raw SyncTrack section.
	 * @returns {number} Initial beats per minute.
	 */
	parseSyncTrack(sectionText) {
		if (!sectionText) {
			throw new Error('Chart is missing the required "SyncTrack" section.');
		}

		for (const line of sectionText.split(/\r?\n/)) {
			const match = line.match(/^\s*0\s*=\s*B\s+(\d+)\s*$/);
			if (!match) continue;

			const bpm = Number(match[1]) / 1000;
			if (Number.isFinite(bpm) && bpm > 0) return bpm;
		}

		throw new Error("Chart SyncTrack must define a positive BPM at tick 0.");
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
	 * Converts chart ticks to milliseconds for a constant-tempo chart.
	 * @param {NoteEntry[]} chartNotes Parsed note entries.
	 * @param {number} bpm Initial beats per minute.
	 * @param {number} resolution Ticks per beat.
	 * @returns {Note[]} Timed notes sorted by strum time.
	 */
	ticksToNotes(chartNotes, bpm, resolution) {
		const millisecondsPerTick = 60000 / (bpm * resolution);

		return chartNotes
			.map(
				({ tick, lane, duration, octave }) =>
					new Note(
						lane,
						tick * millisecondsPerTick,
						duration * millisecondsPerTick,
						tick,
						octave,
					),
			)
			.sort((first, second) => first.strumTime - second.strumTime);
	},
};

export default ChartParser;
