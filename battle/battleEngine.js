// battle/battleEngine.js
// Core battle state machine for FFE recreation.
// One Battle instance per room. Manages characters, teams, turns, damage.

'use strict';

const crypto = require('crypto');
const {
  CHARACTER_TYPES, SPELLS, ITEMS, WEAPONS, HELMETS, ARMOR, SHIELDS, RELICS,
  BLITZES, TOOLS, SLOT_RESULTS, SWORDTECHS, DANCES, LORES,
  NARRATION, STARTING_EQUIPMENT, STARTING_GOLD,
  WEAPON_EQUIP
} = require('./battleData');

// ---------------------------------------------------------------------------
// Character
// ---------------------------------------------------------------------------

function createCharacter(screenName, typeName) {
  const type = CHARACTER_TYPES[typeName];
  if (!type) return null;

  const equip = STARTING_EQUIPMENT[typeName] || {};
  const stats = { ...type.baseStats };

  const char = {
    screenName,
    typeName,
    type: type.name,
    className: type.className,
    level: 1,
    exp: 0,
    gold: STARTING_GOLD,
    // Current / Max
    hp: stats.hp,
    maxHp: stats.hp,
    mp: stats.mp,
    maxMp: stats.mp,
    // Combat stats
    bpower: stats.bpower,
    mpower: stats.mpower,
    defense: stats.defense,
    mdefense: stats.mdefense,
    speed: stats.speed,
    evade: stats.evade,
    mblock: stats.mblock,
    // Equipment
    equipment: { ...equip },
    // Items (max 4 slots)
    items: [],
    // Status effects: Map<status, {duration, data}>
    status: {},
    // Team assignment
    team: 0,
    // Alive
    alive: true,
    // Morph state (Terra)
    morphActive: false,
    morphTimer: 0,
    morphCooldown: 0,
    // Runic state (Celes)
    runicActive: false,
    // Retort state (Cyan)
    retortActive: false,
    // Dance state (Mog)
    danceActive: null,
    // Rage state (Gau)
    rageActive: false,
    // Action taken this round
    acted: false
  };

  // Apply equipment bonuses
  recalcStats(char);
  char.hp = char.maxHp;
  char.mp = char.maxMp;

  return char;
}

function recalcStats(char) {
  const type = CHARACTER_TYPES[char.typeName];
  if (!type) return;

  const base = type.baseStats;
  const growth = type.growth;
  const lvl = char.level;

  // Base stats + level growth
  char.maxHp = Math.floor(base.hp + growth.hp * (lvl - 1));
  char.maxMp = Math.floor(base.mp + growth.mp * (lvl - 1));
  char.bpower = Math.floor(base.bpower + growth.bpower * (lvl - 1));
  char.mpower = Math.floor(base.mpower + growth.mpower * (lvl - 1));
  char.defense = Math.floor(base.defense + growth.defense * (lvl - 1));
  char.mdefense = Math.floor(base.mdefense + growth.mdefense * (lvl - 1));
  char.speed = Math.floor(base.speed + growth.speed * (lvl - 1));
  char.evade = base.evade;
  char.mblock = base.mblock;

  // Equipment bonuses
  const eq = char.equipment;
  if (eq.weapon && WEAPONS[eq.weapon]) {
    // Weapon bpower added during damage calc, not to base stat
  }
  if (eq.shield && SHIELDS[eq.shield]) {
    const s = SHIELDS[eq.shield];
    char.defense += s.defense;
    char.mdefense += s.mdefense;
    char.evade += s.evade || 0;
  }
  if (eq.helmet && HELMETS[eq.helmet]) {
    const h = HELMETS[eq.helmet];
    char.defense += h.defense;
    char.mdefense += h.mdefense;
  }
  if (eq.armor && ARMOR[eq.armor]) {
    const a = ARMOR[eq.armor];
    char.defense += a.defense;
    char.mdefense += a.mdefense;
  }

  // Relic effects
  const relics = [eq.relic1, eq.relic2].filter(Boolean).map(r => RELICS[r]).filter(Boolean);
  for (const relic of relics) {
    if (relic.effect === 'hpBoost') char.maxHp = Math.floor(char.maxHp * 1.5);
    if (relic.effect === 'mpBoost') char.maxMp = Math.floor(char.maxMp * 1.5);
  }

  // Cap HP/MP to max
  if (char.hp > char.maxHp) char.hp = char.maxHp;
  if (char.mp > char.maxMp) char.mp = char.maxMp;
}

function hasRelic(char, effectName) {
  const eq = char.equipment;
  const r1 = eq.relic1 && RELICS[eq.relic1];
  const r2 = eq.relic2 && RELICS[eq.relic2];
  return (r1 && r1.effect === effectName) || (r2 && r2.effect === effectName);
}

// ---------------------------------------------------------------------------
// Battle
// ---------------------------------------------------------------------------

class Battle {
  constructor(roomName, gmScreenName) {
    this.roomName = roomName;
    this.gm = gmScreenName;
    this.active = false;
    this.characters = new Map(); // screenName -> character
    this.roundNumber = 0;
    this.turnQueue = [];
    this.started = false;
  }

  // Add character to battle
  addCharacter(char) {
    this.characters.set(char.screenName.toLowerCase(), char);
  }

  getCharacter(screenName) {
    return this.characters.get(screenName.toLowerCase()) || null;
  }

  getAlive() {
    return Array.from(this.characters.values()).filter(c => c.alive);
  }

  getTeams() {
    const teams = {};
    for (const c of this.characters.values()) {
      if (!teams[c.team]) teams[c.team] = [];
      teams[c.team].push(c);
    }
    return teams;
  }

  getAliveTeams() {
    const teams = {};
    for (const c of this.getAlive()) {
      if (!teams[c.team]) teams[c.team] = [];
      teams[c.team].push(c);
    }
    return teams;
  }

  // Start battle
  start() {
    const teams = this.getAliveTeams();
    const teamKeys = Object.keys(teams);
    if (teamKeys.length < 2) {
      return ['At least two players on different teams are required to start a game.'];
    }

    this.active = true;
    this.started = true;
    this.roundNumber = 1;

    const lines = [NARRATION.battleStart];

    // Apply relic auto-buffs
    for (const char of this.characters.values()) {
      if (hasRelic(char, 'autoHaste')) {
        char.status.haste = { duration: -1 };
        lines.push(narrate(NARRATION.slotWin, { name: char.screenName, effect: 'Haste activates!' })
          .replace(NARRATION.slotWin, `${char.screenName}'s Running Shoes activate Haste!`));
        lines.push(`${char.screenName}'s Running Shoes activate Haste!`);
      }
      if (hasRelic(char, 'autoRegen')) {
        char.status.regen = { duration: -1 };
        lines.push(`${char.screenName}'s Cure Ring activates Regen!`);
      }
    }

    // Build turn queue sorted by speed
    this.buildTurnQueue();

    return lines;
  }

  buildTurnQueue() {
    const alive = this.getAlive();
    this.turnQueue = alive
      .map(c => ({
        screenName: c.screenName,
        speed: c.speed + (c.status.haste ? 5 : 0) - (c.status.slow ? 3 : 0)
      }))
      .sort((a, b) => b.speed - a.speed)
      .map(e => e.screenName);
  }

