// battle/battleData.js
// Static game data extracted from FF.EXE binary + oocities.org/ffextreme website.
// Phase B: All 12 characters, 51 spells, 22 items, full equipment.

'use strict';

// ---------------------------------------------------------------------------
// Character Types (all 12)
// ---------------------------------------------------------------------------
// Base stats at Level 1. Growth rates are per-level multipliers.

const CHARACTER_TYPES = {
  terra: {
    name: 'Terra',
    className: 'Magic Warrior',
    special: 'morph',
    specialCmd: '/morph',
    baseStats: {
      hp: 50, mp: 30, bpower: 12, mpower: 16,
      defense: 10, mdefense: 14, speed: 8, evade: 5, mblock: 8
    },
    growth: {
      hp: 18, mp: 8, bpower: 1.5, mpower: 2.0,
      defense: 1.2, mdefense: 1.5, speed: 0.8
    },
    description: 'Half-esper with natural magic. Morph doubles battle and magic power.'
  },
  locke: {
    name: 'Locke',
    className: 'Treasure Hunter',
    special: 'steal',
    specialCmd: '/steal-(target)',
    baseStats: {
      hp: 48, mp: 18, bpower: 14, mpower: 10,
      defense: 11, mdefense: 8, speed: 12, evade: 10, mblock: 4
    },
    growth: {
      hp: 16, mp: 5, bpower: 1.8, mpower: 1.2,
      defense: 1.3, mdefense: 1.0, speed: 1.2
    },
    description: 'Fast treasure hunter. Steal items from enemies.'
  },
  edgar: {
    name: 'Edgar',
    className: 'Engineer',
    special: 'tools',
    specialCmd: '/tools-(target)-(toolname)',
    baseStats: {
      hp: 55, mp: 16, bpower: 15, mpower: 8,
      defense: 14, mdefense: 6, speed: 7, evade: 4, mblock: 3
    },
    growth: {
      hp: 20, mp: 4, bpower: 2.0, mpower: 1.0,
      defense: 1.6, mdefense: 0.8, speed: 0.7
    },
    tools: ['AutoCrossbow', 'Drill', 'Chainsaw', 'Flash', 'BioBlaster', 'NoiseBlaster', 'Debilitator'],
    description: 'King of Figaro. Tools bypass defense and hit hard.'
  },
  sabin: {
    name: 'Sabin',
    className: 'Black Belt',
    special: 'blitz',
    specialCmd: '/blitz-(target)-(blitzname)',
    baseStats: {
      hp: 58, mp: 12, bpower: 18, mpower: 7,
      defense: 12, mdefense: 7, speed: 9, evade: 6, mblock: 3
    },
    growth: {
      hp: 22, mp: 3, bpower: 2.2, mpower: 0.8,
      defense: 1.4, mdefense: 0.9, speed: 0.9
    },
    blitzes: ['Pummel', 'AuraBolt', 'Suplex', 'FireDance', 'Mantra', 'AirBlade', 'Spiraler', 'BumRush'],
    description: 'Martial arts master. Blitzes are powerful special attacks.'
  },
  celes: {
    name: 'Celes',
    className: 'Rune Knight',
    special: 'runic',
    specialCmd: '/runic',
    baseStats: {
      hp: 50, mp: 28, bpower: 13, mpower: 15,
      defense: 12, mdefense: 13, speed: 8, evade: 5, mblock: 7
    },
    growth: {
      hp: 17, mp: 7, bpower: 1.6, mpower: 1.8,
      defense: 1.3, mdefense: 1.4, speed: 0.8
    },
    description: 'Former general. Runic absorbs the next spell cast as MP.'
  },
  setzer: {
    name: 'Setzer',
    className: 'Gambler',
    special: 'slot',
    specialCmd: '/slot-(target)',
    baseStats: {
      hp: 46, mp: 20, bpower: 11, mpower: 11,
      defense: 10, mdefense: 10, speed: 10, evade: 8, mblock: 5
    },
    growth: {
      hp: 15, mp: 5, bpower: 1.4, mpower: 1.3,
      defense: 1.1, mdefense: 1.1, speed: 1.0
    },
    description: 'Wandering gambler. Slot machine for random powerful attacks.'
  },
  shadow: {
    name: 'Shadow',
    className: 'Ninja',
    special: 'throw',
    specialCmd: '/throw-(target)-(itemname)',
    baseStats: {
      hp: 45, mp: 15, bpower: 15, mpower: 9,
      defense: 9, mdefense: 7, speed: 14, evade: 12, mblock: 5
    },
    growth: {
      hp: 14, mp: 4, bpower: 1.7, mpower: 1.1,
      defense: 1.0, mdefense: 0.9, speed: 1.4
    },
    description: 'Lightning-fast assassin. Throw items for deadly ranged attacks.'
  },
  cyan: {
    name: 'Cyan',
    className: 'Knight',
    special: 'swordtech',
    specialCmd: '/swordtech-(target)-(techname)',
    baseStats: {
      hp: 56, mp: 10, bpower: 17, mpower: 6,
      defense: 15, mdefense: 8, speed: 6, evade: 4, mblock: 3
    },
    growth: {
      hp: 21, mp: 3, bpower: 2.1, mpower: 0.7,
      defense: 1.7, mdefense: 1.0, speed: 0.6
    },
    swordtechs: ['Dispatch', 'Retort', 'Slash', 'QuadraSlam', 'Empowerer', 'Stunner', 'QuadraSlice', 'Cleave'],
    description: 'Samurai knight of Doma. Sword techniques grow more powerful with patience.'
  },
  gau: {
    name: 'Gau',
    className: 'Beast',
    special: 'rage',
    specialCmd: '/rage-(target)',
    baseStats: {
      hp: 52, mp: 14, bpower: 16, mpower: 11,
      defense: 11, mdefense: 9, speed: 11, evade: 7, mblock: 4
    },
    growth: {
      hp: 19, mp: 4, bpower: 1.9, mpower: 1.3,
      defense: 1.3, mdefense: 1.1, speed: 1.1
    },
    description: 'Wild boy of the Veldt. Rage triggers random powerful beast attacks.'
  },
  mog: {
    name: 'Mog',
    className: 'Dancer',
    special: 'dance',
    specialCmd: '/dance-(dancename)',
    baseStats: {
      hp: 44, mp: 22, bpower: 10, mpower: 13,
      defense: 10, mdefense: 12, speed: 9, evade: 8, mblock: 6
    },
    growth: {
      hp: 14, mp: 6, bpower: 1.2, mpower: 1.5,
      defense: 1.1, mdefense: 1.3, speed: 0.9
    },
    dances: ['WindSong', 'ForestSuite', 'DesertAria', 'LoveSonata', 'EarthBlues', 'WaterRondo', 'DuskRequiem', 'SnowmanJazz'],
    description: 'Moogle dancer. Each dance triggers random elemental effects.'
  },
  strago: {
    name: 'Strago',
    className: 'Lore Master',
    special: 'lore',
    specialCmd: '/lore-(target)-(lorename)',
    baseStats: {
      hp: 42, mp: 32, bpower: 8, mpower: 18,
      defense: 8, mdefense: 15, speed: 7, evade: 3, mblock: 9
    },
    growth: {
      hp: 13, mp: 9, bpower: 1.0, mpower: 2.2,
      defense: 0.9, mdefense: 1.6, speed: 0.7
    },
    description: 'Elder blue mage. Learn and cast enemy Lore spells.'
  },
  relm: {
    name: 'Relm',
    className: 'Artist',
    special: 'sketch',
    specialCmd: '/sketch-(target)',
    baseStats: {
      hp: 40, mp: 28, bpower: 7, mpower: 17,
      defense: 7, mdefense: 14, speed: 10, evade: 6, mblock: 8
    },
    growth: {
      hp: 12, mp: 8, bpower: 0.9, mpower: 2.1,
      defense: 0.8, mdefense: 1.5, speed: 1.0
    },
    description: 'Young artist prodigy. Sketch copies an enemy attack.'
  }
};

