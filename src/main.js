/**
 * Game Name
 *
 * Authors
 *
 * Brief description
 *
 * Asset sources
 */

import Canvas from "@lib/Canvas.js";
import Game from "@lib/Game.js";
import {
	fontDefinitions,
	imageDefinitions,
	soundDefinitions,
} from "./assets.js";
import { CANVAS_HEIGHT, CANVAS_WIDTH, PIXEL_ART } from "./config.js";
import { StateName } from "./enums.js";
import { installFullscreen } from "./game/ui/Fullscreen.js";
import BossRushSelectState from "./states/BossRushSelectState.js";
import GameOverState from "./states/GameOverState.js";
import InstructionsState from "./states/InstructionsState.js";
import LeaderboardState from "./states/LeaderboardState.js";
import MultiplayerLobbyState from "./states/MultiplayerLobbyState.js";
import MultiplayerState from "./states/MultiplayerState.js";
import PlayState from "./states/PlayState.js";
import SongSelectState from "./states/SongSelectState.js";
import TitleScreenState from "./states/TitleScreenState.js";

const game = new Game(
	new Canvas(CANVAS_WIDTH, CANVAS_HEIGHT, { pixelArt: PIXEL_ART }),
	fontDefinitions,
	imageDefinitions,
	soundDefinitions,
);

game.addState(StateName.TitleScreen, TitleScreenState);
game.addState(StateName.Instructions, InstructionsState);
game.addState(StateName.SongSelect, SongSelectState);
game.addState(StateName.BossRushSelect, BossRushSelectState);
game.addState(StateName.Leaderboard, LeaderboardState);
game.addState(StateName.Multiplayer, MultiplayerState);
game.addState(StateName.MultiplayerLobby, MultiplayerLobbyState);
game.addState(StateName.Play, PlayState);
game.addState(StateName.GameOver, GameOverState);

installFullscreen(
	() => game.services.stateMachine.currentState instanceof PlayState,
	() => game.services.transitions.active,
);
game.services.transitions.change(StateName.TitleScreen);
game.start();