  // Check if battle should end
  checkEnd() {
    const teams = this.getAliveTeams();
    const teamKeys = Object.keys(teams);

    if (teamKeys.length <= 1) {
      this.active = false;
      const lines = [];
      if (teamKeys.length === 1) {
        const winTeam = teamKeys[0];
        lines.push(narrate(NARRATION.teamWin, { team: winTeam }));
        // Award EXP/Gold
        const losers = Array.from(this.characters.values()).filter(c => !c.alive);
        const baseExp = losers.length * 50 + this.roundNumber * 10;
        const baseGold = losers.length * 30 + this.roundNumber * 5;
        for (const winner of teams[winTeam]) {
          winner.exp += baseExp;
          winner.gold += baseGold;
          lines.push(narrate(NARRATION.expGain, { name: winner.screenName, exp: baseExp, gold: baseGold }));
          // Level up check
          const levelLines = checkLevelUp(winner);
          lines.push(...levelLines);
        }
      } else {
        lines.push(NARRATION.allPerished);
      }
      lines.push(NARRATION.battleEnd);
      return lines;
    }
    return null;
  }

  // Process status effect ticks at start of a character's turn
  tickStatus(char) {
    const lines = [];
    if (!char.alive) return lines;

    // Poison tick
    if (char.status.poison) {
      const dmg = Math.max(1, Math.floor(char.maxHp * 0.0625));
      char.hp -= dmg;
      lines.push(narrate(NARRATION.poisonTick, { name: char.screenName, dmg }));
      if (char.hp <= 0) {
        char.hp = 0;
        char.alive = false;
        lines.push(narrate(NARRATION.attackDeath, { target: char.screenName }));
      }
    }

    // Regen tick
    if (char.status.regen && char.alive) {
      const heal = Math.max(1, Math.floor(char.maxHp * 0.0625));
      char.hp = Math.min(char.maxHp, char.hp + heal);
      lines.push(narrate(NARRATION.regenTick, { name: char.screenName, dmg: heal }));
    }

    // Condemned countdown
    if (char.status.condemned) {
      char.status.condemned.count--;
      if (char.status.condemned.count <= 0) {
        char.hp = 0;
        char.alive = false;
        delete char.status.condemned;
        lines.push(narrate(NARRATION.condemnedDie, { name: char.screenName }));
      } else {
        lines.push(narrate(NARRATION.condemnedTick, { name: char.screenName, count: char.status.condemned.count }));
      }
    }

    // Sleep wears off (random chance each turn)
    if (char.status.sleep) {
      if (Math.random() < 0.33) {
        delete char.status.sleep;
        lines.push(`${char.screenName} wakes up!`);
      } else {
        lines.push(`${char.screenName} is sleeping.`);
      }
    }

    // Morph timer (Terra)
    if (char.morphActive) {
      char.morphTimer--;
      if (char.morphTimer <= 0) {
        char.morphActive = false;
        char.morphCooldown = 3;
        lines.push(narrate(NARRATION.morphOff, { name: char.screenName }));
      }
    }
    if (char.morphCooldown > 0) {
      char.morphCooldown--;
    }

    return lines;
  }

  // Advance to next round
  nextRound() {
    this.roundNumber++;
    for (const c of this.characters.values()) {
      c.acted = false;
    }
    this.buildTurnQueue();
    return [`--- Round ${this.roundNumber} ---`];
  }

  // Check if all alive chars have acted
  allActed() {
    return this.getAlive().every(c => c.acted);
  }
}

// ---------------------------------------------------------------------------
// Target Resolution
// ---------------------------------------------------------------------------

function resolveTarget(battle, attacker, targetExpr) {
  const expr = (targetExpr || '').trim().toLowerCase();

  if (expr === 'foe') {
    const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
    if (enemies.length === 0) return { targets: [], error: 'No enemies left.' };
    return { targets: [enemies[crypto.randomInt(enemies.length)]] };
  }

  if (expr === 'friend') {
    const friends = battle.getAlive().filter(c => c.team === attacker.team);
    if (friends.length === 0) return { targets: [], error: 'No allies left.' };
    return { targets: [friends[crypto.randomInt(friends.length)]] };
  }

  if (expr === 'allfoe') {
    const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
    return { targets: enemies, multi: true };
  }

  if (expr === 'allfriend') {
    const friends = battle.getAlive().filter(c => c.team === attacker.team);
    return { targets: friends, multi: true };
  }

  // all(x) — target all members of team x
  const allMatch = expr.match(/^all\((\d+)\)$/);
  if (allMatch) {
    const teamNum = parseInt(allMatch[1]);
    const team = battle.getAlive().filter(c => c.team === teamNum);
    if (team.length === 0) return { targets: [], error: `No alive members on team ${teamNum}.` };
    return { targets: team, multi: true };
  }

  // By screen name
  const target = battle.getCharacter(expr);
  if (!target) return { targets: [], error: `${targetExpr} is not in the battle.` };
  if (!target.alive) return { targets: [], error: narrate(NARRATION.alreadyDead, { target: target.screenName }) };
  return { targets: [target] };
}

// ---------------------------------------------------------------------------
// Damage Calculation (FF6 formula)
// ---------------------------------------------------------------------------

function calcPhysicalDamage(attacker, defender, weaponBpower = 0) {
  // FF6: (BattlePower + WeaponPower) * (Level^2 * Vigor / 256 + 1) * random
  // Simplified for FFE:
  const totalPower = attacker.bpower + weaponBpower;
  const morphMult = attacker.morphActive ? 2 : 1;
  const baseDmg = totalPower * morphMult * (Math.pow(attacker.level, 2) / 256 + 1);

  // Defense reduction
  const defMult = defender.status.safe ? 0.5 : 1.0;
  const effectiveDef = defender.defense * defMult;
  let dmg = baseDmg * (256 - effectiveDef) / 256;

  // Relic boosts
  if (hasRelic(attacker, 'physBoost') || hasRelic(attacker, 'allBoost')) {
    dmg *= 1.25;
  }

  // Random variance +/- 16%
  dmg *= (0.84 + Math.random() * 0.32);

  return Math.max(1, Math.floor(dmg));
}

function calcMagicDamage(attacker, spellPower) {
  const morphMult = attacker.morphActive ? 2 : 1;
  const baseDmg = spellPower * morphMult * (attacker.mpower * attacker.level / 32 + 1);

  // Relic boosts
  let mult = 1.0;
  if (hasRelic(attacker, 'magicBoost')) mult *= 1.25;
  if (hasRelic(attacker, 'allBoost')) mult *= 1.125;

  // Random variance
  mult *= (0.84 + Math.random() * 0.32);

  return Math.max(1, Math.floor(baseDmg * mult));
}

function calcMagicDefense(defender, rawDmg) {
  const shellMult = defender.status.shell ? 0.5 : 1.0;
  const effectiveMDef = defender.mdefense * shellMult;
  const dmg = rawDmg * (256 - effectiveMDef) / 256;
  return Math.max(1, Math.floor(dmg));
}

function calcHeal(caster, spellPower) {
  const baseDmg = spellPower * (caster.mpower * caster.level / 32 + 1);
  const variance = 0.84 + Math.random() * 0.32;
  return Math.max(1, Math.floor(baseDmg * variance));
}

function doesHit(attacker, defender) {
  if (hasRelic(attacker, 'perfectHit')) return true;
  if (defender.status.vanish) return false; // Vanish = immune to physical
  const hitChance = 90 + attacker.level - defender.evade;
  return Math.random() * 100 < hitChance;
}