// ---------------------------------------------------------------------------
// Spells (all 51)
// ---------------------------------------------------------------------------

const SPELLS = {
  fire:    { name: 'Fire',    mp: 4,  power: 21,  element: 'fire',    target: 'single', type: 'damage',
             narration: '[name] casts Fire and [target] is hit by flares doing [dmg] damage.' },
  ice:     { name: 'Ice',     mp: 5,  power: 22,  element: 'ice',     target: 'single', type: 'damage',
             narration: '[name] casts Ice and [target] is hit by blasts of ice doing [dmg] damage.' },
  bolt:    { name: 'Bolt',    mp: 6,  power: 23,  element: 'bolt',    target: 'single', type: 'damage',
             narration: '[name] casts Bolt and [target] is hit by bolts of lightning receiving [dmg] damage.' },
  fire2:   { name: 'Fire2',   mp: 20, power: 63,  element: 'fire',    target: 'multi',  type: 'damage',
             narration: '[name] casts Fire2 and [target] is engulfed by flames doing [dmg] damage.' },
  ice2:    { name: 'Ice2',    mp: 21, power: 66,  element: 'ice',     target: 'multi',  type: 'damage',
             narration: '[name] casts Ice2 and [target] is frozen by a blizzard doing [dmg] damage.' },
  bolt2:   { name: 'Bolt2',   mp: 22, power: 69,  element: 'bolt',    target: 'multi',  type: 'damage',
             narration: '[name] casts Bolt2 and [target] is struck by lightning doing [dmg] damage.' },
  poison:  { name: 'Poison',  mp: 3,  power: 15,  element: 'poison',  target: 'single', type: 'status',
             status: 'poison',
             narration: '[name] casts Poison and intoxicates [target].' },
  drain:   { name: 'Drain',   mp: 15, power: 38,  element: null,      target: 'single', type: 'drain',
             narration: '[name] casts Drain and saps [dmg] HP from [target].' },
  bio:     { name: 'Bio',     mp: 26, power: 54,  element: 'poison',  target: 'single', type: 'damage',
             status: 'poison',
             narration: '[name] casts Bio and [target] is hit by a toxic blast doing [dmg] damage.' },
  cure:    { name: 'Cure',    mp: 5,  power: 27,  element: null,      target: 'single', type: 'heal',
             narration: '[name] casts Cure and [target]\'s wounds are healed for [dmg] HP.' },
  cure2:   { name: 'Cure2',   mp: 25, power: 81,  element: null,      target: 'single', type: 'heal',
             narration: '[name] casts Cure2 and [target]\'s wounds are partially healed for [dmg] HP.' },
  life:    { name: 'Life',    mp: 30, power: 0,   element: null,      target: 'single', type: 'revive',
             revivePercent: 0.125,
             narration: '[name] casts Life and [target] is revived.' },
  haste:   { name: 'Haste',   mp: 10, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'haste',
             narration: '[name] casts Haste and [target]\'s speed is increased.' },
  slow:    { name: 'Slow',    mp: 5,  power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'slow',
             narration: '[name] casts Slow and [target] is slowed down.' },
  sleep:   { name: 'Sleep',   mp: 5,  power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'sleep',
             narration: '[name] casts Sleep and [target] has fallen asleep.' },
  safe:    { name: 'Safe',    mp: 12, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'safe',
             narration: '[name] casts Safe and [target] feels safer.' },
  shell:   { name: 'Shell',   mp: 15, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'shell',
             narration: '[name] casts Shell and a shell forms, protecting [target].' },
  regen:   { name: 'Regen',   mp: 10, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'regen',
             narration: '[name] casts Regen on [target].' },
  rflect:  { name: 'Rflect',  mp: 22, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'reflect',
             narration: '[name] casts Rflect and [target] is now reflecting spells.' },
  vanish:  { name: 'Vanish',  mp: 18, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'vanish',
             narration: '[name] casts Vanish and [target] slowly vanishes.' },
  // Phase B additions
  antidot: { name: 'Antidot', mp: 3,  power: 0,   element: null,      target: 'single', type: 'cure',
             cures: 'poison',
             narration: '[name] casts Antidot and the poison leaves [target].' },
  scan:    { name: 'Scan',    mp: 3,  power: 0,   element: null,      target: 'single', type: 'info',
             narration: '[name] casts Scan on [target].' },
  mute:    { name: 'Mute',    mp: 8,  power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'mute',
             narration: '[name] casts Mute and [target] is silenced.' },
  muddle:  { name: 'Muddle',  mp: 8,  power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'confusion',
             narration: '[name] casts Muddle and [target] is confused!' },
  stop:    { name: 'Stop',    mp: 10, power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'stop',
             narration: '[name] casts Stop and [target] is frozen in time.' },
  imp:     { name: 'Imp',     mp: 10, power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'imp',
             narration: '[name] casts Imp and [target] turns into an imp.' },
  rasp:    { name: 'Rasp',    mp: 12, power: 30,  element: null,      target: 'single', type: 'mpdrain',
             narration: '[name] casts Rasp and drains [dmg] MP from [target].' },
  bserk:   { name: 'Bserk',   mp: 16, power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'berserk',
             narration: '[name] casts Bserk and [target] becomes enraged.' },
  float:   { name: 'Float',   mp: 17, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'float',
             narration: '[name] casts Float causing [target] to rise into the air.' },
  osmose:  { name: 'Osmose',  mp: 1,  power: 25,  element: null,      target: 'single', type: 'mpdrain',
             narration: '[name] casts Osmose and drains [dmg] MP from [target].' },
  slow2:   { name: 'Slow2',   mp: 26, power: 0,   element: null,      target: 'multi',  type: 'debuff',
             status: 'slow',
             narration: '[name] casts Slow2 and all enemies are slowed!' },
  dispel:  { name: 'Dispel',  mp: 25, power: 0,   element: null,      target: 'single', type: 'dispel',
             narration: '[name] casts Dispel and all spells affecting [target] are removed.' },
  break:   { name: 'Break',   mp: 25, power: 0,   element: null,      target: 'single', type: 'debuff',
             status: 'petrify',
             narration: '[name] casts Break and [target] turns to stone.' },
  demi:    { name: 'Demi',    mp: 33, power: 0,   element: null,      target: 'single', type: 'gravity',
             fraction: 0.5,
             narration: '[name] casts Demi and [target]\'s HP is cut in half!' },
  doom:    { name: 'Doom',    mp: 35, power: 0,   element: null,      target: 'single', type: 'instadeath',
             narration: '[name] casts Doom! [target] falls lifeless.' },
  haste2:  { name: 'Haste2',  mp: 38, power: 0,   element: null,      target: 'multi',  type: 'buff',
             status: 'haste',
             narration: '[name] casts Haste2 and the party\'s speed increases!' },
  pearl:   { name: 'Pearl',   mp: 40, power: 80,  element: 'holy',    target: 'single', type: 'damage',
             narration: '[name] casts Pearl and [target] is blasted by holy light doing [dmg] damage.' },
  cure3:   { name: 'Cure3',   mp: 40, power: 189, element: null,      target: 'single', type: 'heal',
             narration: '[name] casts Cure3 and [target] is fully healed for [dmg] HP.' },
  flare:   { name: 'Flare',   mp: 45, power: 90,  element: null,      target: 'single', type: 'damage',
             narration: '[name] casts Flare and [target] is consumed by nuclear fire doing [dmg] damage.' },
  quartr:  { name: 'Quartr',  mp: 48, power: 0,   element: null,      target: 'single', type: 'gravity',
             fraction: 0.75,
             narration: '[name] casts Quartr and [target]\'s HP is cut to a quarter!' },
  quake:   { name: 'Quake',   mp: 50, power: 85,  element: 'earth',   target: 'multi',  type: 'damage',
             narration: '[name] casts Quake and the ground erupts doing [dmg] damage to all!' },
  life2:   { name: 'Life2',   mp: 60, power: 0,   element: null,      target: 'single', type: 'revive',
             revivePercent: 1.0,
             narration: '[name] casts Life2 and [target] is revived with full health!' },
  life3:   { name: 'Life3',   mp: 50, power: 0,   element: null,      target: 'single', type: 'buff',
             status: 'life3',
             narration: '[name] casts Life3 on [target]. Auto-revive is now active.' },
  fire3:   { name: 'Fire3',   mp: 57, power: 126, element: 'fire',    target: 'multi',  type: 'damage',
             narration: '[name] casts Fire3 and [target] is incinerated doing [dmg] damage!' },
  ice3:    { name: 'Ice3',    mp: 52, power: 132, element: 'ice',     target: 'multi',  type: 'damage',
             narration: '[name] casts Ice3 and [target] is encased in ice doing [dmg] damage!' },
  bolt3:   { name: 'Bolt3',   mp: 53, power: 138, element: 'bolt',    target: 'multi',  type: 'damage',
             narration: '[name] casts Bolt3 and [target] is obliterated by lightning doing [dmg] damage!' },
  meteor:  { name: 'Meteor',  mp: 62, power: 100, element: null,      target: 'multi',  type: 'damage',
             narration: '[name] casts Meteor! Meteors rain from the sky doing [dmg] damage!' },
  wwind:   { name: 'WWind',   mp: 75, power: 0,   element: null,      target: 'single', type: 'gravity',
             fraction: 0.9,
             narration: '[name] casts W.Wind and [target] loses 90%% of their HP!' },
  ultima:  { name: 'Ultima',  mp: 80, power: 120, element: null,      target: 'multi',  type: 'damage',
             narration: '[name] casts Ultima! A devastating blast hits all creatures doing [dmg] damage!' },
  merton:  { name: 'Merton',  mp: 85, power: 110, element: 'fire',    target: 'multi',  type: 'damage',
             narration: '[name] casts Merton! Piercing fire engulfs everyone doing [dmg] damage!' }
};

