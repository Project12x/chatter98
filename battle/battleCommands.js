// battle/battleCommands.js
// Chat command parser and router for FFE battle system.
// Parses //battle and / prefixed commands, delegates to battleEngine.

'use strict';

const engine = require('./battleEngine');
const passwords = require('./battlePasswords');
const { CHARACTER_TYPES, SPELLS, ITEMS, WEAPONS } = require('./battleData');

// ---------------------------------------------------------------------------
// Command Parser
// ---------------------------------------------------------------------------

/**
 * Parse a chat message for battle commands.
 * Returns { handled: boolean, messages: string[] }
 */
function handleBattleCommand(text, user, roomName, allUsers) {
  const trimmed = text.trim();

  // //battle commands (GM/setup)
  if (trimmed.startsWith('//battle')) {
    return handleBattleSetup(trimmed.slice(8).trim(), user, roomName, allUsers);
  }

  // / commands (in-battle actions) — only during active battle
  if (trimmed.startsWith('/')) {
    return handleBattleAction(trimmed, user, roomName);
  }

  return { handled: false, messages: [] };
}

// ---------------------------------------------------------------------------
// //battle setup commands
// ---------------------------------------------------------------------------

function handleBattleSetup(args, user, roomName, allUsers) {
  const parts = args.split(/\s+/);
  const sub = (parts[0] || '').toLowerCase();

  switch (sub) {
    case 'start': return cmdStart(user, roomName);
    case 'create': return cmdCreate(parts.slice(1), user, roomName, allUsers);
    case 'load': return cmdLoad(parts.slice(1), user, roomName);
    case 'save': return cmdSave(parts.slice(1), user, roomName);
    case 'team': return cmdTeam(parts.slice(1), user, roomName);
    case 'status': return cmdStatus(parts.slice(1), user, roomName);
    case 'end': return cmdEnd(user, roomName);
    case 'clear': return cmdClear(user, roomName);
    case 'help': return cmdHelp();
    case 'spells': return cmdSpells();
    case 'items': return cmdItems();
    case 'chars': return cmdChars();
    case 'buy': return cmdBuy(parts.slice(1), user, roomName);
    default:
      return { handled: true, messages: ['Unknown battle command. Type //battle help for a list of commands.'] };
  }
}

function cmdStart(user, roomName) {
  let battle = engine.getBattle(roomName);
  if (!battle) {
    battle = engine.createBattle(roomName, user.screenName);
    return { handled: true, messages: [
      `${user.screenName} has initiated Final Fantasy Extreme!`,
      'Use //battle create (screenname) (character) to create characters.',
      'Use //battle team (screenname) (number) to assign teams.',
      'Use //battle start again when ready to begin the battle.'
    ]};
  }

  if (battle.started && battle.active) {
    return { handled: true, messages: ['Battle is already in progress!'] };
  }

  if (battle.characters.size < 2) {
    return { handled: true, messages: ['Need at least 2 characters. Use //battle create (screenname) (character).'] };
  }

  const lines = battle.start();
  return { handled: true, messages: lines };
}

function cmdCreate(parts, user, roomName, allUsers) {
  let battle = engine.getBattle(roomName);
  if (!battle) {
    battle = engine.createBattle(roomName, user.screenName);
  }
  if (battle.active) {
    return { handled: true, messages: ['Cannot create characters during an active battle.'] };
  }

  // //battle create ScreenName CharType
  // Screen name may contain spaces, character type is always last word
  if (parts.length < 2) {
    return { handled: true, messages: [
      'Usage: //battle create (screenname) (character)',
      'Characters: ' + Object.values(CHARACTER_TYPES).map(c => c.name).join(', ')
    ]};
  }

  const charType = parts[parts.length - 1].toLowerCase();
  const screenName = parts.slice(0, -1).join(' ');

  if (!CHARACTER_TYPES[charType]) {
    return { handled: true, messages: [
      `Unknown character type: ${charType}`,
      'Available: ' + Object.values(CHARACTER_TYPES).map(c => c.name).join(', ')
    ]};
  }

  const char = engine.createCharacter(screenName, charType);
  if (!char) {
    return { handled: true, messages: ['Failed to create character.'] };
  }

  battle.addCharacter(char);

  const type = CHARACTER_TYPES[charType];
  return { handled: true, messages: [
    `${screenName} created as ${type.name} (${type.className}).`,
    `HP: ${char.hp}/${char.maxHp} | MP: ${char.mp}/${char.maxMp} | Special: ${type.specialCmd}`,
    `${type.description}`
  ]};
}