function doesMagicHit(defender) {
  if (defender.status.vanish) return true; // Vanish = vulnerable to magic
  if (hasRelic(defender, 'statusImmune')) return false;
  const hitChance = 80 - defender.mblock;
  return Math.random() * 100 < hitChance;
}

// ---------------------------------------------------------------------------
// Action Processing
// ---------------------------------------------------------------------------

function processAttack(battle, attacker, targetExpr) {
  const lines = [];

  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];
  if (attacker.status.stop) return [`${attacker.screenName} is stopped and unable to move.`];

  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) return [resolved.error];
  if (resolved.targets.length === 0) return [narrate(NARRATION.noTarget, { name: attacker.screenName })];

  const weapon = attacker.equipment.weapon ? WEAPONS[attacker.equipment.weapon] : null;
  const weaponPower = weapon ? weapon.bpower : 0;

  for (const target of resolved.targets) {
    if (!target.alive) {
      lines.push(narrate(NARRATION.alreadyDead, { target: target.screenName }));
      continue;
    }

    if (!doesHit(attacker, target)) {
      const missNarr = NARRATION.attackMiss[crypto.randomInt(NARRATION.attackMiss.length)];
      lines.push(narrate(missNarr, { name: attacker.screenName, target: target.screenName }));
      continue;
    }

    const dmg = calcPhysicalDamage(attacker, target, weaponPower);
    target.hp -= dmg;
    lines.push(narrate(NARRATION.attackHit, { name: attacker.screenName, target: target.screenName, dmg }));

    // Wake target from sleep on hit
    if (target.status.sleep) {
      delete target.status.sleep;
      lines.push(`${target.screenName} wakes up from the hit!`);
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
    }
  }

  attacker.acted = true;
  return lines;
}

function processCast(battle, attacker, targetExpr, spellName) {
  const lines = [];

  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];
  if (attacker.status.stop) return [`${attacker.screenName} is stopped and unable to move.`];
  if (attacker.status.mute) return [narrate(NARRATION.silenced, { name: attacker.screenName })];
  if (attacker.status.imp) return [narrate(NARRATION.impCast, { name: attacker.screenName })];

  const spellKey = spellName.toLowerCase();
  const spell = SPELLS[spellKey];
  if (!spell) return [`Unknown spell: ${spellName}. Type //battle spells to see available spells.`];

  const mpCost = hasRelic(attacker, 'oneMpCost') ? 1 : spell.mp;
  if (attacker.mp < mpCost) return [narrate(NARRATION.noMp, { name: attacker.screenName })];

  // Check for Runic absorption
  for (const c of battle.getAlive()) {
    if (c.runicActive && c !== attacker) {
      c.runicActive = false;
      const absorbed = Math.min(spell.mp, c.maxMp - c.mp);
      c.mp += absorbed;
      attacker.mp -= mpCost;
      lines.push(narrate(NARRATION.runicAbsorb, { name: c.screenName }));
      attacker.acted = true;
      return lines;
    }
  }

  attacker.mp -= mpCost;

  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) {
    attacker.mp += mpCost; // refund
    return [resolved.error];
  }

  for (const target of resolved.targets) {
    // Reflect check
    if (target.status.reflect && spell.type !== 'heal' && spell.type !== 'buff') {
      // Bounce to random enemy of the target
      const bounceTargets = battle.getAlive().filter(c => c.team !== target.team);
      if (bounceTargets.length > 0) {
        const bounce = bounceTargets[crypto.randomInt(bounceTargets.length)];
        lines.push(`${target.screenName} reflects the spell!`);
        lines.push(...applySpellToTarget(attacker, bounce, spell));
        continue;
      }
    }
    lines.push(...applySpellToTarget(attacker, target, spell));
  }

  attacker.acted = true;
  return lines;
}

function applySpellToTarget(attacker, target, spell) {
  const lines = [];

  switch (spell.type) {
    case 'damage': {
      const rawDmg = calcMagicDamage(attacker, spell.power);
      const dmg = calcMagicDefense(target, rawDmg);
      target.hp -= dmg;
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName, dmg }));
      if (spell.status && doesMagicHit(target)) {
        target.status[spell.status] = { duration: 3 };
        lines.push(`${target.screenName} is now ${spell.status}ed!`);
      }
      if (target.hp <= 0) {
        target.hp = 0;
        target.alive = false;
        lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
      }
      break;
    }
    case 'heal': {
      if (!target.alive) {
        lines.push(`${target.screenName} is dead and cannot be healed.`);
        break;
      }
      const heal = calcHeal(attacker, spell.power);
      target.hp = Math.min(target.maxHp, target.hp + heal);
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName, dmg: heal }));
      break;
    }
    case 'revive': {
      if (target.alive) {
        lines.push(`${target.screenName} is not dead.`);
        break;
      }
      target.alive = true;
      target.hp = Math.max(1, Math.floor(target.maxHp * (spell.revivePercent || 0.125)));
      target.status = {};
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    }
    case 'drain': {
      const rawDmg = calcMagicDamage(attacker, spell.power);
      const dmg = calcMagicDefense(target, rawDmg);
      target.hp -= dmg;
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg);
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName, dmg }));
      if (target.hp <= 0) {
        target.hp = 0;
        target.alive = false;
        lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
      }
      break;
    }
    case 'buff':
    case 'debuff':
    case 'status': {
      if (spell.type === 'debuff' || spell.type === 'status') {
        if (hasRelic(target, 'statusImmune')) {
          lines.push(`${target.screenName}'s Ribbon protects them!`);
          break;
        }
        if (!doesMagicHit(target)) {
          lines.push(`${spell.name} misses ${target.screenName}.`);
          break;
        }
      }
      if (target.status[spell.status]) {
        lines.push(narrate(NARRATION.alreadyStatus, { target: target.screenName }));
        break;
      }
      target.status[spell.status] = { duration: spell.type === 'buff' ? -1 : 3 };
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    }
    case 'gravity': {
      if (!doesMagicHit(target)) {
        lines.push(`${spell.name} misses ${target.screenName}.`);
        break;
      }
      const hpLoss = Math.floor(target.hp * (spell.fraction || 0.5));
      target.hp -= hpLoss;
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName, dmg: hpLoss }));
      if (target.hp <= 0) {
        target.hp = 0;
        target.alive = false;
        lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
      }
      break;
    }
    case 'instadeath': {
      if (hasRelic(target, 'statusImmune')) {
        lines.push(`${target.screenName}'s Ribbon protects them!`);
        break;
      }
      if (!doesMagicHit(target)) {
        lines.push(`${spell.name} misses ${target.screenName}.`);
        break;
      }
      target.hp = 0;
      target.alive = false;
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    }
    case 'mpdrain': {
      const drain = Math.min(target.mp, Math.max(1, calcMagicDamage(attacker, spell.power)));
      target.mp -= drain;
      attacker.mp = Math.min(attacker.maxMp, attacker.mp + drain);
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName, dmg: drain }));
      break;
    }
    case 'dispel': {
      target.status = {};
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    }
    case 'info': {
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName }));
      lines.push(`HP: ${target.hp}/${target.maxHp} | MP: ${target.mp}/${target.maxMp} | Def: ${target.defense} | MDef: ${target.mdefense}`);
      break;
    }
    case 'cure': {
      if (spell.cures) {
        delete target.status[spell.cures];
      }
      lines.push(narrate(spell.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    }
  }
  return lines;
}