// ---------------------------------------------------------------------------
// Items (all 22)
// ---------------------------------------------------------------------------

const ITEMS = {
  tonic:      { name: 'Tonic',       cost: 50,   type: 'heal',   value: 50,
                narration: '[name] uses a Tonic and [target] recovers [val] HP.' },
  potion:     { name: 'Potion',      cost: 300,  type: 'heal',   value: 250,
                narration: '[name] uses a Potion and [target]\'s wounds are slightly healed.' },
  xpotion:    { name: 'X-Potion',    cost: 3000, type: 'fullhp', value: 0,
                narration: '[name] uses an X-Potion and [target]\'s HP is fully restored.' },
  tincture:   { name: 'Tincture',    cost: 1500, type: 'mp',     value: 50,
                narration: '[name] uses a Tincture and [target] recovers [val] MP.' },
  ether:      { name: 'Ether',       cost: 2000, type: 'mp',     value: 150,
                narration: '[name] uses an Ether and some of [target]\'s MP is restored.' },
  fenixdown:  { name: 'Fenix Down',  cost: 500,  type: 'revive', value: 0.25,
                narration: '[name] uses a Fenix Down and [target] is revived.' },
  antidote:   { name: 'Antidote',    cost: 50,   type: 'cure',   cures: 'poison',
                narration: '[name] uses an Antidote and the poison slowly leaves [target].' },
  echoscreen: { name: 'Echo Screen', cost: 250,  type: 'cure',   cures: 'mute',
                narration: '[name] uses an Echo Screen and [target] is no longer mute.' },
  eyedrop:    { name: 'Eyedrop',     cost: 50,   type: 'cure',   cures: 'blind',
                narration: '[name] uses an Eyedrop and [target] can see again.' },
  remedy:     { name: 'Remedy',      cost: 1000, type: 'cureall', cures: 'all',
                narration: '[name] uses a Remedy and [target] is fully cured.' },
  // Phase B: remaining items
  elixir:     { name: 'Elixir',      cost: 6000, type: 'fullall', value: 0,
                narration: '[name] uses an Elixir and [target]\'s HP and MP are fully restored!' },
  greencherry:{ name: 'Green Cherry', cost: 500,  type: 'cure',  cures: 'imp',
                narration: '[name] uses a Green Cherry and [target] returns to normal.' },
  driedmeat:  { name: 'Dried Meat',  cost: 150,  type: 'heal',  value: 150,
                narration: '[name] uses Dried Meat and [target] recovers [val] HP.' },
  xether:     { name: 'X-Ether',     cost: 4500, type: 'fullmp', value: 0,
                narration: '[name] uses an X-Ether and [target]\'s MP is fully restored.' },
  megalixir:  { name: 'Megalixir',   cost: 15000, type: 'megalixir', value: 0,
                narration: '[name] uses a Megalixir and the entire party is fully restored!' },
  // Throwable items
  boltedge:   { name: 'Bolt Edge',   cost: 500,  type: 'throw', power: 45, element: 'bolt',
                narration: '[name] throws a Bolt Edge and lightning blasts [target] for [dmg] damage!' },
  fireskean:  { name: 'Fire Skean',  cost: 500,  type: 'throw', power: 45, element: 'fire',
                narration: '[name] throws a Fire Skean and flames hit [target] for [dmg] damage!' },
  wateredge:  { name: 'Water Edge',  cost: 500,  type: 'throw', power: 45, element: 'water',
                narration: '[name] throws a Water Edge and water blasts [target] for [dmg] damage!' },
  invizedge:  { name: 'Inviz Edge',  cost: 200,  type: 'vanish', value: 0,
                narration: '[name] throws an Inviz Edge and vanishes!' },
  superball:  { name: 'Super Ball',  cost: 10000, type: 'throw', power: 90, element: null,
                narration: '[name] throws a Super Ball at [target] doing [dmg] damage!' },
  ninjastar:  { name: 'Ninja Star',  cost: 500,  type: 'throw', power: 65, element: null,
                narration: '[name] throws a Ninja Star at [target] doing [dmg] damage!' },
  tackstar:   { name: 'Tack Star',   cost: 2000, type: 'throw', power: 80, element: null,
                narration: '[name] throws a Tack Star at [target] doing [dmg] damage!' },
  shuriken:   { name: 'Shuriken',    cost: 30,   type: 'throw', power: 35, element: null,
                narration: '[name] throws a Shuriken at [target] doing [dmg] damage!' }
};

