// @ts-nocheck -- Node's built-in test modules are not included in the browser project's types.
// import assert from "node:assert/strict";
// import { test } from "node:test";
// import {
// getCollectionOptions,
// isSongUnlocked,
// } from "../src/config/collections.js";
// import { isDarkluxUnlocked } from "../src/core/saving/Storage.js";
// import { CollectionName, SongName } from "../src/enums.js";
// import { DARKLUX_DISCOVERY_MESSAGE } from "../src/game/ui/DarkluxDiscoveryPopup.js";
// import TitleScreenState from "../src/states/TitleScreenState.js";

// test("typing Felipe once unlocks Darklux and makes its songs playable", () => {
// const previousStorage = Object.getOwnPropertyDescriptor(
// globalThis,
// "localStorage",
// );
// const previousWindow = globalThis.window;
// const values = new Map();
// let unlockWrites = 0;
// Object.defineProperty(globalThis, "localStorage", {
// configurable: true,
// value: {
// getItem: (key) => values.get(key) ?? null,
// setItem(key, value) {
// if (key === "rhythm-rivals-darklux-unlocked") unlockWrites++;
// values.set(key, String(value));
// },
// },
// });

// const canvas = new EventTarget();
// canvas.setAttribute = () => {};
// const state = new TitleScreenState({
// canvas: { element: canvas },
// input: {
// isMouseButtonPressed: () => false,
// getMousePosition: () => ({ x: 0, y: 0 }),
// isAnyKeyPressed: () => false,
// isKeyPressed: () => false,
// },
// transitions: { active: false, run() {}, change() {} },
// });
// globalThis.window = {
// matchMedia: () => ({ matches: true }),
// };

// const type = (text) => {
// for (const key of text) {
// const event = new Event("keydown", { cancelable: true });
// Object.assign(event, {
// key,
// repeat: false,
// ctrlKey: false,
// altKey: false,
// metaKey: false,
// });
// canvas.dispatchEvent(event);
// }
// };

// try {
// assert.equal(isDarkluxUnlocked(), false);
// assert.equal(
// getCollectionOptions().some(
// (collection) => collection.id === CollectionName.Darklux,
// ),
// false,
// );
// for (const songId of [
// SongName.EnterSandman,
// SongName.SweetChildOMine,
// SongName.WarPigs,
// ]) {
// assert.equal(getCollectionOptions()[0].songIds.includes(songId), false);
// assert.equal(isSongUnlocked(songId), false);
// }
// for (const songId of [
// SongName.BasketCase,
// SongName.Thunderstruck,
// SongName.WhenIComeAround,
// SongName.SmokeOnTheWater,
// SongName.LastChristmas,
// SongName.MarryYou,
// SongName.BadApple,
// SongName.TheChain,
// SongName.VivaLaVida,
// ]) {
// assert.equal(getCollectionOptions()[0].songIds.includes(songId), true);
// assert.equal(isSongUnlocked(songId), true);
// }
// state.enter({});
// type("felixe");
// assert.equal(isDarkluxUnlocked(), false);

// type("FeLiPe");
// assert.equal(isDarkluxUnlocked(), true);
// assert.equal(unlockWrites, 1);
// assert.equal(state.showDarkluxPopup, true);
// assert.equal(
// DARKLUX_DISCOVERY_MESSAGE,
// "you discovered a new collection, rock on!",
// );
// const popupFills = [];
// const popupOutlines = [];
// state.menu.render = () => {};
// state.render({
// fillRect(...args) {
// popupFills.push(args);
// },
// strokeRect() {
// popupOutlines.push(this.strokeStyle);
// },
// });
// assert.ok(popupFills.length > 0);
// assert.deepEqual(popupOutlines, ["#8061a3", "#dfc5ff"]);
// assert.deepEqual(
// getCollectionOptions().find(
// (collection) => collection.id === CollectionName.Darklux,
// ).songIds,
// [SongName.EnterSandman, SongName.SweetChildOMine, SongName.WarPigs],
// );
// for (const songId of [
// SongName.EnterSandman,
// SongName.SweetChildOMine,
// SongName.WarPigs,
// ]) {
// assert.equal(getCollectionOptions()[0].songIds.includes(songId), false);
// assert.equal(isSongUnlocked(songId), true);
// }

// type("Felipe");
// assert.equal(unlockWrites, 1);
// assert.equal(state.showDarkluxPopup, true);
// state.update(5);
// assert.equal(state.showDarkluxPopup, false);
// } finally {
// state.exit();
// if (previousStorage) {
// Object.defineProperty(globalThis, "localStorage", previousStorage);
// } else {
// delete globalThis.localStorage;
// }
// if (previousWindow === undefined) delete globalThis.window;
// else globalThis.window = previousWindow;
// }
// });
