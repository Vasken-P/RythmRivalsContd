export const DEFAULT_LANES = [
	"KeyQ",
	"KeyW",
	"KeyE",
	"KeyR",
	"KeyT",
	"KeyY",
	"KeyU",
	"KeyI",
];
const STORAGE_KEY = "rhythm-rivals-lanes";
/** @type {Record<string, string>} */
const SPECIAL_KEYS = {
	Space: "SPACE",
	ArrowUp: "UP",
	ArrowDown: "DOWN",
	ArrowLeft: "LEFT",
	ArrowRight: "RIGHT",
	Comma: ",",
	Period: ".",
	Slash: "/",
	Semicolon: ";",
	Quote: "QUOTE",
	Minus: "-",
	Equal: "=",
	BracketLeft: "LBRKT",
	BracketRight: "RBRKT",
	Backslash: "BSLSH",
	Backquote: "GRAVE",
	NumpadAdd: "NUM+",
	NumpadSubtract: "NUM-",
	NumpadMultiply: "NUM*",
	NumpadDivide: "NUM/",
	NumpadDecimal: "NUM.",
};

/** @param {string} code Physical keyboard code. @returns {boolean} Whether the key can be used for a lane. */
export function isLaneKey(code) {
	return (
		code !== "KeyP" &&
		code !== "KeyF" &&
		(/^(Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(code) ||
			Object.hasOwn(SPECIAL_KEYS, code))
	);
}

/** @param {string} code Physical keyboard code. @returns {string} Compact label. */
export function laneLabel(code) {
	if (code.startsWith("Key")) return code.slice(3);
	if (code.startsWith("Digit")) return code.slice(5);
	if (/^Numpad[0-9]$/.test(code)) return `NUM${code.slice(6)}`;
	return SPECIAL_KEYS[code] ?? code;
}

/** @type {string[] | null} */
let bindings = null;

/** @returns {string[]} Current lane bindings. */
export function getLaneBindings() {
	if (bindings) return [...bindings];
	try {
		const stored =
			typeof localStorage === "undefined"
				? null
				: localStorage.getItem(STORAGE_KEY);
		if (stored) {
			const parsed = JSON.parse(stored);
			if (
				Array.isArray(parsed) &&
				parsed.length === DEFAULT_LANES.length &&
				parsed.every((code) => typeof code === "string" && isLaneKey(code)) &&
				new Set(parsed).size === parsed.length
			)
				bindings = parsed;
			else console.warn("Ignoring invalid saved lane bindings.");
		}
	} catch (error) {
		console.warn("Could not load lane bindings:", error);
	}
	bindings ??= [...DEFAULT_LANES];
	return [...bindings];
}

/** @param {number} lane Lane index. @param {string} code New physical key. @returns {boolean} Whether the binding was saved. */
export function setLaneBinding(lane, code) {
	if (
		!Number.isInteger(lane) ||
		lane < 0 ||
		lane >= DEFAULT_LANES.length ||
		!isLaneKey(code)
	) {
		throw new Error("Invalid lane binding.");
	}
	const next = getLaneBindings();
	const other = next.indexOf(code);
	if (other >= 0) next[other] = next[lane];
	next[lane] = code;
	bindings = next;
	try {
		if (typeof localStorage === "undefined")
			throw new Error("Local storage unavailable.");
		localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
		return true;
	} catch (error) {
		console.warn("Could not save lane bindings:", error);
		return false;
	}
}
