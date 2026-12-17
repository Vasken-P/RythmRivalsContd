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

/** Keep Escape available when the browser locks keyboard input in fullscreen. */
export function installFullscreen() {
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
