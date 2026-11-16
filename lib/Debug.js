/** A watched value, or a function that reads the latest value each update. */
/** @typedef {unknown | (() => unknown)} DebugValue */

/**
 * Shows live values in a fixed HTML panel over the page.
 */
export default class Debug {
	/** @type {Record<string, Record<string, DebugValue>>} */
	watchedObjects = {};

	/** @type {HTMLDivElement} */
	panel;

	constructor() {
		this.panel = this.createDebugPanel();
	}

	/**
	 * Creates the panel and adds it to the page.
	 *
	 * @private
	 * @returns {HTMLDivElement} Panel element.
	 */
	createDebugPanel() {
		const panel = document.createElement("div");

		panel.id = "debug-panel";
		panel.style.cssText = `
            position: fixed;
            top: 0px;
            left: 0px;
            background-color: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 10px;
            font-family: monospace;
            font-size: 12px;
            max-height: 90vh;
            overflow-y: auto;
            z-index: 1000;
        `;
		panel.hidden = true;
		document.body.appendChild(panel);

		return panel;
	}

	/**
	 * Starts showing a group of values under a heading.
	 *
	 * @param {string} name Heading for the group.
	 * @param {Record<string, DebugValue>} object Values or value readers by label.
	 * @returns {void}
	 */
	watch(name, object) {
		this.watchedObjects[name] = object;
	}

	/**
	 * Stops showing a group of values.
	 *
	 * @param {string} name Heading for the group.
	 * @returns {void}
	 */
	unwatch(name) {
		delete this.watchedObjects[name];
	}

	/**
	 * Whether the panel is showing.
	 *
	 * @returns {boolean} True while the panel is shown.
	 */
	get isVisible() {
		return !this.panel.hidden;
	}

	/**
	 * Shows or hides the panel.
	 *
	 * @param {boolean} isVisible Whether the panel should be shown.
	 * @returns {void}
	 */
	setVisible(isVisible) {
		this.panel.hidden = !isVisible;
	}

	/**
	 * Redraws the panel with the latest values. Skipped while hidden.
	 *
	 * @returns {void}
	 */
	update() {
		if (this.panel.hidden) {
			return;
		}

		let content = "";

		for (const [name, object] of Object.entries(this.watchedObjects)) {
			content += `<strong>${name}</strong><br>`;

			for (const [key, value] of Object.entries(object)) {
				const displayValue = typeof value === "function" ? value() : value;

				content += `${key}: ${this.formatValue(displayValue)}<br>`;
			}

			content += "<br>";
		}

		this.panel.innerHTML = content;
	}

	/**
	 * Rounds numbers to integers and leaves other values as-is.
	 *
	 * @private
	 * @param {unknown} value Value to format.
	 * @returns {string} Display text.
	 */
	formatValue(value) {
		if (typeof value === "number") {
			return String(Math.round(value));
		}

		return String(value);
	}
}
