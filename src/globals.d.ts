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

	// Uncomment if you load lib/Matter.js in index.html.
	// // biome-ignore lint/suspicious/noExplicitAny: this copy of Matter ships without types.
	// const Matter: any;
}

export {};