function processItem(battle, attacker, targetExpr, itemName) {
  const lines = [];

  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];

  const itemKey = itemName.toLowerCase().replace(/[\s-]/g, '');
  const item = ITEMS[itemKey];
  if (!item) return [`Unknown item: ${itemName}.`];

  // Check inventory
  const invIdx = attacker.items.findIndex(i => i === itemKey);
  if (invIdx === -1) return [`${attacker.screenName} doesn't have a ${item.name}.`];

  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) return [resolved.error];
  if (resolved.targets.length === 0) return ['No valid target.'];
  const target = resolved.targets[0];

  // Consume item
  attacker.items.splice(invIdx, 1);

  switch (item.type) {
    case 'heal':
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      target.hp = Math.min(target.maxHp, target.hp + item.value);
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName, val: item.value }));
      break;
    case 'fullhp':
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      target.hp = target.maxHp;
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    case 'mp':
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      target.mp = Math.min(target.maxMp, target.mp + item.value);
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName, val: item.value }));
      break;
    case 'revive':
      if (target.alive) { lines.push(`${target.screenName} is not dead.`); break; }
      target.alive = true;
      target.hp = Math.max(1, Math.floor(target.maxHp * item.value));
      target.status = {};
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    case 'cure':
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      delete target.status[item.cures];
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    case 'cureall':
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      target.status = {};
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    case 'fullall':
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      target.hp = target.maxHp;
      target.mp = target.maxMp;
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    case 'fullmp':
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      target.mp = target.maxMp;
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    case 'megalixir': {
      // Heal entire party
      const allies = battle.getAlive().filter(c => c.team === attacker.team);
      for (const ally of allies) {
        ally.hp = ally.maxHp;
        ally.mp = ally.maxMp;
      }
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
    }
    case 'throw': {
      // Throwable items (Shadow's specialty but anyone can use as item)
      if (!target.alive) { lines.push(`${target.screenName} is dead.`); break; }
      const throwDmg = Math.max(1, Math.floor(item.power * (attacker.bpower * attacker.level / 64 + 1) * (0.84 + Math.random() * 0.32)));
      target.hp -= throwDmg;
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName, dmg: throwDmg }));
      if (target.hp <= 0) {
        target.hp = 0;
        target.alive = false;
        lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
      }
      break;
    }
    case 'vanish':
      attacker.status.vanish = { duration: -1 };
      lines.push(narrate(item.narration, { name: attacker.screenName, target: target.screenName }));
      break;
  }

  attacker.acted = true;
  return lines;
}

// ---------------------------------------------------------------------------
// Character-specific abilities
// ---------------------------------------------------------------------------