function cmdLoad(parts, user, roomName) {
  let battle = engine.getBattle(roomName);
  if (!battle) {
    battle = engine.createBattle(roomName, user.screenName);
  }
  if (battle.active) {
    return { handled: true, messages: ['Cannot load characters during an active battle.'] };
  }

  // //battle load ScreenName Password
  if (parts.length < 2) {
    return { handled: true, messages: ['Usage: //battle load (screenname) (password)'] };
  }

  const password = parts[parts.length - 1];
  const screenName = parts.slice(0, -1).join(' ');

  const decoded = passwords.decode(password);
  if (!decoded) {
    return { handled: true, messages: ['Invalid password. Check and try again.'] };
  }

  const char = engine.createCharacter(screenName, decoded.typeName);
  if (!char) {
    return { handled: true, messages: ['Failed to create character from password.'] };
  }

  passwords.applyPassword(char, decoded);
  engine.recalcStats(char);
  char.hp = char.maxHp;
  char.mp = char.maxMp;

  battle.addCharacter(char);

  const type = CHARACTER_TYPES[decoded.typeName];
  return { handled: true, messages: [
    `${screenName} loaded as Level ${char.level} ${type.name} (${type.className}).`,
    `HP: ${char.hp}/${char.maxHp} | MP: ${char.mp}/${char.maxMp} | Gold: ${char.gold}`
  ]};
}

function cmdSave(parts, user, roomName) {
  const battle = engine.getBattle(roomName);
  if (!battle) return { handled: true, messages: ['No battle in this room.'] };

  // //battle save ScreenName
  const screenName = parts.join(' ') || user.screenName;
  const char = battle.getCharacter(screenName);
  if (!char) {
    return { handled: true, messages: [`${screenName} is not in the battle.`] };
  }

  const password = passwords.encode(char);
  return { handled: true, messages: [
    `Password for ${char.screenName} (${char.type} Lv${char.level}):`,
    password
  ]};
}

function cmdTeam(parts, user, roomName) {
  const battle = engine.getBattle(roomName);
  if (!battle) return { handled: true, messages: ['No battle setup. Use //battle start first.'] };
  if (battle.active) return { handled: true, messages: ['Cannot change teams during active battle.'] };

  // //battle team ScreenName TeamNumber
  if (parts.length < 2) {
    return { handled: true, messages: ['Usage: //battle team (screenname) (team number)'] };
  }

  const teamNum = parseInt(parts[parts.length - 1]);
  if (isNaN(teamNum) || teamNum < 0 || teamNum > 29) {
    return { handled: true, messages: ['Team number must be 0-29.'] };
  }

  const screenName = parts.slice(0, -1).join(' ');
  const char = battle.getCharacter(screenName);
  if (!char) {
    return { handled: true, messages: [`${screenName} is not in the battle.`] };
  }

  char.team = teamNum;
  return { handled: true, messages: [`${char.screenName} assigned to Team ${teamNum}.`] };
}

