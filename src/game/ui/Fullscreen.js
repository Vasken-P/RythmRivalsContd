/**
 * Toggle fullscreen from a user gesture.
 * @returns {Promise<void>}
 */
export async function toggleFullscreen() {
	try {
		if (document.fullscreenElement) await document.exitFullscreen();
		else await document.documentElement.requestFullscreen();
	} catch (error) {
		console.warn("Could not toggle fullscreen:", error);
	}
}

/**
 * Install fullscreen controls without taking the F lane away from gameplay.
 * @param {() => boolean} playing Whether gameplay is active.
 * @param {() => boolean} transitioning Whether navigation is in progress.
 * @returns {void}
 */
export function installFullscreen(playing, transitioning) {
	/** @param {KeyboardEvent} event Keyboard input. @returns {void} */
	const onKeyDown = (event) => {
		if (
			event.code !== "KeyF" ||
			event.repeat ||
			event.ctrlKey ||
			event.altKey ||
			event.metaKey ||
			document.activeElement?.getAttribute("data-rebinding") === "true" ||
			transitioning() ||
			(playing() && !event.shiftKey)
		)
			return;
		event.preventDefault();
		event.stopImmediatePropagation();
		void toggleFullscreen();
	};
	window.addEventListener("keydown", onKeyDown, true);

	/** @returns {Promise<void>} Lock Escape when supported, and release it on exit. */
	const syncKeyboardLock = async () => {
		const keyboard = navigator.keyboard;
		if (typeof keyboard?.lock !== "function") return;
		try {
			if (document.fullscreenElement) {
				await keyboard.lock(["Escape"]);
				if (!document.fullscreenElement) keyboard.unlock();
			} else {
				keyboard.unlock();
			}
		} catch (error) {
			console.warn("Could not update fullscreen Escape key lock:", error);
		}
	};
	document.addEventListener("fullscreenchange", () => void syncKeyboardLock());
}
