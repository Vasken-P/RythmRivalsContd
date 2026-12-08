/**
 * Play a short synthesized click without affecting the song transport.
 * @param {GainNode} output Shared game audio output.
 * @param {"perfect" | "good"} judgement Timing judgement.
 * @returns {void}
 */
export function playHitSound(output, judgement) {
	const context = output.context;
	const now = context.currentTime;
	const oscillator = context.createOscillator();
	const gain = context.createGain();
	oscillator.type = "triangle";
	oscillator.frequency.setValueAtTime(
		judgement === "perfect" ? 1200 : 850,
		now,
	);
	oscillator.frequency.exponentialRampToValueAtTime(500, now + 0.035);
	gain.gain.setValueAtTime(0.0001, now);
	gain.gain.exponentialRampToValueAtTime(0.035, now + 0.002);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
	oscillator.connect(gain);
	gain.connect(output);
	oscillator.onended = () => {
		oscillator.disconnect();
		gain.disconnect();
	};
	oscillator.start(now);
	oscillator.stop(now + 0.04);
}
