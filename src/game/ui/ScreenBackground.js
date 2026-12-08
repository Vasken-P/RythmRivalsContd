import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../config.js";
import { ImageName } from "../../enums.js";

/**
 * Synchronize the CSS backdrop with a loaded screen image.
 * @param {HTMLImageElement | null} image Screen image, or null for the gradient.
 * @returns {void}
 */
export function setBackdropImage(image) {
	const backdrop = document.getElementById("backdrop");
	if (!backdrop) throw new Error("Missing page backdrop element.");
	const source = image?.complete && image.naturalWidth ? image.currentSrc : "";
	if (backdrop.dataset.source === source) return;
	backdrop.dataset.source = source;
	backdrop.style.backgroundImage = source
		? `url(${JSON.stringify(source)})`
		: "";
}

/**
 * Draw a gentle sun glow and reflection over the scenery, before the UI.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {import("../../../lib/Images.js").default} images Loaded image service.
 * @param {number} time Elapsed seconds.
 * @returns {void}
 */
export function renderSunlight(context, images, time) {
	const glow = images.get(ImageName.SunGlow)?.image;
	if (!glow?.complete || !glow.naturalWidth || !glow.naturalHeight) return;
	context.save();
	context.filter = "sepia(100%)";
	context.globalAlpha = 0.32 + Math.sin(time * 0.4) * 0.04;
	context.drawImage(glow, 408, -64);
	context.globalAlpha = 0.12;
	context.drawImage(glow, 430, 225);
	context.restore();
}

/**
 * Draw native-size parallax layers without smoothing their pixel art.
 * @param {CanvasRenderingContext2D} context Canvas context.
 * @param {import("../../../lib/Images.js").default} images Loaded image service.
 * @param {string} name Registered image name.
 * @param {number} time Elapsed seconds.
 * @param {boolean} [camera] Use a wider, depth-dependent camera pan for gameplay.
 * @returns {void}
 */
export function renderScreenBackground(
	context,
	images,
	name,
	time,
	camera = false,
) {
	const beach = name === ImageName.Menu || name === ImageName.Options;
	const clouds = name === ImageName.SettingsScene;
	const island = name === ImageName.Multiplayer;
	/** @type {{name: string, speed: number, top?: number}[]} */
	const layers = beach
		? [
				{ name: ImageName.BeachSky, speed: 0 },
				{ name: ImageName.BeachClouds, speed: 0.12, top: 0 },
				{ name: ImageName.BeachWater, speed: 0.2 },
				{ name: ImageName.BeachPalm, speed: 0 },
			]
		: clouds
			? [
					{ name: ImageName.CloudSky, speed: 0 },
					{ name: ImageName.CloudFar, speed: 0.12, top: 0 },
					{ name: ImageName.CloudNear, speed: 0.2, top: 0 },
				]
			: island
				? [
						{ name: ImageName.IslandSky, speed: 0 },
						{ name: ImageName.IslandClouds, speed: 0.12, top: 0 },
						{ name: ImageName.IslandFar, speed: 0.16 },
						{ name: ImageName.IslandNear, speed: 0.2 },
					]
				: [
						{ name: ImageName.OceanSky, speed: 0 },
						{ name: ImageName.OceanClouds, speed: 0.12, top: 0 },
						{ name: ImageName.OceanCloudsNear, speed: 0.2, top: 0 },
						{ name: ImageName.OceanShore, speed: 0 },
					];
	const sky = images.get(layers[0].name)?.image;
	setBackdropImage(sky ?? null);
	context.fillStyle = beach || clouds ? "#99cfd6" : "#64a4ec";
	context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
	context.save();
	context.imageSmoothingEnabled = false;
	for (const [
		depth,
		{ name: layer, speed, top: layerTop },
	] of layers.entries()) {
		const image = images.get(layer)?.image;
		if (!image?.complete || !image.naturalWidth || !image.naturalHeight)
			continue;
		const width = image.naturalWidth;
		const motion = camera
			? Math.sin(time * 0.22) * [0, 8, 16, 28][depth]
			: Math.sin(time * speed) * 4;
		const left = Math.round((CANVAS_WIDTH - width) / 2 + motion);
		const top = layerTop ?? CANVAS_HEIGHT - image.naturalHeight;
		for (let tile = -1; tile <= 1; tile++) {
			const x = left + tile * width;
			context.save();
			if ((tile !== 0) !== (layer === ImageName.BeachPalm)) {
				context.translate(x + width, top);
				context.scale(-1, 1);
				context.drawImage(image, 0, 0);
			} else {
				context.drawImage(image, x, top);
			}
			context.restore();
		}
	}
	context.restore();
}
