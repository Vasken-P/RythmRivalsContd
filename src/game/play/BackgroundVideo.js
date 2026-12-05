/** Plays a muted background only while gameplay audio is running. */
export default class BackgroundVideo {
	/**
	 * @param {HTMLVideoElement} video Primary muted video.
	 * @param {HTMLVideoElement | null} [nextVideo] Second copy for crossfading.
	 * @param {number} [dim] Dark overlay opacity.
	 */
	constructor(video, nextVideo = null, dim = 0.6) {
		this.video = video;
		this.nextVideo = nextVideo;
		this.dim = dim;
		this.crossfading = false;
		this.nextPending = false;
		this.nextFailed = false;
		this.pending = false;
		this.failed = false;
		this.active = false;
		this.disposed = false;
		this.revision = 0;
		this.onError = () => {
			if (!this.failed && !this.disposed) {
				console.warn(
					"Could not load gameplay background video.",
					this.video.error,
				);
			}
			this.failed = true;
		};
		video.addEventListener("error", this.onError);
		this.onNextError = () => {
			if (!this.disposed && !this.nextFailed) {
				console.warn("Could not load crossfade video.", this.nextVideo?.error);
			}
			this.nextFailed = true;
		};
		nextVideo?.addEventListener("error", this.onNextError);
	}

	/** @param {boolean} playing Whether gameplay audio is running. @returns {void} */
	update(playing) {
		if (playing !== this.active) this.revision++;
		this.active = playing;
		if (!playing) {
			this.video.pause();
			this.nextVideo?.pause();
		} else if (
			this.video.paused &&
			!this.pending &&
			!this.failed &&
			!(this.crossfading && this.video.ended)
		) {
			this.pending = true;
			const revision = this.revision;
			void this.video
				.play()
				.catch((error) => {
					if (this.active && !this.disposed && revision === this.revision) {
						this.failed = true;
						console.warn("Could not play gameplay background video:", error);
					}
				})
				.finally(() => {
					this.pending = false;
				});
		}
		const next = this.nextVideo;
		if (!next || this.failed || this.nextFailed) return;
		if (
			playing &&
			!this.crossfading &&
			next.readyState >= 2 &&
			Number.isFinite(this.video.duration) &&
			this.video.currentTime >= this.video.duration - 1
		) {
			this.crossfading = true;
		}
		if (playing && this.crossfading && next.paused && !this.nextPending) {
			this.nextPending = true;
			const revision = this.revision;
			void next
				.play()
				.catch((error) => {
					if (this.active && !this.disposed && revision === this.revision) {
						this.nextFailed = true;
						console.warn("Could not play crossfade video:", error);
					}
				})
				.finally(() => {
					this.nextPending = false;
				});
		}
		if (playing && this.crossfading && !next.paused && next.currentTime >= 1) {
			this.video.pause();
			this.video.currentTime = 0;
			this.video.removeEventListener("error", this.onError);
			next.removeEventListener("error", this.onNextError);
			const old = this.video;
			this.video = next;
			this.nextVideo = old;
			this.video.addEventListener("error", this.onError);
			this.nextVideo.addEventListener("error", this.onNextError);
			this.crossfading = false;
		}
	}

	/**
	 * Draw a centered, cropped frame and darken it for legible game elements.
	 * @param {CanvasRenderingContext2D} context Canvas context.
	 * @param {number} width Canvas width.
	 * @param {number} height Canvas height.
	 * @returns {void}
	 */
	render(context, width, height) {
		if (
			this.video.readyState < 2 ||
			!this.video.videoWidth ||
			!this.video.videoHeight
		)
			return;
		const scale = Math.max(
			width / this.video.videoWidth,
			height / this.video.videoHeight,
		);
		const pixelArt = context.imageSmoothingEnabled === false;
		/** @param {number} value Coordinate to align. @returns {number} */
		const align = (value) => (pixelArt ? Math.round(value) : value);
		const videoWidth = pixelArt
			? Math.ceil(this.video.videoWidth * scale)
			: this.video.videoWidth * scale;
		const videoHeight = pixelArt
			? Math.ceil(this.video.videoHeight * scale)
			: this.video.videoHeight * scale;
		context.drawImage(
			this.video,
			align((width - videoWidth) / 2),
			align((height - videoHeight) / 2),
			videoWidth,
			videoHeight,
		);
		const next = this.nextVideo;
		if (
			this.crossfading &&
			next &&
			next.readyState >= 2 &&
			next.currentTime > 0
		) {
			const nextScale = Math.max(
				width / next.videoWidth,
				height / next.videoHeight,
			);
			const nextWidth = pixelArt
				? Math.ceil(next.videoWidth * nextScale)
				: next.videoWidth * nextScale;
			const nextHeight = pixelArt
				? Math.ceil(next.videoHeight * nextScale)
				: next.videoHeight * nextScale;
			context.save();
			context.globalAlpha = Math.min(1, next.currentTime);
			context.drawImage(
				next,
				align((width - nextWidth) / 2),
				align((height - nextHeight) / 2),
				nextWidth,
				nextHeight,
			);
			context.restore();
		}
		context.fillStyle = `rgba(0, 0, 0, ${this.dim})`;
		context.fillRect(0, 0, width, height);
	}

	/** @returns {void} Stop playback and release the media resource. */
	dispose() {
		this.disposed = true;
		this.active = false;
		this.video.removeEventListener("error", this.onError);
		this.video.pause();
		this.video.removeAttribute("src");
		this.video.load();
		if (this.nextVideo) {
			this.nextVideo.removeEventListener("error", this.onNextError);
			this.nextVideo.pause();
			this.nextVideo.removeAttribute("src");
			this.nextVideo.load();
		}
	}
}