function processMorph(battle, attacker) {
  if (attacker.typeName !== 'terra') return ['Only Terra can Morph.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];

  if (attacker.morphActive) {
    attacker.morphActive = false;
    attacker.morphCooldown = 3;
    attacker.acted = true;
    return [narrate(NARRATION.morphOff, { name: attacker.screenName })];
  }

  if (attacker.morphCooldown > 0) {
    return [narrate(NARRATION.morphNotReady, { name: attacker.screenName })];
  }

  attacker.morphActive = true;
  attacker.morphTimer = 4; // Lasts 4 turns
  attacker.acted = true;
  return [narrate(NARRATION.morphOn, { name: attacker.screenName })];
}

function processSteal(battle, attacker, targetExpr) {
  if (attacker.typeName !== 'locke') return ['Only Locke can Steal.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];

  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) return [resolved.error];
  const target = resolved.targets[0];
  if (!target || !target.alive) return ['No valid target.'];

  // 40% base chance, higher with Sneak Ring
  let chance = hasRelic(attacker, 'sneakRing') ? 0.65 : 0.40;
  attacker.acted = true;

  if (Math.random() < chance && target.items.length > 0) {
    const stolen = target.items.splice(crypto.randomInt(target.items.length), 1)[0];
    const itemData = ITEMS[stolen];
    attacker.items.push(stolen);
    return [narrate(NARRATION.stealSuccess, { name: attacker.screenName, target: target.screenName, item: itemData ? itemData.name : stolen })];
  }
  return [narrate(NARRATION.stealFail, { name: attacker.screenName, target: target.screenName })];
}

function processTools(battle, attacker, targetExpr, toolName) {
  if (attacker.typeName !== 'edgar') return ['Only Edgar can use Tools.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];

  const toolKey = toolName.toLowerCase().replace(/\s/g, '');
  const tool = TOOLS[toolKey];
  if (!tool) return [`Unknown tool: ${toolName}. Available: AutoCrossbow, Drill, Chainsaw, Flash, BioBlaster, NoiseBlaster, Debilitator.`];

  const lines = [];
  attacker.acted = true;

  if (tool.target === 'team') {
    // Hits an enemy team
    const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
    if (enemies.length === 0) return [narrate(NARRATION.noTarget, { name: attacker.screenName })];

    // Group by first enemy team found
    const targetTeam = enemies[0].team;
    const teamTargets = enemies.filter(c => c.team === targetTeam);

    if (tool.type === 'status') {
      for (const t of teamTargets) {
        if (doesMagicHit(t)) {
          t.status[tool.status] = { duration: 3 };
        }
      }
      if (toolKey === 'bioblaster') {
        lines.push(narrate(NARRATION.bioBlasterHit, { name: attacker.screenName, team: targetTeam }));
      } else {
        lines.push(narrate(NARRATION.noiseBlaster, { name: attacker.screenName, team: targetTeam }));
      }
    } else {
      const weapon = attacker.equipment.weapon ? WEAPONS[attacker.equipment.weapon] : null;
      const wp = weapon ? weapon.bpower : 0;
      for (const t of teamTargets) {
        const dmg = Math.floor(calcPhysicalDamage(attacker, t, wp) * tool.power);
        t.hp -= dmg;
        if (t.hp <= 0) { t.hp = 0; t.alive = false; }
      }
      if (toolKey === 'autocrossbow') {
        lines.push(narrate(NARRATION.crossbowHit, { name: attacker.screenName, team: targetTeam, dmg: '?' }));
      } else {
        lines.push(narrate(NARRATION.flashHit, { name: attacker.screenName, team: targetTeam, dmg: '?' }));
      }
    }
  } else {
    // Single target
    const resolved = resolveTarget(battle, attacker, targetExpr);
    if (resolved.error) return [resolved.error];
    const target = resolved.targets[0];
    if (!target || !target.alive) return ['No valid target.'];

    if (tool.canMiss && Math.random() < 0.2) {
      lines.push(narrate(NARRATION.chainsawMiss, { name: attacker.screenName, target: target.screenName }));
    } else {
      const weapon = attacker.equipment.weapon ? WEAPONS[attacker.equipment.weapon] : null;
      const wp = weapon ? weapon.bpower : 0;
      let dmg = Math.floor(calcPhysicalDamage(attacker, target, wp) * tool.power);
      if (tool.ignoreDefense) {
        // Recalc ignoring defense
        const totalPower = attacker.bpower + wp;
        dmg = Math.floor(totalPower * tool.power * (Math.pow(attacker.level, 2) / 256 + 1) * (0.84 + Math.random() * 0.32));
      }
      target.hp -= dmg;
      const key = toolKey === 'drill' ? 'drillHit' : 'chainsawHit';
      lines.push(narrate(NARRATION[key], { name: attacker.screenName, target: target.screenName, dmg }));
      if (target.hp <= 0) {
        target.hp = 0;
        target.alive = false;
        lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
      }
    }
  }

  return lines;
}

function processBlitz(battle, attacker, targetExpr, blitzName) {
  if (attacker.typeName !== 'sabin') return ['Only Sabin can use Blitz.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];

  const blitzKey = blitzName.toLowerCase().replace(/\s/g, '');
  const blitz = BLITZES[blitzKey];
  if (!blitz) return [`Unknown blitz: ${blitzName}. Available: Pummel, AuraBolt, Suplex, FireDance, Mantra, AirBlade, Spiraler, BumRush.`];

  if (attacker.level < blitz.level) {
    return [`${attacker.screenName} hasn't learned ${blitz.name} yet (requires level ${blitz.level}).`];
  }

  const lines = [];
  attacker.acted = true;

  if (blitz.type === 'sacrifice') {
    // Spiraler: sacrifice self, heal party
    const allies = battle.getAlive().filter(c => c.team === attacker.team && c !== attacker);
    const healPer = Math.floor(attacker.hp / Math.max(1, allies.length));
    for (const ally of allies) {
      ally.hp = Math.min(ally.maxHp, ally.hp + healPer);
    }
    attacker.hp = 0;
    attacker.alive = false;
    lines.push(narrate(NARRATION.spiraler, { name: attacker.screenName }));
    return lines;
  }

  if (blitz.type === 'heal') {
    // Mantra
    const allies = battle.getAlive().filter(c => c.team === attacker.team);
    const heal = Math.floor(calcHeal(attacker, attacker.mpower * blitz.power));
    for (const ally of allies) {
      ally.hp = Math.min(ally.maxHp, ally.hp + heal);
    }
    lines.push(narrate(NARRATION.mantraHeal, { name: attacker.screenName, dmg: heal }));
    return lines;
  }

  // Offensive blitzes
  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) return [resolved.error];
  const target = resolved.targets[0];
  if (!target || !target.alive) return ['No valid target.'];

  let dmg;
  if (blitz.type === 'physical') {
    const weapon = attacker.equipment.weapon ? WEAPONS[attacker.equipment.weapon] : null;
    const wp = weapon ? weapon.bpower : 0;
    dmg = Math.floor(calcPhysicalDamage(attacker, target, wp) * blitz.power);
  } else {
    dmg = Math.floor(calcMagicDefense(target, calcMagicDamage(attacker, attacker.mpower * blitz.power)));
  }

  target.hp -= dmg;

  // Choose narration
  const narrKey = blitzKey + 'Hit';
  const narrTemplate = NARRATION[narrKey] || `${attacker.screenName} uses ${blitz.name} on ${target.screenName} doing ${dmg} damage.`;
  lines.push(narrate(narrTemplate, { name: attacker.screenName, target: target.screenName, dmg }));

  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
  }

  return lines;
}

function processRunic(battle, attacker) {
  if (attacker.typeName !== 'celes') return ['Only Celes can use Runic.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];

  const weapon = attacker.equipment.weapon;
  if (!weapon || (WEAPONS[weapon] && WEAPONS[weapon].type !== 'sword')) {
    return [narrate(NARRATION.runicNoSword, { name: attacker.screenName })];
  }

  attacker.runicActive = true;
  attacker.acted = true;
  return [narrate(NARRATION.runicReady, { name: attacker.screenName })];
}

function processSlot(battle, attacker, targetExpr) {
  if (attacker.typeName !== 'setzer') return ['Only Setzer can use Slot.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];

  const lines = [];
  attacker.acted = true;

  // Weighted random: 20% jackpot, 80% consolation
  const roll = Math.random();
  if (roll < 0.20) {
    // Pick a jackpot result (not the miss)
    const jackpots = SLOT_RESULTS.filter(s => s.type !== 'consolation');
    const result = jackpots[crypto.randomInt(jackpots.length)];

    if (result.type === 'damage') {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) return [resolved.error];
      for (const target of resolved.targets) {
        const dmg = Math.floor(calcMagicDamage(attacker, attacker.mpower * result.power));
        target.hp -= dmg;
        lines.push(narrate(NARRATION.slotWin, { name: attacker.screenName, effect: `${result.narration} ${dmg} damage to ${target.screenName}!` }));
        if (target.hp <= 0) {
          target.hp = 0;
          target.alive = false;
          lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
        }
      }
    } else if (result.type === 'heal') {
      const allies = battle.getAlive().filter(c => c.team === attacker.team);
      const heal = calcHeal(attacker, attacker.mpower * result.power);
      for (const ally of allies) {
        ally.hp = Math.min(ally.maxHp, ally.hp + heal);
      }
      lines.push(narrate(NARRATION.slotWin, { name: attacker.screenName, effect: `${result.narration} Party healed for ${heal} HP!` }));
    }
  } else {
    // Consolation: recover a few HP
    const heal = crypto.randomInt(5, 25);
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    lines.push(narrate(NARRATION.slotMiss, { name: attacker.screenName, dmg: heal }));
  }

  return lines;
}

// ---------------------------------------------------------------------------
// Phase B Abilities: Throw, SwordTech, Rage, Dance, Lore, Sketch
// ---------------------------------------------------------------------------

function processThrow(battle, attacker, targetExpr, itemName) {
  if (attacker.typeName !== 'shadow') return ['Only Shadow can Throw.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];

  const itemKey = itemName.toLowerCase().replace(/[\s-]/g, '');
  const item = ITEMS[itemKey];
  if (!item) return [`Unknown item: ${itemName}.`];
  if (item.type !== 'throw') return [`${item.name} is not throwable.`];

  const invIdx = attacker.items.findIndex(i => i === itemKey);
  if (invIdx === -1) return [`${attacker.screenName} doesn't have a ${item.name}.`];

  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) return [resolved.error];
  const target = resolved.targets[0];
  if (!target || !target.alive) return ['No valid target.'];

  // Consume item
  attacker.items.splice(invIdx, 1);

  // Throw damage: higher than normal item usage since Shadow specializes
  const throwMult = 1.5; // Shadow's throw bonus
  const throwDmg = Math.max(1, Math.floor(
    item.power * throwMult * (attacker.bpower * attacker.level / 64 + 1) * (0.84 + Math.random() * 0.32)
  ));

  target.hp -= throwDmg;
  const lines = [narrate(NARRATION.throwHit, {
    name: attacker.screenName, target: target.screenName, item: item.name, dmg: throwDmg
  })];

  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    lines.push(narrate(NARRATION.attackDeath, { target: target.screenName }));
  }

  attacker.acted = true;
  return lines;
}

function processSwordTech(battle, attacker, targetExpr, techName) {
  if (attacker.typeName !== 'cyan') return ['Only Cyan can use Sword Techniques.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];

  // Check katana
  const weapon = attacker.equipment.weapon ? WEAPONS[attacker.equipment.weapon] : null;
  if (!weapon || weapon.type !== 'katana') {
    return [narrate(NARRATION.noKatana, { name: attacker.screenName })];
  }

  const techKey = techName.toLowerCase().replace(/[\s-]/g, '');
  const tech = SWORDTECHS[techKey];
  if (!tech) return [`Unknown sword technique: ${techName}. Available: ${Object.values(SWORDTECHS).map(t => t.name).join(', ')}`];
  if (tech.level > attacker.level) return [`${attacker.screenName} hasn't learned ${tech.name} yet (requires level ${tech.level}).`];

  const lines = [];
  attacker.acted = true;
  const wp = weapon.bpower;

  switch (tech.type) {
    case 'physical': {
      if (tech.target === 'single') {
        const resolved = resolveTarget(battle, attacker, targetExpr);
        if (resolved.error) return [resolved.error];
        const target = resolved.targets[0];
        if (!target || !target.alive) return ['No valid target.'];
        const dmg = Math.floor(calcPhysicalDamage(attacker, target, wp) * tech.power);
        target.hp -= dmg;
        lines.push(narrate(NARRATION.dispatchHit, { name: attacker.screenName, target: target.screenName, dmg }));
        if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
      } else if (tech.target === 'team') {
        const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
        if (enemies.length === 0) return [narrate(NARRATION.noTarget, { name: attacker.screenName })];
        const teamNum = enemies[0].team;
        for (const t of enemies) {
          const dmg = Math.floor(calcPhysicalDamage(attacker, t, wp) * tech.power);
          t.hp -= dmg;
          if (t.hp <= 0) { t.hp = 0; t.alive = false; }
        }
        lines.push(narrate(NARRATION.slashHit, { name: attacker.screenName, team: teamNum, dmg: '?' }));
      } else if (tech.target === 'random4') {
        const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
        if (enemies.length === 0) return [narrate(NARRATION.noTarget, { name: attacker.screenName })];
        const hitCount = tech.hits || 4;
        lines.push(narrate(techKey === 'quadraslam' ? NARRATION.quadraSlamHit : NARRATION.quadraSliceHit, { name: attacker.screenName }));
        for (let i = 0; i < hitCount; i++) {
          const aliveEnemies = enemies.filter(e => e.alive);
          if (aliveEnemies.length === 0) break;
          const t = aliveEnemies[crypto.randomInt(aliveEnemies.length)];
          const dmg = Math.floor(calcPhysicalDamage(attacker, t, wp) * tech.power);
          t.hp -= dmg;
          lines.push(`  Hit ${i + 1}: ${t.screenName} takes ${dmg} damage.`);
          if (t.hp <= 0) { t.hp = 0; t.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: t.screenName })); }
        }
      }
      break;
    }
    case 'counter': {
      // Retort: sets counter stance
      attacker.retortActive = true;
      lines.push(narrate(NARRATION.retortReady, { name: attacker.screenName }));
      break;
    }
    case 'drain': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) return [resolved.error];
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      const dmg = Math.floor(calcPhysicalDamage(attacker, target, wp) * tech.power);
      target.hp -= dmg;
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg);
      lines.push(narrate(NARRATION.empowererHit, { name: attacker.screenName, target: target.screenName, dmg }));
      if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
      break;
    }
    case 'status': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) return [resolved.error];
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      if (doesMagicHit(target)) {
        target.status[tech.status] = { duration: 3 };
        lines.push(narrate(NARRATION.stunnerHit, { name: attacker.screenName, target: target.screenName }));
      } else {
        lines.push(`${tech.name} misses ${target.screenName}.`);
      }
      break;
    }
    case 'instadeath': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) return [resolved.error];
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      if (doesMagicHit(target) && !hasRelic(target, 'statusImmune')) {
        target.hp = 0;
        target.alive = false;
        lines.push(narrate(NARRATION.cleaveHit, { name: attacker.screenName, target: target.screenName }));
      } else {
        lines.push(narrate(NARRATION.cleaveMiss, { name: attacker.screenName, target: target.screenName }));
      }
      break;
    }
  }

  return lines;
}