function cmdStatus(parts, user, roomName) {
  const battle = engine.getBattle(roomName);
  if (!battle) return { handled: true, messages: ['No battle in this room.'] };

  const screenName = parts.join(' ') || user.screenName;
  const char = battle.getCharacter(screenName);
  if (!char) {
    // Show all characters
    const lines = ['--- Battle Status ---'];
    const teams = battle.getTeams();
    for (const [teamNum, members] of Object.entries(teams)) {
      lines.push(`Team ${teamNum}:`);
      for (const c of members) {
        const alive = c.alive ? '' : ' (deceased)';
        lines.push(`  ${c.screenName} - ${c.type} Lv${c.level} HP:${c.hp}/${c.maxHp} MP:${c.mp}/${c.maxMp}${alive}`);
      }
    }
    return { handled: true, messages: lines };
  }

  return { handled: true, messages: engine.getStatus(char) };
}

function cmdEnd(user, roomName) {
  const battle = engine.getBattle(roomName);
  if (!battle) return { handled: true, messages: ['No battle in this room.'] };

  engine.endBattle(roomName);
  return { handled: true, messages: ['The battle has been ended by ' + user.screenName + '.'] };
}

function cmdClear(user, roomName) {
  const battle = engine.getBattle(roomName);
  if (!battle) return { handled: true, messages: ['No battle data to clear.'] };
  if (battle.active) {
    return { handled: true, messages: ['Cannot clear characters during an active battle. Use //battle end first.'] };
  }

  const count = battle.characters.size;
  engine.endBattle(roomName);
  return { handled: true, messages: [`${count} character(s) cleared from memory by ${user.screenName}.`] };
}

function cmdHelp() {
  return { handled: true, messages: [
    '--- Final Fantasy Extreme Commands ---',
    'Setup: //battle start | //battle create (name) (char) | //battle load (name) (pw)',
    '       //battle team (name) (num) | //battle save (name) | //battle end',
    'Info:  //battle status [name] | //battle spells | //battle items | //battle chars',
    'Shop:  //battle buy (name) item (itemname) | //battle buy (name) weapon (weaponname)',
    'Fight: /att-(target) | /cast-(target)-(spell) | /item-(target)-(item) | /defend',
    'Terra: /morph  |  Locke: /steal-(target)',
    'Edgar: /tools-(target)-(tool)  |  Sabin: /blitz-(target)-(blitz)',
    'Celes: /runic  |  Setzer: /slot-(target)',
    'Shadow: /throw-(target)-(item)  |  Cyan: /swordtech-(target)-(tech)',
    'Gau: /rage-(target)  |  Mog: /dance-(dancename)',
    'Strago: /lore-(target)-(lorename)  |  Relm: /sketch-(target)',
    'Targets: screenname | foe | friend | all(X) | allfoe | allfriend'
  ]};
}

function cmdSpells() {
  const lines = ['--- Available Spells ---'];
  for (const [key, spell] of Object.entries(SPELLS)) {
    lines.push(`${spell.name} (${spell.mp} MP) - ${spell.type === 'damage' ? 'DMG' : spell.type.toUpperCase()}`);
  }
  return { handled: true, messages: lines };
}

function cmdItems() {
  const lines = ['--- Available Items ---'];
  for (const [key, item] of Object.entries(ITEMS)) {
    lines.push(`${item.name} (${item.cost} GP) - ${item.type}`);
  }
  return { handled: true, messages: lines };
}

function cmdChars() {
  const lines = ['--- Character Types ---'];
  for (const [key, type] of Object.entries(CHARACTER_TYPES)) {
    lines.push(`${type.name} (${type.className}) - Special: ${type.specialCmd}`);
  }
  return { handled: true, messages: lines };
}

