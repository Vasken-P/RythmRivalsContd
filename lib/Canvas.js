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
		// Resize the display while preserving the logical coordinate system.
		// Fractional canvas transforms put tile edges between physical pixels,
		// which creates visible seams even when image smoothing is disabled. The
		// scale counts physical pixels, so a Retina display gets half steps.
		const { devicePixelRatio } = window;
		const scale = Math.max(
			1,
			Math.floor(
				Math.min(
					(window.innerWidth * devicePixelRatio) / this.width,
					(window.innerHeight * devicePixelRatio) / this.height,
				),
			),
		);

		this.element.width = this.width * scale;
		this.element.height = this.height * scale;
		this.element.style.width = `${this.element.width / devicePixelRatio}px`;
		this.element.style.height = `${this.element.height / devicePixelRatio}px`;
		this.context.imageSmoothingEnabled = false;

		// Input measures the canvas on screen, so it needs no change here.
		this.context.setTransform(scale, 0, 0, scale, 0, 0);
	}
}