function processRage(battle, attacker, targetExpr) {
  if (attacker.typeName !== 'gau') return ['Only Gau can Rage.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];

  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) return [resolved.error];
  const target = resolved.targets[0];
  if (!target || !target.alive) return ['No valid target.'];

  const lines = [narrate(NARRATION.rageStart, { name: attacker.screenName })];

  // Rage: random powerful physical attack with occasional magic
  const rageType = Math.random();
  const weapon = attacker.equipment.weapon ? WEAPONS[attacker.equipment.weapon] : null;
  const wp = weapon ? weapon.bpower : 0;

  if (rageType < 0.6) {
    // Physical rage (60%)
    const power = 1.5 + Math.random() * 1.0; // 1.5x - 2.5x
    const dmg = Math.floor(calcPhysicalDamage(attacker, target, wp) * power);
    target.hp -= dmg;
    lines.push(narrate(NARRATION.rageAttack, { name: attacker.screenName, target: target.screenName, dmg }));
    if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
  } else if (rageType < 0.85) {
    // Elemental magic rage (25%)
    const elements = ['fire', 'ice', 'bolt', 'poison'];
    const elem = elements[crypto.randomInt(elements.length)];
    const spellPower = 30 + attacker.level * 2;
    const rawDmg = calcMagicDamage(attacker, spellPower);
    const dmg = calcMagicDefense(target, rawDmg);
    target.hp -= dmg;
    lines.push(`${attacker.screenName} rages with ${elem} breath dealing ${dmg} damage to ${target.screenName}!`);
    if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
  } else {
    // Self-buff rage (15%)
    const healed = Math.floor(attacker.maxHp * 0.15);
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + healed);
    lines.push(`${attacker.screenName} rages and recovers ${healed} HP!`);
  }

  attacker.rageActive = true;
  attacker.acted = true;
  return lines;
}