function cmdBuy(parts, user, roomName) {
  const battle = engine.getBattle(roomName);
  if (!battle) return { handled: true, messages: ['No battle in this room.'] };

  // //battle buy ScreenName item/weapon ItemName
  if (parts.length < 3) {
    return { handled: true, messages: ['Usage: //battle buy (name) item (itemname) OR //battle buy (name) weapon (weaponname)'] };
  }

  // Find where 'item' or 'weapon' keyword is
  let buyType = null;
  let buyIdx = -1;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].toLowerCase();
    if (p === 'item' || p === 'weapon' || p === 'helmet' || p === 'armor' || p === 'shield' || p === 'relic') {
      buyType = p;
      buyIdx = i;
      break;
    }
  }

  if (!buyType || buyIdx < 1) {
    return { handled: true, messages: ['Usage: //battle buy (name) item/weapon/armor/helmet/shield/relic (name)'] };
  }

  const screenName = parts.slice(0, buyIdx).join(' ');
  const itemName = parts.slice(buyIdx + 1).join(' ').toLowerCase().replace(/[\s-]/g, '');

  const char = battle.getCharacter(screenName);
  if (!char) return { handled: true, messages: [`${screenName} is not in the battle.`] };

  if (buyType === 'item') {
    const item = ITEMS[itemName];
    if (!item) return { handled: true, messages: [`Unknown item: ${parts.slice(buyIdx + 1).join(' ')}`] };
    if (char.items.length >= 4) return { handled: true, messages: [`${char.screenName} already has 4 items (max).`] };
    if (char.gold < item.cost) return { handled: true, messages: [`Not enough gold. Need ${item.cost}, have ${char.gold}.`] };
    char.gold -= item.cost;
    char.items.push(itemName);
    return { handled: true, messages: [`${char.screenName} bought ${item.name} for ${item.cost} GP. Gold: ${char.gold}`] };
  }

  if (buyType === 'weapon') {
    const weapon = WEAPONS[itemName];
    if (!weapon) return { handled: true, messages: [`Unknown weapon: ${parts.slice(buyIdx + 1).join(' ')}`] };
    if (char.gold < weapon.cost) return { handled: true, messages: [`Not enough gold. Need ${weapon.cost}, have ${char.gold}.`] };
    char.gold -= weapon.cost;
    char.equipment.weapon = itemName;
    engine.recalcStats(char);
    return { handled: true, messages: [`${char.screenName} equipped ${weapon.name} for ${weapon.cost} GP. Gold: ${char.gold}`] };
  }

  return { handled: true, messages: ['Buy type not yet implemented. Use: item, weapon.'] };
}

// ---------------------------------------------------------------------------
// / action commands (during battle)
// ---------------------------------------------------------------------------