// ---------------------------------------------------------------------------
// Weapons (all types)
// ---------------------------------------------------------------------------

const WEAPONS = {
  // Swords (Terra, Celes, Locke)
  mithrilblade:  { name: 'MithrilBlade',  cost: 450,   bpower: 18,  type: 'sword' },
  regalcutlass:  { name: 'Regal Cutlass', cost: 800,   bpower: 28,  type: 'sword' },
  epee:          { name: 'Epee',          cost: 3000,  bpower: 45,  type: 'sword' },
  flamesabre:    { name: 'Flame Sabre',   cost: 7000,  bpower: 68,  type: 'sword', element: 'fire' },
  enhancer:      { name: 'Enhancer',      cost: 10000, bpower: 82,  type: 'sword' },
  excalibur:     { name: 'Excalibur',     cost: 18500, bpower: 110, type: 'sword', element: 'holy' },

  // Knives (Locke, Shadow, Terra)
  mithrilknife:  { name: 'MithrilKnife',  cost: 300,   bpower: 16,  type: 'knife' },
  thiefknife:    { name: 'Thief Knife',   cost: 7500,  bpower: 64,  type: 'knife' },
  valiantknife:  { name: 'ValiantKnife',  cost: 9500,  bpower: 76,  type: 'knife' },

  // Spears (Edgar)
  mithrilpike:   { name: 'Mithril Pike',  cost: 800,   bpower: 28,  type: 'spear' },
  trident:       { name: 'Trident',       cost: 1700,  bpower: 38,  type: 'spear' },
  goldlance:     { name: 'Gold Lance',    cost: 12000, bpower: 90,  type: 'spear' },
  auralance:     { name: 'Aura Lance',    cost: 12000, bpower: 92,  type: 'spear' },

  // Claws (Sabin)
  metalknuckle:  { name: 'Metal Knuckle', cost: 400,   bpower: 15,  type: 'claw' },
  mithrilclaw:   { name: 'MithrilClaw',   cost: 800,   bpower: 28,  type: 'claw' },
  fireknuckle:   { name: 'Fire Knuckle',  cost: 5000,  bpower: 55,  type: 'claw', element: 'fire' },
  dragonclaw:    { name: 'Dragon Claw',   cost: 11000, bpower: 85,  type: 'claw' },
  tigerfangs:    { name: 'Tiger Fangs',   cost: 13000, bpower: 95,  type: 'claw' },

  // Gambler (Setzer)
  cards:         { name: 'Cards',         cost: 2000,  bpower: 22,  type: 'gamble' },
  darts:         { name: 'Darts',         cost: 10000, bpower: 75,  type: 'gamble' },
  dice:          { name: 'Dice',          cost: 5000,  bpower: 1,   type: 'gamble', special: 'dice' },
  fixeddice:     { name: 'Fixed Dice',    cost: 6000,  bpower: 1,   type: 'gamble', special: 'fixeddice' },
  trump:         { name: 'Trump',         cost: 13000, bpower: 90,  type: 'gamble' },

  // Phase B: Katanas (Cyan)
  ashura:        { name: 'Ashura',        cost: 500,   bpower: 20,  type: 'katana' },
  kotetsu:       { name: 'Kotetsu',       cost: 800,   bpower: 30,  type: 'katana' },
  forged:        { name: 'Forged',        cost: 1200,  bpower: 38,  type: 'katana' },
  hardened:      { name: 'Hardened',      cost: 3100,  bpower: 52,  type: 'katana' },
  murasume:      { name: 'Murasume',      cost: 9000,  bpower: 78,  type: 'katana' },
  strato:        { name: 'Strato',        cost: 10500, bpower: 85,  type: 'katana' },
  skyrender:     { name: 'Sky Render',    cost: 13000, bpower: 98,  type: 'katana' },
  scimitar:      { name: 'Scimitar',      cost: 18000, bpower: 115, type: 'katana' },

  // Rods (Strago, Relm)
  mithrilrod:    { name: 'Mithril Rod',   cost: 500,   bpower: 12,  type: 'rod' },
  firerod:       { name: 'Fire Rod',      cost: 3000,  bpower: 30,  type: 'rod', element: 'fire' },
  icerod:        { name: 'Ice Rod',       cost: 3000,  bpower: 30,  type: 'rod', element: 'ice' },
  thunderrod:    { name: 'Thunder Rod',   cost: 3000,  bpower: 30,  type: 'rod', element: 'bolt' },
  poisonrod:     { name: 'Poison Rod',    cost: 1500,  bpower: 22,  type: 'rod' },
  gravityrod:    { name: 'Gravity Rod',   cost: 13000, bpower: 45,  type: 'rod' },
  healrod:       { name: 'Heal Rod',      cost: 10000, bpower: 15,  type: 'rod', special: 'heal' },
  magusrod:      { name: 'Magus Rod',     cost: 8000,  bpower: 55,  type: 'rod' },
  pearlrod:      { name: 'Pearl Rod',     cost: 12000, bpower: 60,  type: 'rod', element: 'holy' },
  punisher:      { name: 'Punisher',      cost: 10000, bpower: 48,  type: 'rod' },

  // Brushes (Relm)
  chocobobrsh:   { name: 'ChocoboBrsh',   cost: 600,   bpower: 10,  type: 'brush' },
  davincibrsh:   { name: 'DaVinciBrsh',   cost: 7000,  bpower: 42,  type: 'brush' },
  magicalbrsh:   { name: 'MagicalBrsh',   cost: 10000, bpower: 55,  type: 'brush' },
  rainbowbrsh:   { name: 'Rainbow Brsh',  cost: 12000, bpower: 68,  type: 'brush' },

  // Boomerangs/Stars (Shadow, Locke)
  boomerang:     { name: 'Boomerang',     cost: 5500,  bpower: 48,  type: 'special' },
  hawkeye:       { name: 'Hawk Eye',      cost: 6000,  bpower: 55,  type: 'special' },
  risingsun:     { name: 'Rising Sun',    cost: 10500, bpower: 72,  type: 'special' },
  sniper:        { name: 'Sniper',        cost: 15000, bpower: 88,  type: 'special' },

  // Top-tier swords
  ragnarok:      { name: 'Ragnarok',      cost: 19000, bpower: 118, type: 'sword' },
  illumina:      { name: 'Illumina',      cost: 25000, bpower: 130, type: 'sword', element: 'holy' },
  atmaweapon:    { name: 'Atma Weapon',   cost: 20000, bpower: 1,   type: 'sword', special: 'atma' }
};

// Which character types can equip which weapon types
const WEAPON_EQUIP = {
  terra:  ['sword', 'knife'],
  locke:  ['sword', 'knife', 'special'],
  edgar:  ['sword', 'spear'],
  sabin:  ['claw'],
  celes:  ['sword', 'knife'],
  setzer: ['gamble'],
  shadow: ['knife', 'special'],
  cyan:   ['katana'],
  gau:    [],  // Gau relies on Rage, doesn't really use weapons traditionally
  mog:    ['spear'],
  strago: ['rod'],
  relm:   ['rod', 'brush']
};

