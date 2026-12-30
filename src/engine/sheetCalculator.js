import {
  LEVELS_TABLE,
  COMBAT_STYLES,
  FUTURES,
  ANCESTRIES,
  ORIGINS,
  GRIMOIRE_TYPES,
  SQUADS,
  SKILLS_OFFICIAL,
  KNIGHT_RANKS,
  DAMAGE_STEPS,
} from '../data/rulesBase';
import {
  PCM_GRADES,
  PCM_BASE_EFFECTS,
  PCM_PARAMETERS,
  PCM_EXTRAS,
  PCM_LIMITATIONS,
} from '../data/pcmCatalog';
import { ALL_ABILITIES, DEFECTS_CATALOG } from '../data/abilitiesCatalog';

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const formatSigned = (n) => (n >= 0 ? `+${n}` : `${n}`);

export function stepDamageDice(diceStr, steps = 0) {
  const idx = DAMAGE_STEPS.indexOf(diceStr);
  if (idx === -1 || steps === 0) return diceStr;
  const clamped = Math.max(0, Math.min(DAMAGE_STEPS.length - 1, idx + steps));
  return DAMAGE_STEPS[clamped];
}

export function calculateSpellMetrics(spell, { level, isSignature = false, grimoireTypeId = 'trevo_3' }) {
  const name = (spell?.name || '').trim();
  if (!name) {
    return {
      isEmpty: true,
      basePcm: 0,
      paramsPcm: 0,
      extrasPcm: 0,
      limitsPcm: 0,
      pcmTotal: 0,
      diceCount: 0,
      grade: null,
      gradeLabel: 'Livre',
      basePmCost: 0,
      extraPmCost: 0,
      finalPmCost: 0,
      status: 'Disponível',
      warnings: [],
      isValid: true,
    };
  }

  let basePcm = 0;
  let paramsPcm = 0;
  let extrasPcm = 0;
  let limitsPcm = 0;
  let extraPmFromLimits = 0;
  let diceCount = 0;
  let minGradeRequired = 1;

  if (spell.mode === 'manual') {
    basePcm = Math.max(0, num(spell.manualBasePcm));
    paramsPcm = num(spell.manualParamsPcm);
    limitsPcm = Math.abs(num(spell.manualLimitsPcm));
  } else {
    (spell.effects || []).forEach((ef) => {
      const def = PCM_BASE_EFFECTS.find((item) => item.id === ef.id);
      if (!def) return;
      const qty = Math.max(1, num(ef.qty, 1));
      basePcm += def.pcmPerUnit * qty;
      if (def.countsAsDice) diceCount += qty;
      if (def.minGrade > minGradeRequired) minGradeRequired = def.minGrade;
    });

    const exec = PCM_PARAMETERS.execution.find((p) => p.id === (spell.executionId || 'padrao'));
    const range = PCM_PARAMETERS.range.find((p) => p.id === (spell.rangeId || 'curto'));
    const area = PCM_PARAMETERS.targetArea.find((p) => p.id === (spell.targetAreaId || 'alvo_1'));
    const dur = PCM_PARAMETERS.duration.find((p) => p.id === (spell.durationId || 'instantanea'));
    paramsPcm = (exec?.pcm || 0) + (range?.pcm || 0) + (area?.pcm || 0) + (dur?.pcm || 0);

    (spell.extras || []).forEach((ex) => {
      const def = PCM_EXTRAS.find((item) => item.id === ex.id);
      if (!def) return;
      const stacks = Math.max(1, Math.min(def.maxStacks, num(ex.stacks, 1)));
      extrasPcm += def.pcm * stacks;
    });

    (spell.limitations || []).forEach((lim) => {
      const def = PCM_LIMITATIONS.find((item) => item.id === lim.id);
      if (!def) return;
      const stacks = Math.max(1, Math.min(def.maxStacks, num(lim.stacks, 1)));
      limitsPcm += def.pcmReturn * stacks;
      extraPmFromLimits += (def.extraPmCost || 0) * stacks;
    });
  }

  const pcmTotal = Math.max(0, basePcm + paramsPcm + extrasPcm - limitsPcm);
  const signatureAllowance = grimoireTypeId === 'trevo_3' && isSignature ? 1 : 0;

  let gradeObj = null;
  if (pcmTotal >= 2) {
    if (minGradeRequired <= 1 && pcmTotal <= 6 + signatureAllowance) {
      gradeObj = PCM_GRADES[0];
    } else if (minGradeRequired <= 2 && pcmTotal <= 11 + signatureAllowance) {
      gradeObj = PCM_GRADES[1];
    } else if (pcmTotal <= 16 + signatureAllowance) {
      gradeObj = PCM_GRADES[2];
    }
  }

  const warnings = [];
  let status = 'OK';

  if (pcmTotal < 2) {
    status = '<2 PCM';
    warnings.push('Toda magia deve custar no mínimo 2 PCM finais.');
  } else if (!gradeObj) {
    status = '>16 PCM';
    warnings.push('Excede o teto de 16 PCM do Livro Base (Grau 3).');
  } else {
    if (level < gradeObj.minLevel) {
      status = `Bloq. Nv${gradeObj.minLevel}+`;
      warnings.push(`${gradeObj.label} exige Nível ${gradeObj.minLevel}+.`);
    }
    if (diceCount > gradeObj.diceCap) {
      status = 'Teto Dados';
      warnings.push(`Excede o teto de ${gradeObj.diceCap} dados para ${gradeObj.label}.`);
    }
    if (limitsPcm > gradeObj.limitCap) {
      status = 'Teto Limit.';
      warnings.push(`Limitações (${limitsPcm} PCM) excedem o teto de ${gradeObj.limitCap} PCM para ${gradeObj.label}.`);
    }
  }

  const basePmCost = gradeObj ? gradeObj.basePm : 0;
  const signatureDiscount = grimoireTypeId === 'trevo_3' && isSignature && basePmCost > 0 ? 1 : 0;
  const finalPmCost = basePmCost > 0 ? Math.max(1, basePmCost + extraPmFromLimits - signatureDiscount) : 0;

  return {
    isEmpty: false,
    basePcm,
    paramsPcm,
    extrasPcm,
    limitsPcm,
    pcmTotal,
    diceCount,
    grade: gradeObj?.grade || null,
    gradeLabel: gradeObj ? gradeObj.label : pcmTotal < 2 ? '<2 PCM' : '>16 PCM',
    basePmCost,
    extraPmCost: extraPmFromLimits,
    finalPmCost,
    status,
    warnings,
    isValid: warnings.length === 0,
  };
}

