declare global {
	/** Raw chart file sections before parsing */
	type ChartSections = {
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
		readonly Name: string;
		readonly Artist: string;
		readonly Charter: string;
		readonly Album: string;
		readonly Year: string;
		readonly Offset: string;
		readonly Resolution: string;
		readonly Player2?: string;
		readonly Difficulty?: string;
		readonly PreviewStart?: string;
		readonly PreviewEnd?: string;
		readonly Genre?: string;
		readonly MediaType?: string;
		readonly MusicStream?: string;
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
	};

	/** Parsed chart data return value */
	type ParsedChart = {
		readonly notes: Note[];
		readonly metadata: SongMetadata;
		readonly bpm: number;
		readonly resolution: number;
	};
}

export {globals};