// ---------------------------------------------------------------------------
// Armor (Phase A: starter + mid-tier)
// ---------------------------------------------------------------------------

const HELMETS = {
  leatherhat:   { name: 'Leather Hat',   cost: 50,    defense: 3,  mdefense: 2 },
  bandana:      { name: 'Bandana',       cost: 800,   defense: 6,  mdefense: 4 },
  ironhelmet:   { name: 'Iron Helmet',   cost: 1000,  defense: 8,  mdefense: 3 },
  greenberet:   { name: 'Green Beret',   cost: 3000,  defense: 12, mdefense: 6 },
  mithrilhelm:  { name: 'Mithril Helm',  cost: 2000,  defense: 10, mdefense: 5 },
  goldhelm:     { name: 'Gold Helm',     cost: 4000,  defense: 15, mdefense: 6 },
  diamondhelm:  { name: 'Diamond Helm',  cost: 8000,  defense: 22, mdefense: 10 },
  crystalhelm:  { name: 'Crystal Helm',  cost: 10000, defense: 25, mdefense: 12 }
};

const ARMOR = {
  leatherarmor: { name: 'LeatherArmor',  cost: 150,   defense: 6,  mdefense: 3 },
  kungfusuit:   { name: 'Kung Fu Suit',  cost: 250,   defense: 8,  mdefense: 4 },
  ironarmor:    { name: 'Iron Armor',    cost: 700,   defense: 14, mdefense: 4 },
  mithrilmail:  { name: 'Mithril Mail',  cost: 3500,  defense: 22, mdefense: 8 },
  goldarmor:    { name: 'Gold Armor',    cost: 4000,  defense: 25, mdefense: 8 },
  diamondvest:  { name: 'Diamond Vest',  cost: 12000, defense: 35, mdefense: 14 },
  crystalmail:  { name: 'Crystal Mail',  cost: 17000, defense: 42, mdefense: 18 },
  genjiarmor:   { name: 'Genji Armor',   cost: 24000, defense: 48, mdefense: 22 }
};

const SHIELDS = {
  buckler:      { name: 'Buckler',        cost: 200,   defense: 4,  mdefense: 2,  evade: 5 },
  heavyshld:    { name: 'Heavy Shld',     cost: 400,   defense: 6,  mdefense: 2,  evade: 8 },
  mithrilshld:  { name: 'Mithril Shld',   cost: 1200,  defense: 10, mdefense: 5,  evade: 10 },
  goldshld:     { name: 'Gold Shld',      cost: 2600,  defense: 14, mdefense: 6,  evade: 12 },
  diamondshld:  { name: 'Diamond Shld',   cost: 3500,  defense: 18, mdefense: 10, evade: 15 },
  crystalshld:  { name: 'Crystal Shld',   cost: 7000,  defense: 24, mdefense: 14, evade: 18 },
  aegisshield:  { name: 'Aegis Shield',   cost: 8000,  defense: 20, mdefense: 20, evade: 20 },
  genjishld:    { name: 'Genji Shld',     cost: 25000, defense: 28, mdefense: 18, evade: 22 }
};

// ---------------------------------------------------------------------------
// Relics (expanded)
// ---------------------------------------------------------------------------

const RELICS = {
  runningshoes: { name: 'Running Shoes', cost: 7000,  effect: 'autoHaste',
                  description: 'Auto-Haste at battle start.' },
  earrings:     { name: 'Earrings',      cost: 5000,  effect: 'magicBoost',
                  description: 'Extra magic damage.' },
  atlasarmlet:  { name: 'Atlas Armlet',   cost: 5000,  effect: 'physBoost',
                  description: 'Extra physical damage.' },
  heroring:     { name: 'Hero Ring',      cost: 25000, effect: 'allBoost',
                  description: 'Boost Fight + Magic power.' },
  ribbon:       { name: 'Ribbon',         cost: 25000, effect: 'statusImmune',
                  description: 'Protect from all status ailments.' },
  snipersight:  { name: 'Sniper Sight',   cost: 3000,  effect: 'perfectHit',
                  description: '100% hit rate with Fight.' },
  musclebelt:   { name: 'Muscle Belt',    cost: 27000, effect: 'hpBoost',
                  description: '+50% max HP.' },
  crystalorb:   { name: 'Crystal Orb',    cost: 20000, effect: 'mpBoost',
                  description: '+50% max MP.' },
  economizer:   { name: 'Economizer',     cost: 32000, effect: 'oneMpCost',
                  description: 'All spells cost 1 MP.' },
  curering:     { name: 'Cure Ring',      cost: 9000,  effect: 'autoRegen',
                  description: 'Auto-Regen at battle start.' },
  // Phase B additions
  blackbelt:    { name: 'Black Belt',     cost: 5000,  effect: 'autoCounter',
                  description: 'Auto-counter when hit.' },
  genjiglove:   { name: 'Genji Glove',    cost: 10000, effect: 'dualWield',
                  description: 'Dual-wield two weapons.' },
  offering:     { name: 'Offering',       cost: 15000, effect: 'fourHits',
                  description: 'Fight command hits 4x at reduced damage.' },
  dragoonboots: { name: 'Dragoon Boots',  cost: 9000,  effect: 'jump',
                  description: 'Fight becomes Jump.' },
  cointoss:     { name: 'Coin Toss',      cost: 13900, effect: 'gpRain',
                  description: 'Slot becomes GP Rain (Gambler only).' },
  sneakring:    { name: 'Sneak Ring',     cost: 3000,  effect: 'stealBoost',
                  description: 'Higher Steal success rate (Thief only).' },
  thiefglove:   { name: 'Thief Glove',    cost: 10000, effect: 'capture',
                  description: 'Steal becomes Capture (Thief only).' },
  goldhairpin:  { name: 'Gold Hairpin',   cost: 20000, effect: 'halfMpCost',
                  description: 'Half MP cost for spells.' },
  wallring:     { name: 'Wall Ring',      cost: 8000,  effect: 'autoReflect',
                  description: 'Auto-Reflect at battle start.' },
  whitecape:    { name: 'White Cape',     cost: 5000,  effect: 'impMuteImmune',
                  description: 'Protect from Imp and Mute.' },
  peacering:    { name: 'Peace Ring',     cost: 3000,  effect: 'bserkMuddleImmune',
                  description: 'Protect from Berserk and Muddle.' },
  fairyring:    { name: 'Fairy Ring',     cost: 7000,  effect: 'poisonDarkImmune',
                  description: 'Protect from Poison and Dark.' },
  barrierring:  { name: 'Barrier Ring',   cost: 500,   effect: 'autoShellLow',
                  description: 'Auto-Shell when low HP.' },
  amulet:       { name: 'Amulet',         cost: 5000,  effect: 'poisonDarkZombieImmune',
                  description: 'Protect from Poison, Dark, Zombie.' },
  zephyrcape:   { name: 'Zephyr Cape',    cost: 7000,  effect: 'evadeBoost',
                  description: 'Better dodge rate.' },
  beads:        { name: 'Beads',          cost: 4000,  effect: 'evadeBoost',
                  description: 'Better evasion.' },
  goggles:      { name: 'Goggles',        cost: 500,   effect: 'darkImmune',
                  description: 'Protect from Dark.' },
  starpendant:  { name: 'Star Pendant',   cost: 500,   effect: 'poisonImmune',
                  description: 'Protect from Poison.' },
  expEgg:       { name: 'Exp. Egg',       cost: 32000, effect: 'doubleExp',
                  description: 'Double EXP earned.' },
  hyperwrist:   { name: 'HyperWrist',     cost: 8000,  effect: 'vigorBoost',
                  description: 'Raise Vigor.' },
  jewelring:    { name: 'Jewel Ring',     cost: 1000,  effect: 'darkPetrifyImmune',
                  description: 'Protect from Dark and Petrify.' },
  guardring:    { name: 'Guard Ring',     cost: 5000,  effect: 'autoSafeLow',
                  description: 'Auto-Safe when low HP.' },
  czarinaring:  { name: 'Czarina Ring',   cost: 3000,  effect: 'autoSafeShellLow',
                  description: 'Auto-Safe + Shell when low HP.' },
  podbracelet:  { name: 'Pod Bracelet',   cost: 9500,  effect: 'autoSafeShell',
                  description: 'Auto-Safe + Shell at battle start.' },
  relicring:    { name: 'Relic Ring',     cost: 11000, effect: 'undeadImmune',
                  description: 'Mysterious effects on wounded fighters.' },
  mithrilglove: { name: 'MithrilGlove',  cost: 700,   effect: 'autoSafeLow',
                  description: 'Auto-Safe when low HP.' }
};