export function calculateSheet(sheet) {
  const level = Math.max(1, Math.min(10, Math.floor(num(sheet?.level, 1))));
  const levelData = LEVELS_TABLE[level - 1];
  const nextLevelData = LEVELS_TABLE[level] || null;
  const bp = levelData.bp;

  const style = COMBAT_STYLES.find((s) => s.id === sheet?.styleId) || COMBAT_STYLES[0];
  const future = FUTURES.find((f) => f.id === sheet?.futureId) || FUTURES[1];
  const ancestry = ANCESTRIES.find((a) => a.id === sheet?.ancestryId) || ANCESTRIES[0];
  const origin = ORIGINS.find((o) => o.id === sheet?.originId) || ORIGINS[0];
  const squad = SQUADS.find((s) => s.id === sheet?.squadId) || SQUADS[SQUADS.length - 1];
  const grimoire = GRIMOIRE_TYPES.find((g) => g.id === sheet?.grimoireTypeId) || GRIMOIRE_TYPES[0];
  const antimagia = Boolean(sheet?.antimagia || ancestry.requiresAntimagia);

  const armorEquipped = Boolean(sheet?.armor?.equipped && sheet?.armor?.category !== 'Nenhuma');
  const shieldEquipped = Boolean(sheet?.shield?.equipped && sheet?.shield?.type !== 'Nenhum');
  const focusEquipped = Boolean(sheet?.focus?.equipped);

  const activeMods = {
    attrs: { FOR: 0, DES: 0, CON: 0, INT: 0, SAB: 0, CAR: 0 },
    pvPerLevel: (future.pvPerLevelBonus || 0) + (ancestry.pvPerLevelBonus || 0),
    pvFlat: ancestry.pvFlatBonus || 0,
    pmPerLevel: ancestry.pmPerLevelBonus || 0,
    speedM: 0,
    defense: 0,
    rdPassive: 0,
    initiative: 0,
    dodge: 0,
    block: 0,
    pcmBonus: ancestry.pcmBonusNv1 || 0,
    pagesBonus: 0,
    skills: {},
    flags: {
      pernaDebilitada: false,
    },
  };

  const addSkillMod = (skillId, value) => {
    activeMods.skills[skillId] = (activeMods.skills[skillId] || 0) + value;
  };

  if (style.id === 'combatente') {
    if (sheet?.combatenteStance === 'guarda_ferro') {
      activeMods.defense += 1;
      activeMods.rdPassive += 2;
    }
    if (level >= 7) {
      activeMods.rdPassive += 2;
    }
  }

  if (squad.id === 'louva_a_deus_verdes') {
    activeMods.initiative += 1;
  }

  const tierSteps = level >= 9 ? 3 : level >= 5 ? 2 : 1;
  if (grimoire.id === 'trevo_3') {
    activeMods.pcmBonus += 2 * tierSteps;
  }
  if (grimoire.id === 'grimorio_duplo') {
    activeMods.pcmBonus += 3 * tierSteps;
    activeMods.pagesBonus += 2;
  }
  if (ancestry.hasVinculoElemental) {
    activeMods.pcmBonus += 2 * tierSteps;
  }

  if (antimagia && level >= 3) {
    activeMods.initiative += 2;
    addSkillMod('percepcao', 2);
  }

  const peleDeManaUnlocked = level >= 5;
  const peleDeManaActive = peleDeManaUnlocked && Boolean(sheet?.peleDeManaActive);
  if (peleDeManaActive) {
    activeMods.rdPassive += bp;
    activeMods.speedM += 3;
  }

  const zonaDeManaUnlocked = level >= 10;
  const zonaDeManaActive = zonaDeManaUnlocked && Boolean(sheet?.zonaDeManaActive);

  const selectedAbilityIds = new Set(sheet?.abilityIds || []);
  selectedAbilityIds.forEach((id) => {
    const ab = ALL_ABILITIES.find((item) => item.id === id);
    if (!ab) return;
    const m = ab.mods || {};
    if (m.pvPerLevel) activeMods.pvPerLevel += m.pvPerLevel;
    if (m.pmPerLevel) activeMods.pmPerLevel += m.pmPerLevel;
    if (m.speedM) activeMods.speedM += m.speedM;
    if (m.defense) activeMods.defense += m.defense;
    if (m.rdPassive) activeMods.rdPassive += m.rdPassive;
    if (m.initiative) activeMods.initiative += m.initiative;
    if (m.dodge) activeMods.dodge += m.dodge;
    if (m.block) activeMods.block += m.block;
    if (m.pcmBonus) activeMods.pcmBonus += m.pcmBonus;
    if (m.pagesBonus) activeMods.pagesBonus += m.pagesBonus;
    if (m.skills) {
      Object.entries(m.skills).forEach(([k, val]) => addSkillMod(k, val));
    }

    if (ab.conditionalFlag === 'casca_dura' && !armorEquipped) {
      activeMods.rdPassive += bp;
    }
    if (ab.conditionalFlag === 'bloqueador') {
      activeMods.block += bp;
      if (shieldEquipped) activeMods.defense += 1;
    }
    if (ab.conditionalFlag === 'preparado') {
      activeMods.initiative += bp;
    }
  });

  const selectedDefectIds = new Set(sheet?.defectIds || []);
  selectedDefectIds.forEach((id) => {
    const def = DEFECTS_CATALOG.find((item) => item.id === id);
    if (!def) return;
    const m = def.mods || {};
    if (m.pvPerLevel) activeMods.pvPerLevel += m.pvPerLevel;
    if (m.speedM) activeMods.speedM += m.speedM;
    if (m.skills) {
      Object.entries(m.skills).forEach(([k, val]) => addSkillMod(k, val));
    }
    if (def.conditionalFlag === 'perna_debilitada') {
      activeMods.flags.pernaDebilitada = true;
    }
  });

  if (future.id === 'plebeu') {
    addSkillMod('furtividade', 2);
  }

  const attributes = {};
  ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'].forEach((key) => {
    const raw = sheet?.attributes?.[key] || { base: 10, bonus: 0 };
    const base = num(raw.base, 10);
    const bonus = num(raw.bonus, 0);
    const catalog = activeMods.attrs[key] || 0;
    const total = base + bonus + catalog;
    const mod = Math.floor((total - 10) / 2);
    attributes[key] = { base, bonus, catalog, total, mod };
  });

  if (style.id === 'especialista') {
    const initAttrKey = sheet?.especialistaInitAttr === 'SAB' ? 'SAB' : 'INT';
    activeMods.initiative += attributes[initAttrKey].mod;
  }

  const exhaustion = Math.max(0, Math.min(6, Math.floor(num(sheet?.exhaustion, 0))));
  const exhaustionPenD20 = -2 * exhaustion;
  const exhaustionPenCd = -2 * exhaustion;
  const exhaustionPenSpeedM = -1.5 * exhaustion;
  const exhaustionStatus =
    exhaustion === 0 ? 'Normal' : exhaustion < 6 ? `Exausto (Nv ${exhaustion})` : 'Colapso (Fatal)';

  const pvBaseCalc =
    style.pvNv1 +
    attributes.CON.mod +
    (level - 1) * (style.pvPerLevel + attributes.CON.mod) +
    level * activeMods.pvPerLevel +
    activeMods.pvFlat;

  const pvMax = Math.max(level, pvBaseCalc) + num(sheet?.pvBonusExtra, 0);

  let pmMax = 0;
  let pviMax = 0;
  if (antimagia) {
    pviMax =
      6 +
      attributes.CON.mod +
      (level - 1) * Math.max(2, 3 + attributes.CON.mod) +
      num(sheet?.pviBonusExtra, 0);
  } else {
    const pmBase = 12 + attributes.INT.mod + (level - 1) * Math.max(4, 6 + attributes.INT.mod);
    pmMax =
      Math.floor(pmBase * future.multPmBase) +
      level * (future.bonusPmPerLevel + activeMods.pmPerLevel) +
      num(sheet?.pmBonusExtra, 0);
  }

  const armorDefense = armorEquipped ? num(sheet.armor.defenseBonus) : 0;
  const armorRd = armorEquipped ? num(sheet.armor.rdPassive) : 0;
  const armorPenalty = armorEquipped ? num(sheet.armor.penalty) : 0;

  const shieldDefense = shieldEquipped ? num(sheet.shield.defenseBonus) : 0;
  const shieldRdBlock = shieldEquipped ? num(sheet.shield.rdBlock) : 0;
  const shieldPenalty = shieldEquipped ? num(sheet.shield.penalty) : 0;
  const totalArmorPenalty = armorPenalty + shieldPenalty;

  const focusAttackBonus = focusEquipped ? num(sheet.focus.attackBonus) : 0;
  const focusCdBonus = focusEquipped ? num(sheet.focus.cdBonus) : 0;

  const carryMaxKg =
    attributes.FOR.total * 10 + (origin.carryBonusKg || 0) + num(sheet?.carryBonusExtra, 0);

  const weaponsWeight = (sheet?.weapons || []).reduce((acc, w) => acc + num(w.weight), 0);
  const alchemyWeight = (sheet?.alchemy || []).reduce(
    (acc, i) => acc + num(i.qty, 1) * num(i.unitWeight),
    0
  );
  const inventoryWeight = (sheet?.inventory || []).reduce(
    (acc, i) => acc + num(i.qty, 1) * num(i.unitWeight),
    0
  );
  const carryCurrentKg = Number(
    (
      (armorEquipped ? num(sheet.armor.weight) : 0) +
      (shieldEquipped ? num(sheet.shield.weight) : 0) +
      (focusEquipped ? num(sheet.focus.weight) : 0) +
      weaponsWeight +
      alchemyWeight +
      inventoryWeight
    ).toFixed(2)
  );
  const isOverloaded = carryCurrentKg > carryMaxKg;

  const speedBase = sheet?.speedBaseOverride !== null && sheet?.speedBaseOverride !== undefined
    ? num(sheet.speedBaseOverride, ancestry.speedM)
    : ancestry.speedM;
  const speedPreExhaustion = activeMods.flags.pernaDebilitada
    ? Math.max(4.5, speedBase + activeMods.speedM)
    : speedBase + activeMods.speedM;
  const overloadSpeedPen = isOverloaded && !ancestry.ignoreOverloadSpeed ? -3 : 0;
  const speedEffectiveM = Math.max(0, speedPreExhaustion + overloadSpeedPen + exhaustionPenSpeedM);

  const defensePassive =
    10 +
    attributes.DES.mod +
    armorDefense +
    shieldDefense +
    num(sheet?.defenseHabBonus, 0) +
    activeMods.defense;

  const rdPassive = armorRd + activeMods.rdPassive;
  const dodgeTotal = defensePassive + 2 + bp + activeMods.dodge;
  const blockTotal =
    rdPassive + bp + Math.max(0, attributes.FOR.mod) + shieldRdBlock + activeMods.block;

  const castingAttrKey = antimagia ? 'FOR' : 'INT';
  const castingMod = attributes[castingAttrKey].mod;

  const magicAttack =
    bp +
    castingMod +
    focusAttackBonus +
    exhaustionPenD20 +
    (zonaDeManaActive ? 2 : 0);

  const magicCd =
    10 +
    bp +
    castingMod +
    focusCdBonus +
    exhaustionPenCd +
    (zonaDeManaActive ? 1 : 0);

  const initiative =
    attributes.DES.mod +
    num(sheet?.initiativeBonus, 0) +
    exhaustionPenD20 +
    activeMods.initiative;

  const skills = SKILLS_OFFICIAL.map((skillDef) => {
    const st = sheet?.skills?.[skillDef.id] || { prof: false, doubleBp: false, other: 0 };
    const attrMod = attributes[skillDef.attr].mod;
    const profBonus = st.doubleBp ? bp * 2 : st.prof ? bp : 0;
    const catalogBonus = activeMods.skills[skillDef.id] || 0;
    const armorPen = skillDef.armorPenalty ? totalArmorPenalty : 0;
    const total = attrMod + profBonus + num(st.other, 0) + catalogBonus + armorPen + exhaustionPenD20;
    return {
      ...skillDef,
      prof: Boolean(st.prof),
      doubleBp: Boolean(st.doubleBp),
      other: num(st.other, 0),
      catalogBonus,
      armorPen,
      total,
      rollFormula: `1d20${formatSigned(total)}`,
    };
  });

  const pcmBankTotal =
    future.initialPcm +
    levelData.pcmAccumulated +
    num(sheet?.pcmBonusExtra, 0) +
    activeMods.pcmBonus;

  const pagesLimit = Math.max(
    1,
    level + attributes.INT.mod + 2 + num(sheet?.pagesBonusExtra, 0) + activeMods.pagesBonus
  );

  const spellsCalculated = (sheet?.spells || []).map((spell) => ({
    ...spell,
    calc: calculateSpellMetrics(spell, {
      level,
      isSignature: Boolean(sheet?.signatureSpellId && spell.id === sheet.signatureSpellId),
      grimoireTypeId: grimoire.id,
    }),
  }));

  const occupiedSpells = spellsCalculated.filter((s) => !s.calc.isEmpty);
  const pcmSpent = occupiedSpells.reduce((acc, s) => acc + s.calc.pcmTotal, 0);
  const pcmRemaining = pcmBankTotal - pcmSpent;
  const pagesUsed = occupiedSpells.length;
  const pagesRemaining = pagesLimit - pagesUsed;

  const basicShot = antimagia
    ? { available: false, attackFormula: 'Indisponível (Antimagia)', damageFormula: '—', cost: '—' }
    : {
        available: true,
        attackFormula: `1d20${formatSigned(magicAttack)}`,
        damageFormula: `${levelData.basicShotDice}${formatSigned(attributes.INT.mod)}`,
        cost: '0 PM',
      };

  const weaponsCalculated = (sheet?.weapons || []).map((w) => {
    const attrKey = w.attr || 'FOR';
    const attrMod = attributes[attrKey]?.mod ?? 0;
    const attackBonus = bp + attrMod + num(w.attackBonus, 0) + exhaustionPenD20;
    const damageBonus = attrMod + num(w.damageBonus, 0);
    return {
      ...w,
      attackBonus,
      attackFormula: `1d20${formatSigned(attackBonus)}`,
      damageFormula: `${w.damage || '1d6'}${damageBonus !== 0 ? formatSigned(damageBonus) : ''}`,
    };
  });

  const missionsLog = Array.isArray(sheet?.missionsLog) ? sheet.missionsLog : [];
  const xpFromMissions = missionsLog
    .filter((m) => m.status === 'Concluída')
    .reduce((acc, m) => acc + num(m.xp), 0);
  const yulFromMissions = missionsLog
    .filter((m) => m.status === 'Concluída')
    .reduce((acc, m) => acc + num(m.yul), 0);
  const starsGoldFromMissions = missionsLog
    .filter((m) => m.status === 'Concluída')
    .reduce((acc, m) => acc + num(m.starsGold), 0);
  const starsBlackFromMissions = missionsLog
    .filter((m) => m.status === 'Concluída' || m.status === 'Falhou')
    .reduce((acc, m) => acc + num(m.starsBlack), 0);

  const xpCurrent = num(sheet?.xp, 0);
  const starsGoldTotal = num(sheet?.starsGold, 0);
  const starsBlackTotal = num(sheet?.starsBlack, 0);
  const starsBalance = starsGoldTotal - starsBlackTotal;

  const reputation =
    starsBalance >= 10
      ? 'Herói do Reino'
      : starsBalance >= 3
      ? 'Reconhecido'
      : starsBalance >= 0
      ? 'Estável'
      : 'Sob Advertência';

  const suggestedRankObj =
    [...KNIGHT_RANKS].reverse().find((r) => starsBalance >= r.minStars) || KNIGHT_RANKS[0];

  const canLevelUp = Boolean(nextLevelData && xpCurrent >= nextLevelData.xpRequired);
  const xpProgressPct = nextLevelData
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((xpCurrent - levelData.xpRequired) /
              Math.max(1, nextLevelData.xpRequired - levelData.xpRequired)) *
              100
          )
        )
      )
    : 100;

  return {
    level,
    bp,
    levelData,
    nextLevelData,
    canLevelUp,
    xpCurrent,
    xpProgressPct,
    style,
    future,
    ancestry,
    origin,
    squad,
    grimoire,
    antimagia,
    castingAttrKey,
    attributes,
    exhaustion: {
      level: exhaustion,
      status: exhaustionStatus,
      penD20: exhaustionPenD20,
      penCd: exhaustionPenCd,
      penSpeedM: exhaustionPenSpeedM,
    },
    resources: {
      pvMax,
      pmMax,
      pviMax,
      resourceLabel: antimagia ? 'PVi' : 'PM',
      resourceMax: antimagia ? pviMax : pmMax,
    },
    combat: {
      defensePassive,
      rdPassive,
      dodgeTotal,
      blockTotal,
      magicAttack,
      magicAttackFormula: `1d20${formatSigned(magicAttack)}`,
      magicCd,
      initiative,
      initiativeFormula: `1d20${formatSigned(initiative)}`,
      speedBase,
      speedEffectiveM,
      armorDefense,
      shieldDefense,
      totalArmorPenalty,
      peleDeManaUnlocked,
      peleDeManaActive,
      zonaDeManaUnlocked,
      zonaDeManaActive,
    },
    skills,
    grimoireStats: {
      pcmBankTotal,
      pcmSpent,
      pcmRemaining,
      pcmStatus: pcmRemaining < 0 ? 'ESTOURO' : 'OK',
      pagesLimit,
      pagesUsed,
      pagesRemaining,
      pagesStatus: pagesRemaining < 0 ? 'ESTOURO' : 'OK',
      basicShot,
      spells: spellsCalculated,
    },
    equipment: {
      carryMaxKg,
      carryCurrentKg,
      isOverloaded,
      carryStatus: isOverloaded ? 'SOBRECARGA!' : 'Normal',
      shopDiscountPct: squad.shopDiscount ? Math.round(squad.shopDiscount * 100) : 0,
      weapons: weaponsCalculated,
    },
    guild: {
      starsGoldTotal,
      starsBlackTotal,
      starsBalance,
      reputation,
      suggestedRank: suggestedRankObj.name,
      salaryYul: suggestedRankObj.salaryYul,
      missionTotals: {
        xpFromMissions,
        yulFromMissions,
        starsGoldFromMissions,
        starsBlackFromMissions,
      },
    },
    activeMods,
  };
}
