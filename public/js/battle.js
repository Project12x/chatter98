// public/js/battle.js
// Client-side battle message formatting for FFE.
// Detects battle narration in OnlineHost messages and applies CSS classes.

(function () {
  'use strict';

  // Pattern matchers for narration types
  const DAMAGE_PATTERNS = [
    /doing \d+ damage/i,
    /saps \d+ HP/i,
    /losing \d+ HP/i,
    /\d+ damage to/i
  ];

  const HEAL_PATTERNS = [
    /healed for \d+ HP/i,
    /recovers? \d+ (?:HP|MP)/i,
    /wounds are.*healed/i,
    /HP is fully restored/i,
    /MP is restored/i,
    /is revived/i
  ];

  const DEATH_PATTERNS = [
    /is slain/i,
    /is killed/i,
    /dies\./i,
    /\(deceased\)/i,
    /time has run out/i
  ];

  const STATUS_PATTERNS = [
    /casts (?:Haste|Slow|Sleep|Poison|Safe|Shell|Regen|Rflect|Vanish|Bserk|Mute|Muddle|Stop|Float)/i,
    /is now reflecting/i,
    /slowly vanishes/i,
    /falls? asleep/i,
    /is slowed/i,
    /speed is increased/i,
    /is poisoned/i,
    /is confused/i,
    /is silenced/i,
    /cannot cast spells/i,
    /absorbs the spell/i,
    /Ribbon protects/i,
    /suffers from the poison/i
  ];

  const ANNOUNCE_PATTERNS = [
    /^The battle has started/i,
    /^The battle has ended/i,
    /^Team \d+ is victorious/i,
    /^--- Round \d+ ---$/,
    /^All combatants have perished/i,
    /Final Fantasy Extreme/i
  ];

  const VICTORY_PATTERNS = [
    /gains a level/i,
    /gains \d+ EXP/i,
    /is victorious/i
  ];

  /**
   * Classify a battle message and return the appropriate CSS class.
   */
  function classifyBattleMessage(text) {
    for (const p of ANNOUNCE_PATTERNS) {
      if (p.test(text)) return 'battle-announce';
    }
    for (const p of VICTORY_PATTERNS) {
      if (p.test(text)) return 'battle-victory';
    }
    for (const p of DEATH_PATTERNS) {
      if (p.test(text)) return 'battle-death';
    }
    for (const p of DAMAGE_PATTERNS) {
      if (p.test(text)) return 'battle-damage';
    }
    for (const p of HEAL_PATTERNS) {
      if (p.test(text)) return 'battle-heal';
    }
    for (const p of STATUS_PATTERNS) {
      if (p.test(text)) return 'battle-status';
    }
    return 'battle-narration';
  }

  /**
   * Check if text looks like battle narration.
   */
  function isBattleMessage(text) {
    // Battle messages contain recognizable patterns
    const battleKeywords = [
      'casts', 'attacks', 'damage', 'healed', 'revived', 'slain',
      'is slowed', 'is poisoned', 'dodges', 'misses',
      'battle has', 'Round', 'Team', 'victorious', 'gains',
      'morphs', 'steals', 'Drill', 'Chainsaw', 'crossbow',
      'Blitz', 'Slot', 'Runic', 'pummels', 'AuraBolt',
      'suplexes', 'Fire Dance', 'Bum Rush', 'Mantra',
      'Final Fantasy Extreme', 'assigned to Team',
      'created as', 'loaded as', 'Password for',
      'equipped', 'bought'
    ];
    return battleKeywords.some(k => text.includes(k));
  }

  // Expose for use by chat.js
  window.battleUI = {
    classifyBattleMessage,
    isBattleMessage
  };
})();