// ---------------------------------------------------------------------------
// Narration templates (attack, miss, misc)
// ---------------------------------------------------------------------------

const NARRATION = {
  attackHit:  '[name] attacks [target] doing [dmg] damage.',
  attackMiss: [
    '[name] attacks but [target] dodges the attack.',
    '[name] attacks but disgracefully misses.',
    '[name] attacks but misses miserably.'
  ],
  attackDeath:   '[target] is slain.',
  noTarget:      '[name] prepares to fight but there is no one worthwhile to attack.',
  noMp:          '[name] does not have enough mana!',
  silenced:      '[name] is silenced and cannot cast spells.',
  impCast:       '[name] cannot cast spells as an imp.',
  alreadyDead:   '[target] is already dead.',
  alreadyStatus: '[target] already has that status.',

  // Terra Morph
  morphOn:      '[name] morphs into Esper form!',
  morphOff:     '[name] reverts back to human form.',
  morphNotReady:'[name] is not ready to morph yet.',

  // Locke Steal
  stealSuccess: '[name] steals from [target] and finds [item]!',
  stealFail:    '[name] attempts to steal from [target] but couldn\'t find anything.',

  // Edgar Tools
  drillHit:     '[name] attacks with a Drill doing [dmg] damage.',
  drillMiss:    '[name] attacks with a Drill but misses [target].',
  chainsawHit:  '[name] attacks with a Chainsaw doing [dmg] damage.',
  chainsawMiss: '[name] starts hacking with a Chainsaw but misses [target].',
  crossbowHit:  '[name] fires a crossbow at team [team] doing [dmg] damage each.',
  flashHit:     '[name] uses Flash on team [team] doing [dmg] damage each.',
  bioBlasterHit:'[name] fires the Bio Blaster, poisoning team [team]!',
  noiseBlaster: '[name] fires the Noise Blaster, confusing team [team]!',

  // Sabin Blitz
  pummelHit:    '[name] pummels [target] doing [dmg] damage.',
  auraboltHit:  '[name] fires an AuraBolt at [target] doing [dmg] damage.',
  suplexHit:    '[name] suplexes [target] doing [dmg] damage!',
  firedanceHit: '[name] performs a Fire Dance scorching [target] for [dmg] damage.',
  mantraHeal:   '[name] uses Mantra and heals the party for [dmg] HP each.',
  airbladeHit:  '[name] sends Air Blades at [target] doing [dmg] damage.',
  bumrushHit:   '[name] unleashes a Bum Rush on [target] doing [dmg] damage!',
  spiraler:     '[name] uses Spiraler, sacrificing themselves to heal the party!',

  // Celes Runic
  runicReady:   '[name] holds blade aloft, ready to absorb magic!',
  runicAbsorb:  '[name]\'s blade absorbs the spell!',
  runicNoSword: '[name] cannot do Runic with the current weapon.',

  // Setzer Slot
  slotWin:      '[name] hits the jackpot! [effect]',
  slotMiss:     '[name] misses the slots and recovers [dmg] HP.',

  // Status ticks
  poisonTick:   '[name] suffers from the poison, losing [dmg] HP.',
  regenTick:    '[name] is healed by Regen for [dmg] HP.',
  condemnedTick:'[name] has [count] turns left...',
  condemnedDie: '[name]\'s time has run out!',

  // Battle flow
  battleStart:  'The battle has started!',
  battleEnd:    'The battle has ended!',
  teamWin:      'Team [team] is victorious!',
  levelUp:      '[name] gains a level! Now Level [level]!',
  expGain:      '[name] gains [exp] EXP and [gold] gold.',
  allPerished:  'All combatants have perished.',

  // Misc flavor
  flavor: [
    '[name] accidentally trips on a rock and stumbles to the ground.',
    '[name] trips on a shoelace and falls to the ground.',
    '[name] dances around.',
    '[name] practices some fighting techniques.',
    '[name] flips a gold coin.'
  ]
};

// ---------------------------------------------------------------------------
// Blitz data for Sabin
// ---------------------------------------------------------------------------

const BLITZES = {
  pummel:    { name: 'Pummel',    power: 1.2, type: 'physical', target: 'single', level: 1 },
  aurabolt:  { name: 'AuraBolt',  power: 1.8, type: 'magic',    target: 'single', level: 6 },
  suplex:    { name: 'Suplex',    power: 2.0, type: 'physical', target: 'single', level: 10 },
  firedance: { name: 'FireDance', power: 1.5, type: 'magic',    target: 'single', level: 15, element: 'fire' },
  mantra:    { name: 'Mantra',    power: 0.5, type: 'heal',     target: 'party',  level: 18 },
  airblade:  { name: 'AirBlade',  power: 1.6, type: 'magic',    target: 'single', level: 23, element: 'wind' },
  spiraler:  { name: 'Spiraler',  power: 0,   type: 'sacrifice',target: 'party',  level: 30 },
  bumrush:   { name: 'BumRush',   power: 3.0, type: 'physical', target: 'single', level: 42 }
};

// ---------------------------------------------------------------------------
// Tools data for Edgar
// ---------------------------------------------------------------------------

const TOOLS = {
  autocrossbow: { name: 'AutoCrossbow', power: 1.5,  type: 'physical', target: 'team',   level: 1 },
  drill:        { name: 'Drill',        power: 2.0,  type: 'physical', target: 'single', level: 1, ignoreDefense: true },
  chainsaw:     { name: 'Chainsaw',     power: 2.5,  type: 'physical', target: 'single', level: 1, canMiss: true },
  flash:        { name: 'Flash',        power: 1.2,  type: 'magic',    target: 'team',   level: 1 },
  bioblaster:   { name: 'BioBlaster',   power: 0.8,  type: 'status',   target: 'team',   level: 1, status: 'poison' },
  noiseblaster: { name: 'NoiseBlaster', power: 0,    type: 'status',   target: 'team',   level: 1, status: 'confusion' },
  debilitator:  { name: 'Debilitator',  power: 0,    type: 'status',   target: 'single', level: 1, status: 'weakness' }
};

