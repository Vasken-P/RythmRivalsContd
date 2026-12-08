export default class Canvas {
	/**
	 * @type {HTMLCanvasElement}
	 * @readonly
	 */
	element;

	/**
	 * @type {CanvasRenderingContext2D}
	 * @readonly
	 */
	context;

	/**
	 * @type {boolean}
	 * @readonly
	 */
	pixelArt;

	/**
	 * @param {number} width
	 * @param {number} height
	 * @param {CanvasOptions} [options]
	 */
	constructor(width, height, options = {}) {
		// width and height are the fixed logical game resolution, not CSS pixels.
		this.width = width;
		this.height = height;
		this.pixelArt = options.pixelArt ?? false;
		this.element = document.createElement("canvas");
		const context = this.element.getContext("2d");

		if (!context) {
			throw new Error("Could not create 2D canvas context.");
		}

		this.context = context;
		this.element.width = width;
		this.element.height = height;
		this.element.setAttribute("tabindex", "1");
		this.element.style.outline = "none";

		if (this.pixelArt) {
			this.element.style.imageRendering = "pixelated";
			this.context.imageSmoothingEnabled = false;
		}

		document.body.appendChild(this.element);
		window.addEventListener("resize", () => this.updateSize());
		document.addEventListener("fullscreenchange", () => this.updateSize());
		this.updateSize();
		this.focus();
	}

	/**
	 * @returns {void}
	 */
	focus() {
		this.element.focus();
	}

	/**
	 * @private
	 * @returns {void}
	 */
	updateSize() {
		if (this.pixelArt) {
			this.updatePixelArtSize();

			return;
		}

		// Smooth art scales to any size, so only the display size changes. Input
		// and Matter's Mouse both convert browser pixels back to logical pixels
		// through the element's displayed size.
		const scale = Math.min(
			window.innerWidth / this.width,
			window.innerHeight / this.height,
		);

		this.element.style.width = `${this.width * scale}px`;
		this.element.style.height = `${this.height * scale}px`;
	}

	/**
	 * @private
	 * @returns {void}
	 */
	updatePixelArtSize() {
		// Scale by whole device pixels while keeping the backing canvas native.
		const ratio = window.devicePixelRatio || 1;
		const scale = Math.max(
			1,
			Math.floor(
				Math.min(
					(window.innerWidth * ratio) / this.width,
					(window.innerHeight * ratio) / this.height,
				),
			),
		);

		const width = (this.width * scale) / ratio;
		const height = (this.height * scale) / ratio;
		this.element.style.width = `${width}px`;
		this.element.style.height = `${height}px`;
		const left = (window.innerWidth - width) / 2;
		const top = (window.innerHeight - height) / 2;
		this.element.style.transform = `translate(${(Math.round(left * ratio) - left * ratio) / ratio}px, ${(Math.round(top * ratio) - top * ratio) / ratio}px)`;
		this.context.imageSmoothingEnabled = false;

	}
}
