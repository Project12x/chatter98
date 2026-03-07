// battle/battlePasswords.js
// Encode/decode character state as Base64 password strings.
// Faithful to original FFE approach: all character data in a shareable string.

'use strict';

const { CHARACTER_TYPES, ITEMS, WEAPONS, HELMETS, ARMOR, SHIELDS, RELICS } = require('./battleData');

// Build lookup tables for compact encoding
const TYPE_KEYS = Object.keys(CHARACTER_TYPES);
const ITEM_KEYS = Object.keys(ITEMS);
const WEAPON_KEYS = Object.keys(WEAPONS);
const HELMET_KEYS = Object.keys(HELMETS);
const ARMOR_KEYS = Object.keys(ARMOR);
const SHIELD_KEYS = Object.keys(SHIELDS);
const RELIC_KEYS = Object.keys(RELICS);

function indexOrZero(arr, val) {
  const i = arr.indexOf(val);
  return i === -1 ? 0 : i + 1; // 0 = none/null
}

function valOrNull(arr, idx) {
  if (idx <= 0 || idx > arr.length) return null;
  return arr[idx - 1];
}

// ---------------------------------------------------------------------------
// Encode character -> password string
// ---------------------------------------------------------------------------

function encode(char) {
  const data = [
    indexOrZero(TYPE_KEYS, char.typeName),
    char.level,
    char.exp,
    char.gold,
    char.maxHp,
    char.maxMp,
    // Equipment indices
    indexOrZero(WEAPON_KEYS, char.equipment.weapon),
    indexOrZero(SHIELD_KEYS, char.equipment.shield),
    indexOrZero(HELMET_KEYS, char.equipment.helmet),
    indexOrZero(ARMOR_KEYS, char.equipment.armor),
    indexOrZero(RELIC_KEYS, char.equipment.relic1),
    indexOrZero(RELIC_KEYS, char.equipment.relic2),
    // Items (4 slots, pad with 0)
    indexOrZero(ITEM_KEYS, char.items[0] || null),
    indexOrZero(ITEM_KEYS, char.items[1] || null),
    indexOrZero(ITEM_KEYS, char.items[2] || null),
    indexOrZero(ITEM_KEYS, char.items[3] || null)
  ];

  // Simple checksum
  const sum = data.reduce((a, b) => a + b, 0);
  data.push(sum % 256);

  const json = JSON.stringify(data);
  return Buffer.from(json).toString('base64');
}

// ---------------------------------------------------------------------------
// Decode password string -> partial character data
// ---------------------------------------------------------------------------

function decode(password) {
  try {
    const json = Buffer.from(password, 'base64').toString('utf8');
    const data = JSON.parse(json);

    if (!Array.isArray(data) || data.length < 17) return null;

    // Verify checksum
    const stored = data[data.length - 1];
    const sum = data.slice(0, -1).reduce((a, b) => a + b, 0);
    if (sum % 256 !== stored) return null;

    const typeName = valOrNull(TYPE_KEYS, data[0]);
    if (!typeName) return null;

    return {
      typeName,
      level: data[1],
      exp: data[2],
      gold: data[3],
      maxHp: data[4],
      maxMp: data[5],
      equipment: {
        weapon: valOrNull(WEAPON_KEYS, data[6]),
        shield: valOrNull(SHIELD_KEYS, data[7]),
        helmet: valOrNull(HELMET_KEYS, data[8]),
        armor: valOrNull(ARMOR_KEYS, data[9]),
        relic1: valOrNull(RELIC_KEYS, data[10]),
        relic2: valOrNull(RELIC_KEYS, data[11])
      },
      items: [
        valOrNull(ITEM_KEYS, data[12]),
        valOrNull(ITEM_KEYS, data[13]),
        valOrNull(ITEM_KEYS, data[14]),
        valOrNull(ITEM_KEYS, data[15])
      ].filter(Boolean)
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Apply decoded data to a character object
// ---------------------------------------------------------------------------

function applyPassword(char, decoded) {
  char.level = decoded.level;
  char.exp = decoded.exp;
  char.gold = decoded.gold;
  char.equipment = { ...decoded.equipment };
  char.items = [...decoded.items];

  // Recalc stats from the battleEngine module (caller should do this)
  // We store maxHp/maxMp from password as a fallback
  char._savedMaxHp = decoded.maxHp;
  char._savedMaxMp = decoded.maxMp;
}

module.exports = { encode, decode, applyPassword };