function handleBattleAction(text, user, roomName) {
  const battle = engine.getBattle(roomName);
  if (!battle || !battle.active) {
    return { handled: false, messages: [] }; // Not a battle command if no active battle
  }

  const char = battle.getCharacter(user.screenName);
  if (!char) return { handled: true, messages: ['You are not in this battle.'] };
  if (!char.alive) return { handled: true, messages: [`${char.screenName} is dead and cannot act.`] };
  if (char.acted) return { handled: true, messages: ['You have already acted this round. Wait for the next round.'] };

  // Parse /command-arg1-arg2 format
  // Split on first dash after command name
  const cmdText = text.slice(1); // Remove leading /
  let lines = [];

  if (cmdText.startsWith('att-') || cmdText === 'att') {
    const target = cmdText.slice(4) || 'foe';
    lines = engine.processAttack(battle, char, target);
  }
  else if (cmdText.startsWith('cast-')) {
    // /cast-target-spellname
    const rest = cmdText.slice(5);
    const dashIdx = rest.indexOf('-');
    if (dashIdx === -1) {
      return { handled: true, messages: ['Usage: /cast-(target)-(spellname)'] };
    }
    const target = rest.slice(0, dashIdx);
    const spell = rest.slice(dashIdx + 1);
    lines = engine.processCast(battle, char, target, spell);
  }
  else if (cmdText.startsWith('item-')) {
    // /item-target-itemname
    const rest = cmdText.slice(5);
    const dashIdx = rest.indexOf('-');
    if (dashIdx === -1) {
      return { handled: true, messages: ['Usage: /item-(target)-(itemname)'] };
    }
    const target = rest.slice(0, dashIdx);
    const item = rest.slice(dashIdx + 1);
    lines = engine.processItem(battle, char, target, item);
  }
  else if (cmdText === 'morph') {
    lines = engine.processMorph(battle, char);
  }
  else if (cmdText.startsWith('steal-')) {
    const target = cmdText.slice(6);
    lines = engine.processSteal(battle, char, target);
  }
  else if (cmdText.startsWith('tools-')) {
    const rest = cmdText.slice(6);
    const dashIdx = rest.indexOf('-');
    if (dashIdx === -1) {
      return { handled: true, messages: ['Usage: /tools-(target)-(toolname)'] };
    }
    const target = rest.slice(0, dashIdx);
    const tool = rest.slice(dashIdx + 1);
    lines = engine.processTools(battle, char, target, tool);
  }
  else if (cmdText.startsWith('blitz-')) {
    const rest = cmdText.slice(6);
    const dashIdx = rest.indexOf('-');
    if (dashIdx === -1) {
      return { handled: true, messages: ['Usage: /blitz-(target)-(blitzname)'] };
    }
    const target = rest.slice(0, dashIdx);
    const blitz = rest.slice(dashIdx + 1);
    lines = engine.processBlitz(battle, char, target, blitz);
  }
  else if (cmdText === 'runic') {
    lines = engine.processRunic(battle, char);
  }
  else if (cmdText.startsWith('slot-') || cmdText === 'slot') {
    const target = cmdText.slice(5) || 'foe';
    lines = engine.processSlot(battle, char, target);
  }
  else if (cmdText === 'defend') {
    char.acted = true;
    char.defense = Math.floor(char.defense * 1.5);
    lines = [`${char.screenName} assumes a defensive stance.`];
  }
  // Phase B abilities
  else if (cmdText.startsWith('throw-')) {
    const rest = cmdText.slice(6);
    const dashIdx = rest.indexOf('-');
    if (dashIdx === -1) {
      return { handled: true, messages: ['Usage: /throw-(target)-(itemname)'] };
    }
    const target = rest.slice(0, dashIdx);
    const item = rest.slice(dashIdx + 1);
    lines = engine.processThrow(battle, char, target, item);
  }
  else if (cmdText.startsWith('swordtech-')) {
    const rest = cmdText.slice(10);
    const dashIdx = rest.indexOf('-');
    if (dashIdx === -1) {
      return { handled: true, messages: ['Usage: /swordtech-(target)-(techname)'] };
    }
    const target = rest.slice(0, dashIdx);
    const tech = rest.slice(dashIdx + 1);
    lines = engine.processSwordTech(battle, char, target, tech);
  }
  else if (cmdText.startsWith('rage-') || cmdText === 'rage') {
    const target = cmdText.slice(5) || 'foe';
    lines = engine.processRage(battle, char, target);
  }
  else if (cmdText.startsWith('dance-')) {
    const danceName = cmdText.slice(6);
    lines = engine.processDance(battle, char, danceName);
  }
  else if (cmdText.startsWith('lore-')) {
    const rest = cmdText.slice(5);
    const dashIdx = rest.indexOf('-');
    if (dashIdx === -1) {
      return { handled: true, messages: ['Usage: /lore-(target)-(lorename)'] };
    }
    const target = rest.slice(0, dashIdx);
    const lore = rest.slice(dashIdx + 1);
    lines = engine.processLore(battle, char, target, lore);
  }
  else if (cmdText.startsWith('sketch-')) {
    const target = cmdText.slice(7);
    lines = engine.processSketch(battle, char, target);
  }
  else {
    return { handled: false, messages: [] };
  }

  // Status ticks happen when char acts
  const tickLines = battle.tickStatus(char);
  lines.push(...tickLines);

  // Check end of round
  if (battle.allActed()) {
    lines.push(...battle.nextRound());
    // Tick all statuses at round start
    for (const c of battle.getAlive()) {
      lines.push(...battle.tickStatus(c));
    }
  }

  // Check battle end
  const endLines = battle.checkEnd();
  if (endLines) {
    lines.push(...endLines);
    engine.endBattle(roomName);
  }

  return { handled: true, messages: lines };
}

module.exports = { handleBattleCommand };
