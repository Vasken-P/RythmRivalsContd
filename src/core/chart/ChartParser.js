// src/core/chart/ChartParser.js

import { Note } from "./Note.js";

export default class ChartParser {
  /**
   * Parses a .chart file and extracts note data for a specific difficulty
   * @param {string} chartText Raw .chart file content
   * @param {string} [difficulty="EasySingle"] Difficulty section to parse (EasySingle, MediumSingle, HardSingle, ExpertSingle)
   * @returns {ParsedChart}
   */
  static parse(chartText, difficulty = "EasySingle") {
    /** @type {ChartSections} */
    const sections = this.splitSections(chartText);

    /** @type {SongMetadata} */
    const metadata = this.parseSongMetadata(sections.Song);

    /** @type {{ bpm: number }} */
    const syncData = this.parseSyncTrack(sections.SyncTrack);

    /** @type {NoteEntry[]} */
    const chartNotes = this.parseNoteSection(sections[difficulty]);

    // Convert chart ticks to milliseconds
    const notes = this.ticksToNotes(chartNotes, syncData.bpm, metadata.resolution);

    /** @type {ParsedChart} */
    return {
      notes,
      metadata,
      bpm: syncData.bpm,
      resolution: metadata.resolution,
    };
  }

  /**
   * Splits .chart file into sections
   * @param {string} text Text of a section of the file
   * @returns {ChartSections} Parsed sections
   * 
   * @private
   */
  static splitSections(text) {
    const sections = {};
    const regex = /\[(\w+)\]\s*\{([\s\S]*?)\}/g;
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      sections[match[1]] = match[2];
    }
    
    return sections;
  }

  /**
   * Parses Song metadata section
   * @param {string} sectionText Raw Song section
   * @returns {SongMetadata}
   * @private
   */
  static parseSongMetadata(sectionText) {
    const result = {};
    if (!sectionText) return result;

    const lines = sectionText.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.includes('=')) continue;

      const [key, ...valueParts] = trimmed.split('=');
      const value = valueParts.join('=').trim();

      result[key.trim()] = value.replace(/^"|"$/g, '').trim();
    }

    result.resolution = parseInt(result.Resolution || 192, 10);
    return result;
  }

  /**
   * Parses SyncTrack to extract BPM
   * @param {string} sectionText Raw SyncTrack section
   * @returns {{ bpm: number }}
   * @private
   */
  static parseSyncTrack(sectionText) {
    if (!sectionText) return { bpm: 120 };

    const lines = sectionText.split('\n');
    for (const line of lines) {
      const match = line.match(/\s*0\s*=\s*B\s+(\d+)/);
      if (match) {
        const millibpm = parseInt(match[1]);
        return { bpm: millibpm / 1000 };
      }
    }

    return { bpm: 120 };
  }

  /**
   * Parses note data from a difficulty section
   * @param {string} sectionText Raw difficulty section (e.g., [EasySingle])
   * @returns {Array<{ tick: number, lane: number, duration: number }>}
   * @private
   */
  static parseNoteSection(sectionText) {
    const notes = [];
    if (!sectionText) return notes;

    const lines = sectionText.split('\n');
    for (const line of lines) {
      const match = line.match(/\s*(\d+)\s*=\s*N\s+(\d+)\s+(\d+)/);
      if (match) {
        const [, tick, lane, duration] = match;
        notes.push({
            new Note(parseInt(tick), parseInt(lane), parseInt(duration)),
        });
      }
    }

    return notes;
  }

  /**
   * Converts ticks to milliseconds using BPM and resolution
   * @param {Array<{ tick: number, lane: number, duration: number }>} chartNotes Parsed note data
   * @param {number} bpm Beats per minute
   * @param {number} resolution Ticks per beat
   * @returns {Note[]} Array of Note objects with strum times in milliseconds
   * @private
   */
  static ticksToNotes(chartNotes, bpm, resolution) {
    const notes = [];
    const msPerTick = (60000 / bpm) / resolution;

    for (const { tick, lane, duration } of chartNotes) {
      const strumTime = tick * msPerTick;
      notes.push(new Note(tick, lane, duration));
    }

    return notes.sort((a, b) => a.tick - b.tick);
  }
}