// ---------------------------------------------------------------------------
// Slot results for Setzer
// ---------------------------------------------------------------------------

const SLOT_RESULTS = [
  { name: 'Diamond',    symbols: '777',       power: 3.0, type: 'damage',   narration: 'Three 7s! Diamond beam!' },
  { name: 'Chocobop',   symbols: 'BAR BAR BAR', power: 2.0, type: 'damage', narration: 'A flock of Chocobos attacks!' },
  { name: 'H-Bomb',     symbols: 'AAA',       power: 2.5, type: 'damage',   narration: 'H-Bomb explosion!' },
  { name: 'Heal',       symbols: 'HHH',       power: 1.0, type: 'heal',     narration: 'Healing light restores the party!' },
  { name: 'Miss',       symbols: '---',       power: 0,   type: 'consolation', narration: 'The slots miss...' }
];

// ---------------------------------------------------------------------------
// Starting equipment per character
// ---------------------------------------------------------------------------

const STARTING_EQUIPMENT = {
  terra:  { weapon: 'mithrilblade', shield: null,       helmet: 'leatherhat', armor: 'leatherarmor', relic1: null, relic2: null },
  locke:  { weapon: 'mithrilknife', shield: null,       helmet: 'bandana',    armor: 'leatherarmor', relic1: null, relic2: null },
  edgar:  { weapon: 'mithrilpike',  shield: 'buckler',  helmet: 'ironhelmet', armor: 'ironarmor',    relic1: null, relic2: null },
  sabin:  { weapon: 'metalknuckle', shield: null,       helmet: 'bandana',    armor: 'kungfusuit',   relic1: null, relic2: null },
  celes:  { weapon: 'mithrilblade', shield: 'buckler',  helmet: 'leatherhat', armor: 'leatherarmor', relic1: null, relic2: null },
  setzer: { weapon: 'cards',        shield: null,       helmet: 'bandana',    armor: 'leatherarmor', relic1: null, relic2: null },
  shadow: { weapon: 'mithrilknife', shield: null,       helmet: 'bandana',    armor: 'leatherarmor', relic1: null, relic2: null },
  cyan:   { weapon: 'ashura',       shield: null,       helmet: 'ironhelmet', armor: 'ironarmor',    relic1: null, relic2: null },
  gau:    { weapon: null,           shield: null,       helmet: 'bandana',    armor: 'kungfusuit',   relic1: null, relic2: null },
  mog:    { weapon: 'mithrilpike',  shield: null,       helmet: 'leatherhat', armor: 'leatherarmor', relic1: null, relic2: null },
  strago: { weapon: 'mithrilrod',   shield: null,       helmet: 'leatherhat', armor: 'leatherarmor', relic1: null, relic2: null },
  relm:   { weapon: 'chocobobrsh',  shield: null,       helmet: 'leatherhat', armor: 'leatherarmor', relic1: null, relic2: null }
};

// Starting gold
const STARTING_GOLD = 500;

// ---------------------------------------------------------------------------
// SwordTech data for Cyan
// ---------------------------------------------------------------------------

const SWORDTECHS = {
  dispatch:    { name: 'Dispatch',    power: 1.3, type: 'physical', target: 'single', level: 1 },
  retort:      { name: 'Retort',      power: 0,   type: 'counter',  target: 'self',   level: 6 },
  slash:       { name: 'Slash',       power: 1.5, type: 'physical', target: 'team',   level: 12 },
  quadraslam:  { name: 'QuadraSlam',  power: 0.8, type: 'physical', target: 'random4',level: 15, hits: 4 },
  empowerer:   { name: 'Empowerer',   power: 1.0, type: 'drain',    target: 'single', level: 20 },
  stunner:     { name: 'Stunner',     power: 0,   type: 'status',   target: 'single', level: 24, status: 'stop' },
  quadraslice: { name: 'QuadraSlice', power: 1.2, type: 'physical', target: 'random4',level: 30, hits: 4 },
  cleave:      { name: 'Cleave',      power: 0,   type: 'instadeath',target: 'single',level: 38 }
};

// ---------------------------------------------------------------------------
// Dance data for Mog (8 dances, 4 moves each)
// ---------------------------------------------------------------------------

const DANCES = {
  windsong: {
    name: 'Wind Song',
    moves: [
      { name: 'Wind Slash',  power: 1.5, type: 'magic', element: 'wind',  target: 'team' },
      { name: 'Sun Bath',    power: 0.8, type: 'heal',  element: null,    target: 'party' },
      { name: 'Plasma',      power: 1.8, type: 'magic', element: 'bolt',  target: 'single' },
      { name: 'Cockatrice',  power: 0,   type: 'status',element: null,    target: 'single', status: 'petrify' }
    ]
  },
  forestsuite: {
    name: 'Forest Suite',
    moves: [
      { name: 'Rage',        power: 1.4, type: 'physical', element: null,  target: 'single' },
      { name: 'Wild Bear',   power: 1.2, type: 'physical', element: null,  target: 'single' },
      { name: 'Elf Fire',    power: 1.6, type: 'magic',    element: 'fire', target: 'single' },
      { name: 'Wombat',      power: 1.0, type: 'physical', element: null,  target: 'single' }
    ]
  },
  desertaria: {
    name: 'Desert Aria',
    moves: [
      { name: 'Antlion',     power: 1.5, type: 'physical', element: 'earth',target: 'single' },
      { name: 'Kitty',       power: 0.8, type: 'heal',     element: null,   target: 'party' },
      { name: 'Sand Storm',  power: 1.7, type: 'magic',    element: 'wind', target: 'team' },
      { name: 'Sonic Boom',  power: 0,   type: 'gravity',  element: null,   target: 'single', fraction: 0.5 }
    ]
  },
  lovesonata: {
    name: 'Love Sonata',
    moves: [
      { name: 'Specter',     power: 0,   type: 'status',  element: null,   target: 'single', status: 'confusion' },
      { name: 'Elf Fire',    power: 1.6, type: 'magic',   element: 'fire', target: 'single' },
      { name: 'Snare',       power: 0,   type: 'instadeath',element: null, target: 'single' },
      { name: 'Tapir',       power: 0.6, type: 'heal',    element: null,   target: 'party' }
    ]
  },
  earthblues: {
    name: 'Earth Blues',
    moves: [
      { name: 'Sonic Boom',  power: 0,   type: 'gravity',  element: null,   target: 'single', fraction: 0.5 },
      { name: 'Whump',       power: 1.8, type: 'physical', element: 'earth',target: 'single' },
      { name: 'Land Slide',  power: 2.0, type: 'magic',    element: 'earth',target: 'team' },
      { name: 'Sun Bath',    power: 0.8, type: 'heal',     element: null,   target: 'party' }
    ]
  },
  waterrondo: {
    name: 'Water Rondo',
    moves: [
      { name: 'El Nino',     power: 1.8, type: 'magic',    element: 'water',target: 'team' },
      { name: 'Specter',     power: 0,   type: 'status',   element: null,   target: 'single', status: 'confusion' },
      { name: 'Plasma',      power: 1.8, type: 'magic',    element: 'bolt', target: 'single' },
      { name: 'Wild Bear',   power: 1.2, type: 'physical', element: null,   target: 'single' }
    ]
  },
  duskrequiem: {
    name: 'Dusk Requiem',
    moves: [
      { name: 'Cave In',     power: 2.0, type: 'magic',    element: 'earth',target: 'team' },
      { name: 'Elf Fire',    power: 1.6, type: 'magic',    element: 'fire', target: 'single' },
      { name: 'Snare',       power: 0,   type: 'instadeath',element: null,  target: 'single' },
      { name: 'Poison Frogs',power: 0.5, type: 'status',   element: null,   target: 'team', status: 'poison' }
    ]
  },
  snowmanjazz: {
    name: 'Snowman Jazz',
    moves: [
      { name: 'Snowball',    power: 1.5, type: 'magic',    element: 'ice',  target: 'single' },
      { name: 'Snare',       power: 0,   type: 'instadeath',element: null,  target: 'single' },
      { name: 'Surge',       power: 1.8, type: 'magic',    element: 'bolt', target: 'team' },
      { name: 'Ice Rabbit',  power: 0.7, type: 'heal',     element: null,   target: 'party' }
    ]
  }
};

