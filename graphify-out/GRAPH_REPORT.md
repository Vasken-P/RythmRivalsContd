# Graph Report - game-programming-final-project-group-6  (2026-12-07)

## Corpus Check

- cluster-only mode — file stats not available

## Summary

- 496 nodes · 927 edges · 46 communities (14 shown, 32 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 32 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness

- Built from commit: `f59d0baf`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)

- PlayState.js
- PlaySession
- Timer
- PlaySession.js
- Particle.js
- Menu
- steps
- Images
- steps
- lib/globals.d.ts
- note-renderer.test.js
- Music
- compilerOptions
- Debug
- Input
- .constructor
- Game.js
- Sounds
- src/globals.d.ts
- StateStack
- TransitionManager
- BackgroundVideo
- Canvas
- Game
- ScreenFade
- Video
- Video
- biome.json
- playHitSound

## God Nodes (most connected - your core abstractions)

1. `State` - 20 edges
2. `Menu` - 19 edges
3. `PlaySession` - 18 edges
4. `Input` - 18 edges
5. `Timer` - 18 edges
6. `Music` - 15 edges
7. `TransitionManager` - 14 edges
8. `Sounds` - 13 edges
9. `RhythmEngine` - 12 edges
10. `Animation` - 12 edges

## Surprising Connections (you probably didn't know these)

- `TitleScreenState` --inherits--> `State` [EXTRACTED]
  src/states/TitleScreenState.js → lib/State.js
- `PlayState` --inherits--> `State` [EXTRACTED]
  src/states/PlayState.js → lib/State.js
- `createMenu()` --calls--> `Menu` [EXTRACTED]
  tests/menu.test.js → src/game/ui/Menu.js
- `GameOverState` --inherits--> `State` [EXTRACTED]
  src/states/GameOverState.js → lib/State.js
- `InstructionsState` --inherits--> `State` [EXTRACTED]
  src/states/InstructionsState.js → lib/State.js

## Import Cycles

- None detected.

## Communities (46 total, 32 thin omitted)

### Community 0 - "PlayState.js"

Cohesion: 0.09
Nodes (30): OverlayState, State, backgroundVideos, fontDefinitions, imageDefinitions, soundDefinitions, CANVAS_HEIGHT, CANVAS_WIDTH (+22 more)

### Community 1 - "PlaySession"

Cohesion: 0.09
Nodes (8): AudioClock, RhythmEngine, ChartClock, createDemoAudio(), PlaySession, hasSongSelection(), isSongSelection(), PlayState

### Community 2 - "Timer"

Cohesion: 0.10
Nodes (7): Animation, Easing, getKeys(), getStartingValues(), getTweenValue(), Task, Timer

### Community 3 - "PlaySession.js"

Cohesion: 0.11
Nodes (5): Conductor, ChartParser, Note, createOptionalNotes(), LANES

### Community 4 - "Particle.js"

Cohesion: 0.14
Nodes (7): Particle, getRandomNegativeNumber(), getRandomNumber(), getRandomPositiveInteger(), pickRandomElement(), ScreenShake, Vector

### Community 5 - "Menu"

Cohesion: 0.16
Nodes (5): installFullscreen(), toggleFullscreen(), Menu, TitleScreenState, createMenu()

### Community 6 - "steps"

Cohesion: 0.12
Nodes (16): runs-on, steps, jobs, build, name, on, push, workflow_dispatch (+8 more)

### Community 7 - "Images"

Cohesion: 0.16
Nodes (3): Graphic, Images, Sprite

### Community 9 - "steps"

Cohesion: 0.13
Nodes (14): runs-on, steps, jobs, checks, name, on, pull_request, push (+6 more)

### Community 10 - "lib/globals.d.ts"

Cohesion: 0.13
Nodes (12): CanvasOptions, CollisionRectangle, FontDefinition, GameOptions, GameServices, ImageDefinition, LoadedSound, MusicTrack (+4 more)

### Community 11 - "note-renderer.test.js"

Cohesion: 0.19
Nodes (3): NOTE_LANES, renderNoteHead(), renderNoteTarget()

### Community 13 - "compilerOptions"

Cohesion: 0.20
Nodes (9): compilerOptions, checkJs, lib, noImplicitAny, paths, exclude, include, @lib/* (+1 more)

### Community 19 - "src/globals.d.ts"

Cohesion: 0.22
Nodes (8): ChartSections, EventEntry, Navigator, NoteEntry, ParsedChart, SongMetadata, SpriteFrameDefinition, SyncTrackEntry

### Community 34 - "biome.json"

Cohesion: 0.50
Nodes (3): files, includes, $schema

## Knowledge Gaps

- **32 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `Timer` connect `Timer` to `.constructor`, `Game.js`, `lib/globals.d.ts`, `PlaySession.js`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `PlayState.js` be split into smaller, more focused modules?**
  _Cohesion score 0.09095716552088842 - nodes in this community are weakly interconnected._
- **Why does `State` connect `PlayState.js` to `Game.js`, `StateStack`, `Menu`, `PlaySession`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `PlaySession` be split into smaller, more focused modules?**
  _Cohesion score 0.09080841638981174 - nodes in this community are weakly interconnected._
- **Why does `Input` connect `Input` to `PlayState.js`, `lib/globals.d.ts`, `.constructor`, `Game.js`, `ref_node_assert`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `Timer` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Should `PlaySession.js` be split into smaller, more focused modules?**
  _Cohesion score 0.11494252873563218 - nodes in this community are weakly interconnected._
