## Feature presentation script

### Difficulty and note lanes

“We choose a song and difficulty, then load the matching chart. The game checks the highest lane number in that chart and displays the lanes it needs. This lets different charts use different layouts.”

### Special notes

“I worked on two special note types: gray optional notes and hold notes.

For optional notes, the game checks possible positions on half-beats using the chart’s tempo. It skips positions too close to required notes or holds, then looks for a lane with enough room. Hitting one gives points, but missing it has no penalty.

For hold notes, we split the duration into timed sustain pieces. When each piece comes due, the engine checks whether the lane key is still held. Releasing early breaks the remaining sustain.”

### Boss battle

“I made the Good Kid boss battle. The boss uses the song clock to find a suitable upcoming tap note, then displays that existing chart note as a yellow boss note. It doesn’t change the original chart file.

When the player hits it, a percussion note starts falling. Pressing Space compares the input time with the note’s target time. If the difference is within the hit window, it counts as a counter.

After each counter, the note bounces to the other side and falls faster. Five counters finish the chain. Missing costs health, and there’s an eight-second cooldown before the next attack.”

### Boss Rush

“We shuffle the songs in the selected set and track the player’s score across them. The game checks when the final song starts and enables Good Kid for that song.”

### Online multiplayer

“Two players join a room and prepare the same chart. Once both are ready, the server sends a shared start time. Each device judges its own notes, while the room service relays scores and results.”

---

## Detailed code cheat sheet

### Difficulty and note lanes

**Show:** [PlayState.js — loadSong](./src/states/PlayState.js#L352)

“The selected difficulty is passed to the chart parser. The parser returns `maxLane`, and we set `laneCount` to `maxLane + 1` because lanes start at zero. The render loop then draws that many lanes.”

### Gray optional notes

**Show:** [OptionalNotes.js — createOptionalNotes](./src/core/chart/OptionalNotes.js#L14)

“We generate candidate times on half-beats using the chart’s tempo map. A candidate is rejected if it’s within 400 milliseconds of a required note or hold, or less than 1.5 seconds after another optional note. We then find a lane with at least 1.5 seconds of clearance around its required notes and mark the new note as optional.”

**Show:** [RhythmEngine.js — press](./src/core/engine/RhythmEngine.js#L163) and [miss](./src/core/engine/RhythmEngine.js#L238)

“An optional hit awards points, but the miss function returns without applying a penalty.”

### Hold notes

**Show:** [RhythmEngine constructor](./src/core/engine/RhythmEngine.js#L16) and [update](./src/core/engine/RhythmEngine.js#L92)

“We divide a hold into timed sustain pieces using the BPM. When a lane is pressed, `heldSince` records when it started being held. As each piece comes due, the engine checks that the lane is held and the sustain hasn’t been broken. Releasing early removes the lane from `heldSince` and marks the remaining sustain as broken.”

### Boss battle

**Show:** [BossBattle.js — update](./src/game/play/BossBattle.js#L45)

“The boss uses song time to find an upcoming pending tap note. It checks that there’s time for the throw and the full volley, and that another note in the same lane won’t conflict. The existing note is displayed as the yellow boss note; the chart file isn’t changed.”

**Show:** [PlaySession.js — input handling](./src/game/play/PlaySession.js#L225) and [BossBattle.js — press](./src/game/play/BossBattle.js#L122)

“Hitting that note calls `startChain`. A Space press is checked against the attack’s target song time. If the difference is within the hit window, it counts as a counter. The next attack switches sides and has a shorter fall time.”

**Show:** [BossSprite.js — percussionPosition](./src/game/play/BossSprite.js#L131)

“This calculates the percussion note’s position from song time: it first jumps across, then falls toward the target. Five counters finish the chain. A missed attack costs health, and either outcome starts an eight-second cooldown.”

### Boss Rush

**Show:** [bossRushes.js — createBossRushRun](./src/config/bossRushes.js#L61)

“This shuffles the selected set and stores the current song index, score, and misses. `addBossRushResults` carries totals forward, and `isBossRushFinalSong` checks when to enable the boss.”

### Online multiplayer

**Show:** [MultiplayerLobbyState.js — startGame](./src/states/MultiplayerLobbyState.js#L216) and [RoomClient.js](./src/core/multiplayer/RoomClient.js)

“Players join a room and prepare the same chart. Once both are ready, the server sends a shared start time. Each device judges its own notes; the room service relays scores and results.”
