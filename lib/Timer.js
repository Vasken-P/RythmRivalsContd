import { Easing } from "./Easing.js";

/** @typedef {(time?: number) => void} TimerAction */
/** @typedef {(t: number, b: number, c: number, d: number) => number} EasingFunction */
/** @typedef {{ easing?: EasingFunction; callback?: () => void }} TimerOptions */

/** Runs work over time; Timer updates every task once per frame. */
class Task {
	intervalTimer = 0;
	totalTime = 0;
	isDone = false;

	/**
	 * Creates a scheduled task.
	 *
	 * @param {TimerAction} action Work to run at each interval or frame.
	 * @param {number} interval Seconds between action calls; zero runs every frame.
	 * @param {number} [duration=0] Total lifetime in seconds; zero runs indefinitely.
	 * @param {() => void} [callback] Work to run after the duration elapses.
	 */
	constructor(action, interval, duration = 0, callback = () => {}) {
		this.action = action;
		this.interval = interval;
		this.duration = duration;
		this.callback = callback;
	}

	/** Cancels this task without invoking its completion callback.
	 * @returns {void}
	 */
	cancel() {
		this.isDone = true;
	}

	/**
	 * Advance this task and mark it done when its duration has elapsed.
	 *
	 * @param {number} dt Elapsed seconds since the previous frame.
	 * @returns {void}
	 */
	update(dt) {
		// The final action runs before completion so tweens reach their target.
		// A duration of zero leaves a task active until it is cancelled.
		this.intervalTimer += dt;
		this.totalTime += dt;

		if (this.interval === 0) {
			this.action(this.totalTime);
		} else if (this.intervalTimer >= this.interval) {
			this.action();
			this.intervalTimer = 0;
		}

		if (this.duration !== 0 && this.totalTime >= this.duration) {
			this.callback();
			this.isDone = true;
		}
	}
}

/** Schedules repeated actions and property tweens for the game loop. */
export default class Timer {
	/** @type {Task[]} */
	tasks = [];

	/**
	 * Update all scheduled tasks for one frame.
	 *
	 * @param {number} dt Elapsed seconds since the previous frame.
	 * @returns {void}
	 */
	update(dt) {
		this.removeFinishedTasks();
		this.updateTasks(dt);
	}

	/**
	 * Run an action repeatedly. An interval of zero runs once per frame.
	 *
	 * @param {number} interval Seconds between action calls.
	 * @param {TimerAction} action Work to run at each interval.
	 * @returns {TimerHandle} Handle that stops the repeated action.
	 */
	every(interval, action) {
		// Long frames run at most one action; missed intervals are not replayed.
		return this._addTask(action, interval);
	}

	/**
	 * Run an action once after a delay.
	 *
	 * @param {number} duration Seconds to wait before running the action.
	 * @param {() => void} action Work to run after the delay.
	 * @returns {TimerHandle} Handle that cancels the delayed action.
	 */
	after(duration, action) {
		// A task whose duration is zero never finishes, so a zero delay waits
		// the shortest possible time instead: the action runs on the next update.
		const delay = Math.max(duration, Number.EPSILON);

		return this._addTask(() => {}, delay, delay, action);
	}

	/**
	 * Add a task with the timing details needed internally by tweens and delays.
	 *
	 * @private
	 * @param {TimerAction} action Work to run at each interval or frame.
	 * @param {number} interval Seconds between action calls; zero runs every frame.
	 * @param {number} [duration=0] Total lifetime in seconds; zero runs indefinitely.
	 * @param {() => void} [callback] Work to run after the duration elapses.
	 * @returns {TimerHandle} Scheduled task.
	 */
	_addTask(action, interval, duration = 0, callback = () => {}) {
		const task = new Task(action, interval, duration, callback);
		this.tasks.push(task);
		return task;
	}

	/**
	 * Update every active task.
	 *
	 * @private
	 * @param {number} dt Elapsed seconds since the previous frame.
	 * @returns {void}
	 */
	updateTasks(dt) {
		this.tasks.forEach((task) => {
			task.update(dt);
		});
	}

	/**
	 * Remove tasks whose durations have elapsed.
	 *
	 * @private
	 * @returns {void}
	 */
	removeFinishedTasks() {
		this.tasks = this.tasks.filter((task) => !task.isDone);
	}

	/**
	 * Stop every active task.
	 *
	 * @returns {void}
	 */
	cancelAll() {
		this.tasks = [];
	}

	/**
	 * Change one or more numeric properties smoothly over a duration. For example,
	 * tween(tile, { y: 96 }, 0.25) moves tile.y from its current value to 96 in
	 * one quarter of a second. The task runs every frame in the background; use
	 * tweenAsync() instead when later code must wait for the movement to finish.
	 *
	 * @template {object} T
	 * @template {keyof T} K
	 * @param {T} object Object whose numeric properties will change.
	 * @param {Partial<Record<K, number>>} parameters Destination values by property name.
	 * @param {number} duration Tween duration in seconds.
	 * @param {TimerOptions} [options={}] Optional easing curve and completion callback.
	 * @returns {TimerHandle} Handle that cancels the tween.
	 * @example
	 * timer.tween(tile, { y: 96 }, 0.25);
	 */
	tween(object, parameters, duration, options) {
		const { easing = Easing.linear, callback = () => {} } = options ?? {};

		return this._startTween(object, parameters, duration, easing, callback);
	}

