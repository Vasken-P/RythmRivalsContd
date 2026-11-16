// https://youtu.be/zIl5Q-dThi8?list=PL7wAPgl1JVvVJabcmRyEwg8k9rFxCRU9x

export const Easing = {
	/**
	 * Interpolates at a constant rate with no easing.
	 *
	 * @param {number} t Current elapsed time.
	 * @param {number} b Starting value.
	 * @param {number} c Total change in value.
	 * @param {number} d Total duration, in the same unit as `t`.
	 * @returns {number} The interpolated value.
	 */
	linear: (t, b, c, d) => {
		return (c * t) / d + b;
	},

	/**
	 * Accelerates from zero velocity using a quadratic curve.
	 *
	 * @param {number} t Current elapsed time.
	 * @param {number} b Starting value.
	 * @param {number} c Total change in value.
	 * @param {number} d Total duration, in the same unit as `t`.
	 * @returns {number} The interpolated value.
	 * @see https://easings.net/#easeInQuad
	 */
	easeInQuad: (t, b, c, d) => {
		const normalizedTime = t / d;
		return c * normalizedTime * normalizedTime + b;
	},

	/**
	 * Decelerates to zero velocity using a quadratic curve.
	 *
	 * @param {number} t Current elapsed time.
	 * @param {number} b Starting value.
	 * @param {number} c Total change in value.
	 * @param {number} d Total duration, in the same unit as `t`.
	 * @returns {number} The interpolated value.
	 * @see https://easings.net/#easeOutQuad
	 */
	easeOutQuad: (t, b, c, d) => {
		const normalizedTime = t / d;
		return -c * normalizedTime * (normalizedTime - 2) + b;
	},

	/**
	 * Accelerates until halfway through the duration, then decelerates.
	 *
	 * @param {number} t Current elapsed time.
	 * @param {number} b Starting value.
	 * @param {number} c Total change in value.
	 * @param {number} d Total duration, in the same unit as `t`.
	 * @returns {number} The interpolated value.
	 * @see https://easings.net/#easeInOutQuad
	 */
	easeInOutQuad: (t, b, c, d) => {
		const normalizedTime = t / (d / 2);
		if (normalizedTime < 1) {
			return (c / 2) * normalizedTime * normalizedTime + b;
		}
		const adjustedTime = normalizedTime - 1;
		return (-c / 2) * (adjustedTime * (adjustedTime - 2) - 1) + b;
	},

	/**
	 * Overshoots the start and end values before settling at the final value.
	 *
	 * @param {number} t Current elapsed time.
	 * @param {number} b Starting value.
	 * @param {number} c Total change in value.
	 * @param {number} d Total duration, in the same unit as `t`.
	 * @param {number} [s=1.70158] Overshoot strength.
	 * @returns {number} The interpolated value.
	 * @see https://easings.net/#easeInOutBack
	 */
	easeInOutBack: (t, b, c, d, s = 1.70158) => {
		const normalizedTime = t / (d / 2);
		const adjustedOvershoot = s * 1.525;
		if (normalizedTime < 1) {
			return (
				(c / 2) *
					(normalizedTime *
						normalizedTime *
						((adjustedOvershoot + 1) * normalizedTime - adjustedOvershoot)) +
				b
			);
		}
		const adjustedTime = normalizedTime - 2;
		return (
			(c / 2) *
				(adjustedTime *
					adjustedTime *
					((adjustedOvershoot + 1) * adjustedTime + adjustedOvershoot) +
					2) +
			b
		);
	},
};
