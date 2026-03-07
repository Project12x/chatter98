// battle/battleData.js
// Static game data extracted from FF.EXE binary + oocities.org/ffextreme website.
// Phase A: 6 characters, ~20 spells, 10 items, starter equipment.

'use strict';

// ---------------------------------------------------------------------------
// Character Types (Phase A: 6 of 12)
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
  }
};

// ---------------------------------------------------------------------------
// Spells (Phase A: ~20 core spells)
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
             narration: '[name] casts Vanish and [target] slowly vanishes.' }
};

// ---------------------------------------------------------------------------
// Items (Phase A: 10 core items)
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
                narration: '[name] uses a Remedy and [target] is fully cured.' }
};

// ---------------------------------------------------------------------------
// Weapons (Phase A: starter + mid-tier per character)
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
  trump:         { name: 'Trump',         cost: 13000, bpower: 90,  type: 'gamble' }
};

// Which character types can equip which weapon types
const WEAPON_EQUIP = {
  terra:  ['sword', 'knife'],
  locke:  ['sword', 'knife'],
  edgar:  ['sword', 'spear'],
  sabin:  ['claw'],
  celes:  ['sword', 'knife'],
  setzer: ['gamble']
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
// Relics (Phase A: a selection of key relics)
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
                  description: 'Auto-Regen at battle start.' }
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
  setzer: { weapon: 'cards',        shield: null,       helmet: 'bandana',    armor: 'leatherarmor', relic1: null, relic2: null }
};

// Starting gold
const STARTING_GOLD = 500;

module.exports = {
  CHARACTER_TYPES, SPELLS, ITEMS,
  WEAPONS, WEAPON_EQUIP, HELMETS, ARMOR, SHIELDS, RELICS,
  BLITZES, TOOLS, SLOT_RESULTS,
  NARRATION, STARTING_EQUIPMENT, STARTING_GOLD
};