	/**
	 * Create a tween task and optionally run work when it completes.
	 *
	 * @private
	 * @template {object} T
	 * @template {keyof T} K
	 * @param {T} object Object whose numeric properties will change.
	 * @param {Partial<Record<K, number>>} parameters Destination values by property name.
	 * @param {number} duration Tween duration in seconds.
	 * @param {EasingFunction} easing Curve used to interpolate values.
	 * @param {() => void} callback Work to run when the tween completes.
	 * @returns {TimerHandle} Tween task.
	 */
	_startTween(object, parameters, duration, easing, callback) {
		// Read once so each frame uses one fixed start value. Direct reads also
		// support inherited accessors such as PlayState.score.
		const keys = getKeys(parameters);
		const startingValues = getStartingValues(object, keys);

		return this._addTask(
			(elapsedTime = 0) => {
				// This callback runs once per frame. Each frame replaces the property's
				// current value with the value appropriate for elapsedTime.
				for (const key of keys) {
					const startValue = startingValues.get(key);
					const endValue = parameters[key];

					if (typeof startValue !== "number" || typeof endValue !== "number") {
						throw new Error("Tween properties must be numeric.");
					}

					object[key] = getTweenValue(
						startValue,
						endValue,
						elapsedTime,
						duration,
						easing,
					);
				}
			},
			0,
			duration,
			callback,
		);
	}

	/**
	 * Start a tween and resolve once it reaches its destination.
	 *
	 * @template {object} T
	 * @template {keyof T} K
	 * @param {T} object Object whose numeric properties will change.
	 * @param {Partial<Record<K, number>>} parameters Destination values by property name.
	 * @param {number} duration Tween duration in seconds.
	 * @param {EasingFunction} [easing=Easing.linear] Curve used to interpolate values.
	 * @returns {Promise<void>} A promise that resolves after the tween completes.
	 */
	tweenAsync(object, parameters, duration, easing = Easing.linear) {
		// Awaiting this pauses only the caller's async function, never the game loop.
		return new Promise((resolve) =>
			this.tween(object, parameters, duration, { easing, callback: resolve }),
		);
	}

	/**
	 * Resolve after a delay without changing any properties.
	 *
	 * @param {number} duration Seconds to wait.
	 * @returns {Promise<void>} Promise that resolves after the delay.
	 */
	delay(duration) {
		// Awaiting a delay also leaves rendering and other timer tasks running.
		return new Promise((resolve) => this.after(duration, resolve));
	}
}

// JSDoc typing helpers. These assertions work around TypeScript's inability to
// infer dynamic object keys in JavaScript; they do not affect runtime behavior.

/**
 * Get an object's own enumerable string keys with their compile-time key type.
 *
 * @template {object} T
 * @param {T} object Object whose keys to retrieve.
 * @returns {(keyof T)[]} The object's enumerable keys.
 */
function getKeys(object) {
	return /** @type {(keyof T)[]} */ (Object.keys(object));
}

/**
 * Capture the current values of properties selected for a tween.
 *
 * Reading directly from the object includes inherited getter/setter
 * properties which object spread would omit.
 *
 * @template {object} T
 * @template {keyof T} K
 * @param {T} object Object that owns or inherits the properties.
 * @param {K[]} keys Properties whose starting values to capture.
 * @returns {Map<K, T[K]>} Starting values by property key.
 */
function getStartingValues(object, keys) {
	/** @type {Map<K, T[K]>} */
	const startingValues = new Map();
	keys.forEach((key) => {
		startingValues.set(key, object[key]);
	});
	return startingValues;
}

/**
 * Convert elapsed time into one interpolated value between start and end.
 *
 * @template {object} T
 * @template {keyof T} K
 * @param {number} start Starting value.
 * @param {number} end Destination value.
 * @param {number} elapsed Elapsed tween time in seconds.
 * @param {number} duration Total tween duration in seconds.
 * @param {EasingFunction} easing Curve used to interpolate values.
 * @returns {T[K]} The interpolated value.
 */
function getTweenValue(start, end, elapsed, duration, easing) {
	// Animation frames rarely land exactly on the final time. Clamping means
	// a 0.25-second tween still receives exactly 0.25 at its last frame.
	const clampedElapsed = Math.min(elapsed, duration);

	// Easing functions use a starting value plus the total amount to change:
	// moving from 0 to 96 has a change of 96; moving from 96 to 0 has -96.
	const change = end - start;

	return /** @type {T[K]} */ (easing(clampedElapsed, start, change, duration));
}