function processDance(battle, attacker, danceName) {
  if (attacker.typeName !== 'mog') return ['Only Mog can Dance.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];

  const danceKey = danceName.toLowerCase().replace(/[\s-]/g, '');
  const dance = DANCES[danceKey];
  if (!dance) return [`Unknown dance: ${danceName}. Available: ${Object.values(DANCES).map(d => d.name).join(', ')}`];

  const lines = [];

  // 50% chance to stumble if switching dances
  if (attacker.danceActive && attacker.danceActive !== danceKey && Math.random() < 0.5) {
    lines.push(narrate(NARRATION.danceFail, { name: attacker.screenName }));
    attacker.acted = true;
    return lines;
  }

  attacker.danceActive = danceKey;

  // Pick a random move from the 4 available
  const move = dance.moves[crypto.randomInt(dance.moves.length)];
  lines.push(narrate(NARRATION.danceStart, { name: attacker.screenName, dance: dance.name }));

  const weapon = attacker.equipment.weapon ? WEAPONS[attacker.equipment.weapon] : null;
  const wp = weapon ? weapon.bpower : 0;

  switch (move.type) {
    case 'magic':
    case 'physical': {
      if (move.target === 'team') {
        const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
        for (const t of enemies) {
          let dmg;
          if (move.type === 'magic') {
            dmg = calcMagicDefense(t, calcMagicDamage(attacker, Math.floor(move.power * 30)));
          } else {
            dmg = Math.floor(calcPhysicalDamage(attacker, t, wp) * move.power);
          }
          t.hp -= dmg;
          if (t.hp <= 0) { t.hp = 0; t.alive = false; }
        }
        lines.push(`${move.name} hits all enemies!`);
      } else {
        const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
        if (enemies.length === 0) { lines.push(narrate(NARRATION.noTarget, { name: attacker.screenName })); break; }
        const t = enemies[crypto.randomInt(enemies.length)];
        let dmg;
        if (move.type === 'magic') {
          dmg = calcMagicDefense(t, calcMagicDamage(attacker, Math.floor(move.power * 30)));
        } else {
          dmg = Math.floor(calcPhysicalDamage(attacker, t, wp) * move.power);
        }
        t.hp -= dmg;
        lines.push(`${move.name} hits ${t.screenName} for ${dmg} damage!`);
        if (t.hp <= 0) { t.hp = 0; t.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: t.screenName })); }
      }
      break;
    }
    case 'heal': {
      const allies = battle.getAlive().filter(c => c.team === attacker.team);
      const heal = Math.floor(calcHeal(attacker, Math.floor(move.power * 30)));
      for (const a of allies) {
        a.hp = Math.min(a.maxHp, a.hp + heal);
      }
      lines.push(`${move.name} heals the party for ${heal} HP!`);
      break;
    }
    case 'status': {
      const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
      if (enemies.length === 0) break;
      if (move.target === 'team') {
        for (const t of enemies) {
          if (doesMagicHit(t)) t.status[move.status] = { duration: 3 };
        }
        lines.push(`${move.name} affects all enemies!`);
      } else {
        const t = enemies[crypto.randomInt(enemies.length)];
        if (doesMagicHit(t)) {
          t.status[move.status] = { duration: 3 };
          lines.push(`${move.name} affects ${t.screenName}!`);
        } else {
          lines.push(`${move.name} misses!`);
        }
      }
      break;
    }
    case 'gravity': {
      const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
      if (enemies.length === 0) break;
      const t = enemies[crypto.randomInt(enemies.length)];
      if (doesMagicHit(t)) {
        const loss = Math.floor(t.hp * (move.fraction || 0.5));
        t.hp -= loss;
        lines.push(`${move.name} drains ${loss} HP from ${t.screenName}!`);
        if (t.hp <= 0) { t.hp = 0; t.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: t.screenName })); }
      } else {
        lines.push(`${move.name} misses!`);
      }
      break;
    }
    case 'instadeath': {
      const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
      if (enemies.length === 0) break;
      const t = enemies[crypto.randomInt(enemies.length)];
      if (doesMagicHit(t) && !hasRelic(t, 'statusImmune')) {
        t.hp = 0;
        t.alive = false;
        lines.push(`${move.name} strikes ${t.screenName} down!`);
      } else {
        lines.push(`${move.name} misses!`);
      }
      break;
    }
  }

  attacker.acted = true;
  return lines;
}

function processLore(battle, attacker, targetExpr, loreName) {
  if (attacker.typeName !== 'strago') return ['Only Strago can use Lore.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];
  if (attacker.status.mute) return [narrate(NARRATION.silenced, { name: attacker.screenName })];

  const loreKey = loreName.toLowerCase().replace(/[\s-]/g, '');
  const lore = LORES[loreKey];
  if (!lore) return [`Unknown lore: ${loreName}. Available: ${Object.values(LORES).map(l => l.name).join(', ')}`];
  if (lore.level > attacker.level) return [`${attacker.screenName} hasn't learned ${lore.name} yet (requires level ${lore.level}).`];

  const mpCost = hasRelic(attacker, 'oneMpCost') ? 1 :
                 hasRelic(attacker, 'halfMpCost') ? Math.ceil(lore.mp / 2) : lore.mp;
  if (attacker.mp < mpCost) return [narrate(NARRATION.noMp, { name: attacker.screenName })];

  attacker.mp -= mpCost;
  const lines = [];
  attacker.acted = true;

  switch (lore.type) {
    case 'damage': {
      if (lore.target === 'team') {
        const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
        for (const t of enemies) {
          const rawDmg = calcMagicDamage(attacker, lore.power);
          const dmg = calcMagicDefense(t, rawDmg);
          t.hp -= dmg;
          if (t.hp <= 0) { t.hp = 0; t.alive = false; }
        }
        lines.push(narrate(NARRATION.loreHit, { name: attacker.screenName, lore: lore.name, dmg: '(all)' }));
      } else {
        const resolved = resolveTarget(battle, attacker, targetExpr);
        if (resolved.error) { attacker.mp += mpCost; return [resolved.error]; }
        const target = resolved.targets[0];
        if (!target || !target.alive) return ['No valid target.'];
        const rawDmg = calcMagicDamage(attacker, lore.power);
        const dmg = calcMagicDefense(target, rawDmg);
        target.hp -= dmg;
        lines.push(narrate(NARRATION.loreHit, { name: attacker.screenName, lore: lore.name, dmg }));
        if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
      }
      break;
    }
    case 'fixed': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) { attacker.mp += mpCost; return [resolved.error]; }
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      target.hp -= lore.fixedDmg;
      lines.push(narrate(NARRATION.blowfishHit, { name: attacker.screenName, target: target.screenName }));
      if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
      break;
    }
    case 'buff': {
      const allies = battle.getAlive().filter(c => c.team === attacker.team);
      for (const a of allies) {
        a.status[lore.status] = { duration: -1 };
      }
      lines.push(narrate(NARRATION.loreBuff, { name: attacker.screenName, lore: lore.name }));
      break;
    }
    case 'heal': {
      const allies = battle.getAlive().filter(c => c.team === attacker.team);
      const heal = Math.floor(attacker.hp * 0.5); // Pearl Wind heals based on caster's current HP
      for (const a of allies) {
        a.hp = Math.min(a.maxHp, a.hp + heal);
      }
      lines.push(narrate(NARRATION.pearlWindHit, { name: attacker.screenName }));
      break;
    }
    case 'revenge': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) { attacker.mp += mpCost; return [resolved.error]; }
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      // Revenge: damage = (maxHP - currentHP)
      const dmg = Math.max(1, attacker.maxHp - attacker.hp);
      target.hp -= dmg;
      lines.push(narrate(NARRATION.revengeHit, { name: attacker.screenName, target: target.screenName, dmg }));
      if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
      break;
    }
    case 'exploder': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) { attacker.mp += mpCost; return [resolved.error]; }
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      // Exploder: sacrifice self, damage = caster's current HP
      const dmg = attacker.hp;
      attacker.hp = 0;
      attacker.alive = false;
      target.hp -= dmg;
      lines.push(narrate(NARRATION.exploderHit, { name: attacker.screenName, target: target.screenName, dmg }));
      if (target.hp <= 0) { target.hp = 0; target.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: target.screenName })); }
      break;
    }
    case 'sacrifice': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) { attacker.mp += mpCost; return [resolved.error]; }
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      // Pep Up: fully heal target, caster dies
      target.hp = target.maxHp;
      target.mp = target.maxMp;
      target.status = {};
      attacker.hp = 0;
      attacker.alive = false;
      lines.push(narrate(NARRATION.pepUpHit, { name: attacker.screenName, target: target.screenName }));
      break;
    }
    case 'roulette': {
      // Random kill - picks any alive char (including allies!)
      const all = battle.getAlive();
      if (all.length === 0) break;
      const victim = all[crypto.randomInt(all.length)];
      if (hasRelic(victim, 'statusImmune')) {
        lines.push(`${victim.screenName}'s Ribbon protects them from Roulette!`);
      } else {
        victim.hp = 0;
        victim.alive = false;
        lines.push(narrate(NARRATION.rouletteHit, { name: attacker.screenName, target: victim.screenName }));
      }
      break;
    }
    case 'status': {
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) { attacker.mp += mpCost; return [resolved.error]; }
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      if (doesMagicHit(target) && !hasRelic(target, 'statusImmune')) {
        target.status[lore.status] = { duration: lore.status === 'condemned' ? { count: 5 } : 3 };
        if (lore.status === 'condemned') {
          target.status.condemned = { count: 5 };
          lines.push(narrate(NARRATION.condemnedHit, { name: attacker.screenName, target: target.screenName }));
        } else {
          lines.push(`${attacker.screenName} uses ${lore.name} on ${target.screenName}!`);
        }
      } else {
        lines.push(`${lore.name} misses ${target.screenName}.`);
      }
      break;
    }
    case 'leveled': {
      // Affects enemies whose level is divisible by the divisor
      const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
      let affected = 0;
      for (const t of enemies) {
        if (t.level % lore.divisor === 0 && !hasRelic(t, 'statusImmune')) {
          if (lore.status === 'death') {
            t.hp = 0; t.alive = false;
          } else if (lore.power > 0) {
            const rawDmg = calcMagicDamage(attacker, lore.power);
            const dmg = calcMagicDefense(t, rawDmg);
            t.hp -= dmg;
            if (t.hp <= 0) { t.hp = 0; t.alive = false; }
          } else {
            t.status[lore.status] = { duration: 3 };
          }
          affected++;
        }
      }
      lines.push(`${attacker.screenName} uses ${lore.name}! ${affected} enemies affected.`);
      break;
    }
    case 'multistatus': {
      // Sour Mouth: inflict multiple statuses
      const resolved = resolveTarget(battle, attacker, targetExpr);
      if (resolved.error) { attacker.mp += mpCost; return [resolved.error]; }
      const target = resolved.targets[0];
      if (!target || !target.alive) return ['No valid target.'];
      if (doesMagicHit(target) && !hasRelic(target, 'statusImmune')) {
        const badStatuses = ['mute', 'imp', 'poison', 'sleep'];
        for (const s of badStatuses) {
          target.status[s] = { duration: 3 };
        }
        lines.push(`${attacker.screenName} uses ${lore.name} on ${target.screenName}! Multiple afflictions!`);
      } else {
        lines.push(`${lore.name} misses ${target.screenName}.`);
      }
      break;
    }
  }

  return lines;
}

