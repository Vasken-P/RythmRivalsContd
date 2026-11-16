/**
 * Stores each loaded font by name.
 */
export default class Fonts {
	/**
	 * @type {Record<string, FontFace>}
	 * @readonly
	 */
	fonts = {};

	/**
	 * @param {readonly FontDefinition[]} fontDefinitions
	 * @returns {void}
	 */
	load(fontDefinitions) {
		for (const definition of fontDefinitions) {
			const font = new FontFace(definition.name, `url(${definition.path})`);
			this.fonts[definition.name] = font;
			void font.load().then((loadedFont) => document.fonts.add(loadedFont));
		}
	}

	/**
	 * @param {string} name
	 * @returns {FontFace | undefined}
	 */
	get(name) {
		return this.fonts[name];
	}
}