// ---------------------------------------------------------------------------
// Lore data for Strago
// ---------------------------------------------------------------------------

const LORES = {
  aquarake:   { name: 'Aqua Rake',   mp: 22, power: 55, type: 'damage',  element: 'water', target: 'team',   level: 13 },
  revenge:    { name: 'Revenge',     mp: 31, power: 0,  type: 'revenge', element: null,    target: 'single', level: 15 },
  forcefield: { name: 'Force Field', mp: 24, power: 0,  type: 'buff',    element: null,    target: 'party',  level: 15, status: 'shell' },
  cleansweep: { name: 'Clean Sweep', mp: 30, power: 60, type: 'damage',  element: 'water', target: 'team',   level: 17 },
  l3muddle:   { name: 'L3 Muddle',   mp: 28, power: 0,  type: 'leveled', element: null,    target: 'team',   level: 17, divisor: 3, status: 'confusion' },
  stone:      { name: 'Stone',       mp: 22, power: 40, type: 'damage',  element: 'earth', target: 'single', level: 18, status: 'confusion' },
  pepup:      { name: 'Pep Up',      mp: 1,  power: 0,  type: 'sacrifice',element: null,   target: 'single', level: 18 },
  bigguard:   { name: 'Big Guard',   mp: 80, power: 0,  type: 'buff',    element: null,    target: 'party',  level: 20, status: 'safe' },
  sourmouth:  { name: 'Sour Mouth',  mp: 32, power: 0,  type: 'multistatus',element: null, target: 'single', level: 20 },
  blowfish:   { name: 'Blow Fish',   mp: 50, power: 0,  type: 'fixed',   element: null,    target: 'single', level: 22, fixedDmg: 1000 },
  quasar:     { name: 'Quasar',      mp: 50, power: 70, type: 'damage',  element: null,    target: 'team',   level: 23 },
  roulette:   { name: 'Roulette',    mp: 10, power: 0,  type: 'roulette',element: null,    target: 'random', level: 23 },
  pearlwind:  { name: 'Pearl Wind',  mp: 45, power: 0,  type: 'heal',    element: null,    target: 'party',  level: 23 },
  l5doom:     { name: 'L5 Doom',     mp: 22, power: 0,  type: 'leveled', element: null,    target: 'team',   level: 25, divisor: 5, status: 'death' },
  aero:       { name: 'Aero',        mp: 41, power: 60, type: 'damage',  element: 'wind',  target: 'team',   level: 26 },
  l4flare:    { name: 'L4 Flare',    mp: 42, power: 80, type: 'leveled', element: null,    target: 'team',   level: 27, divisor: 4 },
  l7pearl:    { name: 'L? Pearl',    mp: 50, power: 75, type: 'leveled', element: 'holy',  target: 'team',   level: 31, divisor: 7 },
  grandtrain: { name: 'Grand Train', mp: 64, power: 85, type: 'damage',  element: null,    target: 'team',   level: 32 },
  condemned:  { name: 'Condemned',   mp: 20, power: 0,  type: 'status',  element: null,    target: 'single', level: 35, status: 'condemned' },
  exploder:   { name: 'Exploder',    mp: 1,  power: 0,  type: 'exploder',element: null,    target: 'single', level: 35 }
};

// ---------------------------------------------------------------------------
// Narration for Phase B abilities
// ---------------------------------------------------------------------------

NARRATION.throwHit = '[name] throws [item] at [target] doing [dmg] damage!';
NARRATION.throwMiss = '[name] throws [item] but misses [target].';

NARRATION.dispatchHit = '[name] uses Dispatch on [target] doing [dmg] damage.';
NARRATION.retortReady = '[name] assumes a retort stance, ready to counter!';
NARRATION.retortStrike = '[name] retorts with a devastating counter doing [dmg] damage!';
NARRATION.slashHit = '[name] uses Slash, striking team [team] for [dmg] damage each!';
NARRATION.quadraSlamHit = '[name] uses Quadra Slam, striking 4 times!';
NARRATION.empowererHit = '[name] uses Empowerer, draining [dmg] HP from [target]!';
NARRATION.stunnerHit = '[name] uses Stunner and [target] is stopped!';
NARRATION.quadraSliceHit = '[name] uses Quadra Slice, striking 4 times!';
NARRATION.cleaveHit = '[name] uses Cleave! [target] is cut down instantly!';
NARRATION.cleaveMiss = '[name] uses Cleave but [target] resists!';
NARRATION.noKatana = '[name] cannot do a sword technique with the current weapon.';

NARRATION.danceStart = '[name] does the dance \'[dance]\'. ';
NARRATION.danceMove = '[effect]';
NARRATION.danceFail = '[name] stumbles and the dance fails!';

NARRATION.rageStart = '[name] goes into a Rage!';
NARRATION.rageAttack = '[name] rages and attacks [target] doing [dmg] damage!';

NARRATION.sketchSuccess = '[name] draws a picture of [target] and copies their attack!';
NARRATION.sketchFail = '[name] creates a poorly drawn picture of [target]... nothing happens.';

NARRATION.loreHit = '[name] uses [lore] doing [dmg] damage!';
NARRATION.loreBuff = '[name] uses [lore]! The party is protected!';
NARRATION.blowfishHit = '[name] uses Blow Fish and hits [target] for 1000 damage!';
NARRATION.rouletteHit = '[name] uses Roulette! The wheel spins... [target] is struck down!';
NARRATION.condemnedHit = '[name] uses Condemned! [target] is marked for death.';
NARRATION.exploderHit = '[name] uses Exploder! [name] explodes dealing [dmg] damage to [target]!';
NARRATION.pepUpHit = '[name] uses Pep Up! [target] is fully healed, but [name] falls.';
NARRATION.pearlWindHit = '[name] uses Pearl Wind! The party is healed.';
NARRATION.revengeHit = '[name] uses Revenge and blasts [target] for [dmg] damage!';
NARRATION.gpRainHit = '[name] throws gold coins at [target] doing [dmg] damage!';

module.exports = {
  CHARACTER_TYPES, SPELLS, ITEMS,
  WEAPONS, WEAPON_EQUIP, HELMETS, ARMOR, SHIELDS, RELICS,
  BLITZES, TOOLS, SLOT_RESULTS, SWORDTECHS, DANCES, LORES,
  NARRATION, STARTING_EQUIPMENT, STARTING_GOLD
};