function processSketch(battle, attacker, targetExpr) {
  if (attacker.typeName !== 'relm') return ['Only Relm can Sketch.'];
  if (!attacker.alive) return [narrate(NARRATION.alreadyDead, { target: attacker.screenName })];
  if (attacker.status.sleep) return [`${attacker.screenName} is sleeping and cannot act.`];

  const resolved = resolveTarget(battle, attacker, targetExpr);
  if (resolved.error) return [resolved.error];
  const target = resolved.targets[0];
  if (!target || !target.alive) return ['No valid target.'];

  // 65% success rate
  if (Math.random() < 0.35) {
    attacker.acted = true;
    return [narrate(NARRATION.sketchFail, { name: attacker.screenName, target: target.screenName })];
  }

  // Sketch copies a random attack from target
  const lines = [narrate(NARRATION.sketchSuccess, { name: attacker.screenName, target: target.screenName })];
  
  // Determine attack based on target's character type
  const weapon = target.equipment.weapon ? WEAPONS[target.equipment.weapon] : null;
  const wp = weapon ? weapon.bpower : 0;
  
  // Sketch does physical damage using target's power scaled by Relm's magic
  const sketchPower = (attacker.mpower + target.bpower) / 2;
  const dmg = Math.max(1, Math.floor(
    sketchPower * (attacker.level * attacker.level / 256 + 1) * (0.84 + Math.random() * 0.32)
  ));
  
  // Deal damage to a random enemy
  const enemies = battle.getAlive().filter(c => c.team !== attacker.team);
  if (enemies.length > 0) {
    const victim = enemies[crypto.randomInt(enemies.length)];
    victim.hp -= dmg;
    lines.push(`The sketch attacks ${victim.screenName} for ${dmg} damage!`);
    if (victim.hp <= 0) { victim.hp = 0; victim.alive = false; lines.push(narrate(NARRATION.attackDeath, { target: victim.screenName })); }
  }

  attacker.acted = true;
  return lines;
}

// ---------------------------------------------------------------------------
// Status command
// ---------------------------------------------------------------------------

function getStatus(char) {
  const weapon = char.equipment.weapon ? WEAPONS[char.equipment.weapon] : null;
  const statusList = Object.keys(char.status).join(', ') || 'None';
  return [
    `--- ${char.screenName} (${char.className}) ---`,
    `HP: ${char.hp}/${char.maxHp}  |  MP: ${char.mp}/${char.maxMp}  |  Level: ${char.level}`,
    `BPow: ${char.bpower}  MPow: ${char.mpower}  Def: ${char.defense}  MDef: ${char.mdefense}  Spd: ${char.speed}`,
    `Weapon: ${weapon ? weapon.name : 'None'}  |  Gold: ${char.gold}  |  EXP: ${char.exp}`,
    `Items: ${char.items.map(i => ITEMS[i] ? ITEMS[i].name : i).join(', ') || 'None'}`,
    `Status: ${statusList}`
  ];
}

// ---------------------------------------------------------------------------
// Level Up
// ---------------------------------------------------------------------------

function checkLevelUp(char) {
  const lines = [];
  // Simple EXP table: level N requires N * 100 EXP
  const expNeeded = char.level * 100;
  while (char.exp >= expNeeded) {
    char.exp -= char.level * 100;
    char.level++;
    recalcStats(char);
    char.hp = char.maxHp;
    char.mp = char.maxMp;
    lines.push(narrate(NARRATION.levelUp, { name: char.screenName, level: char.level }));
  }
  return lines;
}

// ---------------------------------------------------------------------------
// Narration Helper
// ---------------------------------------------------------------------------

function narrate(template, vars = {}) {
  let text = template;
  for (const [key, val] of Object.entries(vars)) {
    text = text.replace(new RegExp(`\\[${key}\\]`, 'g'), String(val));
  }
  return text;
}

// ---------------------------------------------------------------------------
// Room Battle Manager
// ---------------------------------------------------------------------------

// Map of roomName -> Battle
const battles = new Map();

function getBattle(roomName) {
  return battles.get(roomName) || null;
}

function createBattle(roomName, gmScreenName) {
  const battle = new Battle(roomName, gmScreenName);
  battles.set(roomName, battle);
  return battle;
}

function endBattle(roomName) {
  battles.delete(roomName);
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

module.exports = {
  createCharacter, recalcStats, hasRelic,
  Battle, createBattle, getBattle, endBattle,
  resolveTarget,
  calcPhysicalDamage, calcMagicDamage, calcMagicDefense, calcHeal,
  processAttack, processCast, processItem,
  processMorph, processSteal, processTools, processBlitz, processRunic, processSlot,
  processThrow, processSwordTech, processRage, processDance, processLore, processSketch,
  getStatus, checkLevelUp, narrate
};
