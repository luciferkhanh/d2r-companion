'use strict';

/**
 * D2R HD ".sprite" (magic "SpA1"): 40-byte header — u32 width at 8, u32 height at 12,
 * u32 frame count at 20 — then width*height RGBA pixels (first frame).
 */
function decodeSprite(buf) {
  if (!buf || buf.length < 40 || buf.toString('latin1', 0, 4) !== 'SpA1') throw new Error('not a D2R sprite');
  const width = buf.readUInt32LE(8);
  const height = buf.readUInt32LE(12);
  const size = width * height * 4;
  if (!width || !height || buf.length < 40 + size) throw new Error('sprite data is cut short');
  return { width, height, data: buf.subarray(40, 40 + size) };
}

module.exports = { decodeSprite };
