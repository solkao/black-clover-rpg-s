import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Coins,
  Dices,
  Lock,
  Save,
  Search,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  ANCESTRIES,
  ATTRIBUTES_LIST,
  COMBAT_STYLES,
  FUTURES,
  GRIMOIRE_TYPES,
  LEVELS_TABLE,
  ORIGINS,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  SKILLS_OFFICIAL,
  SQUADS,
  STANDARD_ARRAY,
  SYSTEM_INFO,
} from '../../data/rulesBase';
import { ALL_ABILITIES, DEFECTS_CATALOG } from '../../data/abilitiesCatalog';
import { createDefaultSheet, createEmptySkillsState } from '../../lib/sheetDefaults';
import { calculateSheet, formatSigned } from '../../engine/sheetCalculator';

const WIZARD_STEPS = [
  { id: 1, title: 'Identidade & Grimório', short: 'Grimório' },
  { id: 2, title: 'Estilo, Futuro & Linhagem', short: 'Origem' },
  { id: 3, title: 'Atributos & Bônus', short: 'Atributos' },
  { id: 4, title: 'Perícias Oficiais', short: 'Perícias' },
  { id: 5, title: 'Habilidades, Defeitos & Yul', short: 'Poderes' },
  { id: 6, title: 'Revisão & Gravar', short: 'Revisão' },
];

const ANCESTRY_BONUS_RULES = {
  humano: { flexible: true, plus2: ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'], plus1: ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'] },
  bruxa: { flexible: false, plus2: ['INT', 'CAR'], plus1: ['SAB', 'DES'] },
  meio_anao: { flexible: false, plus2: ['CON'], plus1: ['FOR', 'SAB'] },
  elfo: { flexible: false, plus2: ['INT'], plus1: ['DES', 'CAR'] },
  demonio: { flexible: false, plus2: ['FOR', 'INT'], plus1: ['DES', 'CON'] },
  espirito: { flexible: false, plus2: ['INT'], plus1: ['CAR', 'SAB'] },
  antimagia: { flexible: false, plus2: ['FOR'], plus1: ['CON', 'DES'] },
};

function rollDice(count, faces) {
  const rolls = [];
  for (let i = 0; i < count; i += 1) {
    rolls.push(Math.floor(Math.random() * faces) + 1);
  }
  return rolls;
}

function roll4d6DropLowest() {
  const raw = rollDice(4, 6);
  const sorted = [...raw].sort((a, b) => b - a);
  return { raw, dropped: sorted[3], total: sorted[0] + sorted[1] + sorted[2] };
}

function rollStartingYul(futureId) {
  switch (futureId) {
    case 'esquecido': {
      const r = rollDice(5, 4);
      const sum = r.reduce((a, b) => a + b, 0);
      return { total: sum, detail: `5d4 (${r.join('+')}) = ${sum}` };
    }
    case 'plebeu': {
      const r = rollDice(5, 4);
      const sum = r.reduce((a, b) => a + b, 0);
      return { total: sum * 5, detail: `5d4 (${sum}) × 5 = ${sum * 5}` };
    }
    case 'campones': {
      const r = rollDice(10, 4);
      const sum = r.reduce((a, b) => a + b, 0);
      return { total: sum * 10, detail: `10d4 (${sum}) × 10 = ${sum * 10}` };
    }
    case 'filho_bastardo': {
      const r = rollDice(20, 4);
      const sum = r.reduce((a, b) => a + b, 0);
      return { total: sum * 10, detail: `20d4 (${sum}) × 10 = ${sum * 10}` };
    }
    case 'realeza': {
      const r = rollDice(50, 4);
      const sum = r.reduce((a, b) => a + b, 0);
      return { total: sum * 10, detail: `50d4 (${sum}) × 10 = ${sum * 10}` };
    }
    default:
      return { total: 60, detail: 'Padrão' };
  }
}

export default function SheetWizard({
  user,
  campaignId = null,
  campaignRules = null,
  onCancel,
  onComplete,
}) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Regras opcionais (em campanha herda da mesa; em ficha pessoal o jogador pode alternar)
  const [optRules, setOptRules] = useState({
    allowRareGrimoires: campaignRules ? Boolean(campaignRules.allowRareGrimoires) : true,
    allowAntimagia: campaignRules ? Boolean(campaignRules.allowAntimagia) : true,
    allowDefects: campaignRules ? Boolean(campaignRules.allowDefects) : true,
  });

  // Passo 1 & 2
  const [name, setName] = useState('');
  const [squadId, setSquadId] = useState('sem_esquadrao');
  const [antimagia, setAntimagia] = useState(false);
  const [grimoireTypeId, setGrimoireTypeId] = useState('trevo_3');
  const [magicAffinityPrimary, setMagicAffinityPrimary] = useState('');
  const [magicAffinitySecondary, setMagicAffinitySecondary] = useState('');

  const [level, setLevel] = useState(1);
  const [styleId, setStyleId] = useState('combatente');
  const [combatenteStance, setCombatenteStance] = useState('golpe_pesado');
  const [especialistaInitAttr, setEspecialistaInitAttr] = useState('INT');
  const [futureId, setFutureId] = useState('plebeu');
  const [futureRollInfo, setFutureRollInfo] = useState(null);
  const [ancestryId, setAncestryId] = useState('humano');
  const [originId, setOriginId] = useState('fazendeiro');

  // Passo 3: Atributos
  const [attrMethod, setAttrMethod] = useState('standard'); // standard | pointbuy | roll
  const [stdAssigned, setStdAssigned] = useState({
    FOR: 15, DES: 13, CON: 14, INT: 12, SAB: 10, CAR: 8,
  });
  const [pbValues, setPbValues] = useState({
    FOR: 8, DES: 8, CON: 8, INT: 8, SAB: 8, CAR: 8,
  });
  const [rolledPool, setRolledPool] = useState([]); // [{ raw, dropped, total }]
  const [rolledAssigned, setRolledAssigned] = useState({
    FOR: null, DES: null, CON: null, INT: null, SAB: null, CAR: null,
  });

  // Bônus de Antecedente (+2/+1 ou Humano +1/+1/+1)
  const [humanBonusMode, setHumanBonusMode] = useState('2_1'); // 2_1 | 1_1_1
  const [bonusPlus2Attr, setBonusPlus2Attr] = useState('FOR');
  const [bonusPlus1Attr, setBonusPlus1Attr] = useState('CON');
  const [humanThreeAttrs, setHumanThreeAttrs] = useState(['FOR', 'CON', 'INT']);

  // Passo 4: Perícias
  const [originSkillChoice, setOriginSkillChoice] = useState('atletismo');
  const [styleSkills, setStyleSkills] = useState([]);
  const [ancestrySkills, setAncestrySkills] = useState([]);
  const [humanSwapSkillForAbility, setHumanSwapSkillForAbility] = useState(false);
  const [olhoTaticoSkills, setOlhoTaticoSkills] = useState([]);

  // Passo 5: Defeitos, Habilidades & Yul
  const [defectIds, setDefectIds] = useState([]);
  const [minorDefectRewardMode, setMinorDefectRewardMode] = useState('pcm'); // pcm (+2 cada) | ability (2 menores -> +1 hab)
  const [abilityIds, setAbilityIds] = useState([]);
  const [abilityFilter, setAbilityFilter] = useState('todas');
  const [abilitySearch, setAbilitySearch] = useState('');
  const [yulInitial, setYulInitial] = useState(null);
  const [yulRollDetail, setYulRollDetail] = useState('');

  // Objetos oficiais selecionados
  const styleObj = useMemo(() => COMBAT_STYLES.find((s) => s.id === styleId) || COMBAT_STYLES[0], [styleId]);
  const futureObj = useMemo(() => FUTURES.find((f) => f.id === futureId) || FUTURES[1], [futureId]);
  const ancestryObj = useMemo(() => ANCESTRIES.find((a) => a.id === ancestryId) || ANCESTRIES[0], [ancestryId]);
  const originObj = useMemo(() => ORIGINS.find((o) => o.id === originId) || ORIGINS[0], [originId]);
  const grimoireObj = useMemo(() => GRIMOIRE_TYPES.find((g) => g.id === grimoireTypeId) || GRIMOIRE_TYPES[0], [grimoireTypeId]);

  // Handlers que mantêm consistência quando muda Antimagia / Antecedente / Estilo / Origem
  const handleToggleAntimagia = (checked) => {
    setAntimagia(checked);
    if (checked) {
      setFutureId('esquecido');
      setAncestryId('antimagia');
      setGrimoireTypeId('trevo_5');
      setMagicAffinityPrimary('Antimagia');
      setMagicAffinitySecondary('');
      setBonusPlus2Attr('FOR');
      setBonusPlus1Attr('CON');
      setAncestrySkills([]);
      setHumanSwapSkillForAbility(false);
    } else {
      setAncestryId('humano');
      setGrimoireTypeId('trevo_3');
      setMagicAffinityPrimary('');
      setBonusPlus2Attr('INT');
      setBonusPlus1Attr('CON');
    }
    setYulInitial(null);
    setYulRollDetail('');
  };

  const handleSelectAncestry = (newAncId) => {
    setAncestryId(newAncId);
    setAncestrySkills([]);
    setHumanSwapSkillForAbility(false);
    const rule = ANCESTRY_BONUS_RULES[newAncId] || ANCESTRY_BONUS_RULES.humano;
    const p2 = rule.plus2[0];
    const p1 = rule.plus1.find((k) => k !== p2) || rule.plus1[0];
    setBonusPlus2Attr(p2);
    setBonusPlus1Attr(p1);
  };

  const handleSelectStyle = (newStyleId) => {
    setStyleId(newStyleId);
    setStyleSkills([]);
    setOlhoTaticoSkills([]);
  };

  const handleSelectOrigin = (newOriginId) => {
    setOriginId(newOriginId);
    const o = ORIGINS.find((item) => item.id === newOriginId);
    setOriginSkillChoice(o?.skills?.[0] || '');
    setStyleSkills([]);
    setAncestrySkills([]);
  };

  const handleSelectFuture = (newFutureId) => {
    setFutureId(newFutureId);
    setYulInitial(null);
    setYulRollDetail('');
    setAbilityIds([]);
  };

  const handleRollFuture1d100 = () => {
    if (antimagia) return;
    const roll = Math.floor(Math.random() * 100) + 1;
    const found = FUTURES.find((f) => roll >= f.rollRange[0] && roll <= f.rollRange[1]) || FUTURES[1];
    handleSelectFuture(found.id);
    setFutureRollInfo({ roll, name: found.name });
  };

  // Cálculo dos atributos base e bônus no Passo 3
  const baseAttributes = useMemo(() => {
    const out = {};
    ATTRIBUTES_LIST.forEach(({ id }) => {
      if (attrMethod === 'standard') {
        out[id] = stdAssigned[id] ?? 0;
      } else if (attrMethod === 'pointbuy') {
        out[id] = pbValues[id] ?? 8;
      } else {
        const slotIdx = rolledAssigned[id];
        out[id] = slotIdx !== null && rolledPool[slotIdx] ? rolledPool[slotIdx].total : 0;
      }
    });
    return out;
  }, [attrMethod, stdAssigned, pbValues, rolledAssigned, rolledPool]);

  const bonusAttributes = useMemo(() => {
    const out = { FOR: 0, DES: 0, CON: 0, INT: 0, SAB: 0, CAR: 0 };
    if (ancestryId === 'humano' && humanBonusMode === '1_1_1') {
      humanThreeAttrs.forEach((k) => {
        out[k] = 1;
      });
    } else {
      if (bonusPlus2Attr) out[bonusPlus2Attr] += 2;
      if (bonusPlus1Attr && bonusPlus1Attr !== bonusPlus2Attr) out[bonusPlus1Attr] += 1;
    }
    return out;
  }, [ancestryId, humanBonusMode, humanThreeAttrs, bonusPlus2Attr, bonusPlus1Attr]);

  const pointBuySpent = useMemo(() => {
    return ATTRIBUTES_LIST.reduce((sum, { id }) => sum + (POINT_BUY_COSTS[pbValues[id]] ?? 0), 0);
  }, [pbValues]);

  const pointBuyRemaining = POINT_BUY_BUDGET - pointBuySpent;

  const overCapAttrs = useMemo(() => {
    if (level > 1) return [];
    return ATTRIBUTES_LIST.filter(({ id }) => baseAttributes[id] + bonusAttributes[id] > 18).map((a) => a.id);
  }, [level, baseAttributes, bonusAttributes]);

  // Cálculo das perícias no Passo 4
  const lockedOriginSkill = originObj.skills.length === 1 ? originObj.skills[0] : originSkillChoice;
  const fixedSkillsSet = useMemo(() => {
    const set = new Set([styleObj.saveSkillId]);
    if (lockedOriginSkill) set.add(lockedOriginSkill);
    return set;
  }, [styleObj.saveSkillId, lockedOriginSkill]);

  const ancestrySkillQuota = useMemo(() => {
    if (ancestryId === 'humano') return humanSwapSkillForAbility ? 1 : 2;
    return ancestryObj.extraSkills || 0;
  }, [ancestryId, ancestryObj.extraSkills, humanSwapSkillForAbility]);

  const allProficientSkills = useMemo(() => {
    const set = new Set(fixedSkillsSet);
    styleSkills.forEach((id) => set.add(id));
    ancestrySkills.forEach((id) => set.add(id));
    return set;
  }, [fixedSkillsSet, styleSkills, ancestrySkills]);

  const olhoTaticoEligible = useMemo(() => {
    return SKILLS_OFFICIAL.filter((s) => s.type === 'Perícia' && allProficientSkills.has(s.id));
  }, [allProficientSkills]);

  // Cálculo de Defeitos & Cota de Habilidades no Passo 5
  const selectedDefectsObjs = useMemo(
    () => DEFECTS_CATALOG.filter((d) => defectIds.includes(d.id)),
    [defectIds]
  );
  const majorDefectCount = selectedDefectsObjs.filter((d) => d.severity === 'Maior').length;
  const minorDefectCount = selectedDefectsObjs.filter((d) => d.severity === 'Menor').length;

  const defectExtraAbility =
    majorDefectCount === 1 || (minorDefectCount === 2 && minorDefectRewardMode === 'ability') ? 1 : 0;
  const defectExtraPcm =
    minorDefectCount > 0 && !(minorDefectCount === 2 && minorDefectRewardMode === 'ability')
      ? minorDefectCount * 2
      : 0;

  const abilityQuota =
    (futureObj.bonusAbilities || 0) +
    (ancestryId === 'humano' && humanSwapSkillForAbility ? 1 : 0) +
    defectExtraAbility;

  // Monta o objeto de Ficha completo em tempo real para validação e Passo 6
  const draftSheet = useMemo(() => {
    const base = createDefaultSheet({
      ownerId: user?.uid || '',
      ownerName: user?.displayName || user?.email || '',
      campaignId,
    });
    base.name = name.trim() || 'Novo Cavaleiro Mágico';
    base.level = level;
    base.xp = LEVELS_TABLE[level - 1]?.xpRequired || 0;
    base.styleId = styleId;
    base.combatenteStance = combatenteStance;
    base.especialistaInitAttr = especialistaInitAttr;
    base.futureId = futureId;
    base.ancestryId = ancestryId;
    base.originId = originId;
    base.squadId = squadId;
    base.grimoireTypeId = grimoireTypeId;
    base.antimagia = antimagia;
    base.magicAffinityPrimary = antimagia ? 'Antimagia' : magicAffinityPrimary.trim();
    base.magicAffinitySecondary = grimoireTypeId === 'grimorio_duplo' ? magicAffinitySecondary.trim() : '';

    ATTRIBUTES_LIST.forEach(({ id }) => {
      base.attributes[id] = {
        base: baseAttributes[id] || 10,
        bonus: bonusAttributes[id] || 0,
      };
    });

    const skillsState = createEmptySkillsState();
    allProficientSkills.forEach((skId) => {
      if (skillsState[skId]) skillsState[skId].prof = true;
    });
    if (styleId === 'especialista') {
      olhoTaticoSkills.forEach((skId) => {
        if (skillsState[skId] && skillsState[skId].prof) {
          skillsState[skId].doubleBp = true;
        }
      });
    }
    base.skills = skillsState;
    base.abilityIds = [...abilityIds];
    base.defectIds = [...defectIds];
    base.pcmBonusExtra = defectExtraPcm;
    base.yulInitial = yulInitial ?? 0;
    base.yul = yulInitial ?? 0;

    return base;
  }, [
    user,
    campaignId,
    name,
    level,
    styleId,
    combatenteStance,
    especialistaInitAttr,
    futureId,
    ancestryId,
    originId,
    squadId,
    grimoireTypeId,
    antimagia,
    magicAffinityPrimary,
    magicAffinitySecondary,
    baseAttributes,
    bonusAttributes,
    allProficientSkills,
    olhoTaticoSkills,
    abilityIds,
    defectIds,
    defectExtraPcm,
    yulInitial,
  ]);

  const draftCalc = useMemo(() => calculateSheet(draftSheet), [draftSheet]);

  // =========================================================================
  // BUDGET LOCKS DE CADA PASSO (Bloqueia "Próximo Passo" se incompleto/inválido)
  // =========================================================================
  const stepValidation = useMemo(() => {
    const errors = [];

    if (step === 1) {
      if (!name.trim()) errors.push('Informe o nome do personagem.');
      if (!antimagia && !magicAffinityPrimary.trim()) {
        errors.push('Informe o Atributo Mágico Principal (ex.: Fogo, Vento, Mercúrio, Espaço).');
      }
      if (!antimagia && grimoireTypeId === 'grimorio_duplo' && !magicAffinitySecondary.trim()) {
        errors.push('Grimório Duplo exige informar o 2º Atributo Mágico.');
      }
    }

    if (step === 2) {
      if (ancestryId === 'demonio' && grimoireTypeId !== 'trevo_5') {
        errors.push('O Antecedente Possuído / Demônio exige o Grimório Trevo de 5 Folhas.');
      }
      if (antimagia && (futureId !== 'esquecido' || grimoireTypeId !== 'trevo_5')) {
        errors.push('O Caminho da Antimagia exige Futuro Esquecido e Grimório Trevo de 5 Folhas.');
      }
    }

    if (step === 3) {
      if (attrMethod === 'standard') {
        const assignedVals = Object.values(stdAssigned).filter((v) => v !== null && v !== '');
        if (assignedVals.length !== 6) {
          errors.push('Distribua todos os 6 valores do Conjunto Padrão (15, 14, 13, 12, 10, 8).');
        }
      } else if (attrMethod === 'pointbuy') {
        if (pointBuyRemaining > 0) {
          errors.push(`Ainda restam ${pointBuyRemaining} pontos para gastar na Compra por Pontos.`);
        } else if (pointBuyRemaining < 0) {
          errors.push(`Você excedeu o orçamento em ${Math.abs(pointBuyRemaining)} pontos.`);
        }
      } else if (attrMethod === 'roll') {
        if (rolledPool.length !== 6) {
          errors.push('Clique em "Rolar 6 Valores (4d6)" antes de atribuir.');
        } else {
          const assignedSlots = Object.values(rolledAssigned).filter((v) => v !== null);
          if (assignedSlots.length !== 6) {
            errors.push('Atribua todos os 6 valores rolados aos seus atributos.');
          }
        }
      }

      if (ancestryId === 'humano' && humanBonusMode === '1_1_1') {
        if (humanThreeAttrs.length !== 3) {
          errors.push('Escolha exatamente 3 atributos diferentes para o bônus +1/+1/+1 de Humano.');
        }
      } else if (!bonusPlus2Attr || !bonusPlus1Attr || bonusPlus2Attr === bonusPlus1Attr) {
        errors.push('Escolha dois atributos diferentes para o bônus +2 e +1 do Antecedente.');
      }

      if (overCapAttrs.length > 0) {
        errors.push(
          `Teto máximo de 18 no 1º nível ultrapassado em: ${overCapAttrs.join(', ')}. Ajuste os valores ou o bônus.`
        );
      }
    }

    if (step === 4) {
      if (!lockedOriginSkill) errors.push('Escolha 1 perícia concedida pela sua Origem.');
      const styleMissing = styleObj.skillCount - styleSkills.length;
      if (styleMissing > 0) {
        errors.push(`Selecione mais ${styleMissing} perícia(s) do Estilo ${styleObj.name}.`);
      } else if (styleMissing < 0) {
        errors.push(`Você selecionou perícias acima da cota do Estilo ${styleObj.name}.`);
      }

      const ancMissing = ancestrySkillQuota - ancestrySkills.length;
      if (ancMissing > 0) {
        errors.push(`Selecione mais ${ancMissing} perícia(s) do Antecedente ${ancestryObj.name}.`);
      } else if (ancMissing < 0) {
        errors.push(`Você selecionou perícias acima da cota do Antecedente.`);
      }

      if (styleId === 'especialista') {
        const olhoMissing = 2 - olhoTaticoSkills.length;
        if (olhoMissing !== 0) {
          errors.push('Especialista deve escolher exatamente 2 perícias proficientes (não-resistência) para Olho Tático (2× BP).');
        }
      }
    }

    if (step === 5) {
      if (majorDefectCount > 1 || minorDefectCount > 2 || (majorDefectCount > 0 && minorDefectCount > 0)) {
        errors.push('Limite oficial de Defeitos: no máximo 1 Defeito Maior OU até 2 Defeitos Menores.');
      }
      const abDiff = abilityQuota - abilityIds.length;
      if (abDiff > 0) {
        errors.push(`Escolha mais ${abDiff} Habilidade(s) para completar sua cota obrigatória (${abilityIds.length}/${abilityQuota}).`);
      } else if (abDiff < 0) {
        errors.push(`Você escolheu ${Math.abs(abDiff)} Habilidade(s) acima da cota permitida (${abilityIds.length}/${abilityQuota}).`);
      }
      if (yulInitial === null) {
        errors.push('Defina a sua Riqueza Inicial (ÿ$) rolando os dados do Futuro ou usando a média oficial.');
      }
    }

    return { valid: errors.length === 0, errors };
  }, [
    step,
    name,
    antimagia,
    magicAffinityPrimary,
    magicAffinitySecondary,
    grimoireTypeId,
    ancestryId,
    futureId,
    attrMethod,
    stdAssigned,
    pointBuyRemaining,
    rolledPool,
    rolledAssigned,
    humanBonusMode,
    humanThreeAttrs,
    bonusPlus2Attr,
    bonusPlus1Attr,
    overCapAttrs,
    lockedOriginSkill,
    styleObj,
    styleSkills,
    ancestrySkillQuota,
    ancestrySkills,
    ancestryObj,
    styleId,
    olhoTaticoSkills,
    majorDefectCount,
    minorDefectCount,
    abilityQuota,
    abilityIds,
    yulInitial,
  ]);

  const handleToggleStyleSkill = (skId) => {
    if (fixedSkillsSet.has(skId) || ancestrySkills.includes(skId)) return;
    setStyleSkills((prev) => {
      if (prev.includes(skId)) {
        setOlhoTaticoSkills((o) => o.filter((x) => x !== skId));
        return prev.filter((x) => x !== skId);
      }
      if (prev.length >= styleObj.skillCount) return prev;
      return [...prev, skId];
    });
  };

  const handleToggleAncestrySkill = (skId) => {
    if (fixedSkillsSet.has(skId) || styleSkills.includes(skId)) return;
    setAncestrySkills((prev) => {
      if (prev.includes(skId)) {
        setOlhoTaticoSkills((o) => o.filter((x) => x !== skId));
        return prev.filter((x) => x !== skId);
      }
      if (prev.length >= ancestrySkillQuota) return prev;
      return [...prev, skId];
    });
  };

  const handleToggleOlhoTatico = (skId) => {
    setOlhoTaticoSkills((prev) => {
      if (prev.includes(skId)) return prev.filter((x) => x !== skId);
      if (prev.length >= 2) return prev;
      return [...prev, skId];
    });
  };

  const handleToggleDefect = (def) => {
    setDefectIds((prev) => {
      if (prev.includes(def.id)) {
        const next = prev.filter((x) => x !== def.id);
        return next;
      }
      if (def.severity === 'Maior') {
        if (majorDefectCount >= 1 || minorDefectCount > 0) return prev;
        return [...prev, def.id];
      }
      if (majorDefectCount > 0 || minorDefectCount >= 2) return prev;
      return [...prev, def.id];
    });
  };

  const handleToggleAbility = (abId) => {
    setAbilityIds((prev) => {
      if (prev.includes(abId)) return prev.filter((x) => x !== abId);
      if (prev.length >= abilityQuota) return prev;
      return [...prev, abId];
    });
  };

  const handleFinish = async () => {
    setSaveError('');
    setSaving(true);
    try {
      const finalSheet = {
        ...draftSheet,
        pvCurrent: draftCalc.resources.pvMax,
        pmCurrent: draftCalc.resources.pmMax,
        pviCurrent: draftCalc.resources.pviMax,
      };
      await onComplete(finalSheet);
    } catch (err) {
      setSaveError(err?.message || 'Erro ao gravar ficha no Firestore.');
      setSaving(false);
    }
  };

  const filteredAbilities = useMemo(() => {
    return ALL_ABILITIES.filter((ab) => {
      if (abilityFilter === 'gerais' && ab.category !== 'Geral') return false;
      if (abilityFilter === 'magicas' && ab.category !== 'Mágica') return false;
      if (antimagia && ab.req.toLowerCase().includes('possuir mana')) return false;
      if (abilitySearch.trim()) {
        const q = abilitySearch.toLowerCase();
        return ab.name.toLowerCase().includes(q) || ab.desc.toLowerCase().includes(q);
      }
      return true;
    });
  }, [abilityFilter, abilitySearch, antimagia]);

  const currentAncBonusRule = ANCESTRY_BONUS_RULES[ancestryId] || ANCESTRY_BONUS_RULES.humano;

  return (
    <div className="space-y-6">
      {/* Cabeçalho & Barra de Progresso dos 6 Passos */}
      <div className="bc-card p-5 space-y-4 border-clover-gold/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="bc-badge-emerald">Wizard Guiado • Livro Base v{SYSTEM_INFO.version}</span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-clover-goldLight mt-1">
              Criar Novo Cavaleiro Mágico
            </h2>
          </div>
          <button type="button" onClick={onCancel} className="bc-btn-ghost text-xs">
            <X className="w-4 h-4" /> Cancelar
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {WIZARD_STEPS.map((st) => {
            const isCurrent = step === st.id;
            const isDone = step > st.id;
            return (
              <div
                key={st.id}
                className={`rounded-lg px-2.5 py-2 border text-xs transition ${
                  isCurrent
                    ? 'bg-clover-gold/15 border-clover-gold text-clover-goldLight font-semibold'
                    : isDone
                    ? 'bg-clover-emerald/10 border-clover-emerald/40 text-clover-emeraldLight'
                    : 'bg-clover-surface border-clover-border text-slate-500'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px]">
                    {isDone ? <Check className="w-3.5 h-3.5" /> : `${st.id}.`}
                  </span>
                  <span className="truncate">{st.short}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CONTEÚDO DO PASSO ATUAL */}
      <div className="bc-card p-5 sm:p-6 space-y-6">
        {/* ================= PASSO 1: IDENTIDADE & GRIMÓRIO ================= */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Passo 1: Identidade, Conceito e Grimório
              </h3>
              <p className="text-xs text-slate-400">
                Defina o nome do seu personagem, seu Atributo Mágico e o tipo de Grimório que o escolheu.
              </p>
            </div>

            {!campaignRules && (
              <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-clover-goldLight">
                  Regras Opcionais desta Ficha Pessoal
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRules.allowRareGrimoires}
                      onChange={(e) => {
                        const allow = e.target.checked;
                        setOptRules((p) => ({ ...p, allowRareGrimoires: allow }));
                        if (!allow && grimoireTypeId !== 'trevo_3') setGrimoireTypeId('trevo_3');
                      }}
                      className="accent-clover-gold"
                    />
                    Permitir Grimórios Raros (4 Folhas, Duplo, 5 Folhas)
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRules.allowAntimagia}
                      onChange={(e) => {
                        const allow = e.target.checked;
                        setOptRules((p) => ({ ...p, allowAntimagia: allow }));
                        if (!allow && antimagia) handleToggleAntimagia(false);
                      }}
                      className="accent-clover-crimson"
                    />
                    Permitir Caminho da Antimagia
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRules.allowDefects}
                      onChange={(e) => {
                        const allow = e.target.checked;
                        setOptRules((p) => ({ ...p, allowDefects: allow }));
                        if (!allow) setDefectIds([]);
                      }}
                      className="accent-clover-emerald"
                    />
                    Permitir Defeitos na Criação
                  </label>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nome do Cavaleiro Mágico *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Kaelen Vermillion, Ryo da Vila Hage..."
                  className="bc-input w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Esquadrão do Reino de Clover
                </label>
                <select
                  value={squadId}
                  onChange={(e) => setSquadId(e.target.value)}
                  className="bc-input w-full"
                >
                  {SQUADS.map((sq) => (
                    <option key={sq.id} value={sq.id}>
                      {sq.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  {SQUADS.find((s) => s.id === squadId)?.trait}
                </p>
              </div>
            </div>

            {optRules.allowAntimagia && (
              <div
                className={`rounded-xl p-4 border transition ${
                  antimagia
                    ? 'bg-clover-crimson/10 border-clover-crimson/60'
                    : 'bg-clover-surface border-clover-border'
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={antimagia}
                    onChange={(e) => handleToggleAntimagia(e.target.checked)}
                    className="mt-1 accent-clover-crimson"
                  />
                  <div>
                    <div className="text-sm font-bold text-red-300">
                      Trilhar O Caminho da Antimagia (Variante Opcional)
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Zera Pontos de Mana (0 PM), ativa <strong>Pontos de Vigor (PVi)</strong> e usa <strong>FOR</strong> no lugar de INT para técnicas PCM. Trava automaticamente Futuro <em>Esquecido</em> e Grimório <em>Trevo de 5 Folhas</em>.
                    </p>
                  </div>
                </label>
              </div>
            )}

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-300">
                Tipo de Grimório *
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {GRIMOIRE_TYPES.map((gr) => {
                  const locked = (gr.rare && !optRules.allowRareGrimoires) || (antimagia && gr.id !== 'trevo_5');
                  const selected = grimoireTypeId === gr.id;
                  return (
                    <button
                      key={gr.id}
                      type="button"
                      disabled={locked}
                      onClick={() => setGrimoireTypeId(gr.id)}
                      className={`text-left p-4 rounded-xl border transition ${
                        selected
                          ? 'bg-clover-gold/10 border-clover-gold shadow-gold-glow'
                          : 'bg-clover-surface border-clover-border hover:border-slate-500'
                      } disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white">{gr.name}</span>
                        {gr.rare && (
                          <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-clover-gold/20 text-clover-goldLight">
                            Raro
                          </span>
                        )}
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-slate-300">
                        {gr.traits.map((t, idx) => (
                          <li key={idx}>• {t}</li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>

            {!antimagia && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Atributo Mágico Principal *
                  </label>
                  <input
                    type="text"
                    value={magicAffinityPrimary}
                    onChange={(e) => setMagicAffinityPrimary(e.target.value)}
                    placeholder="Ex.: Fogo, Vento, Mercúrio, Sombras, Espaço, Fios..."
                    className="bc-input w-full"
                  />
                </div>
                {grimoireTypeId === 'grimorio_duplo' && (
                  <div>
                    <label className="block text-xs font-semibold text-clover-goldLight mb-1.5">
                      Atributo Mágico Secundário (Grimório Duplo) *
                    </label>
                    <input
                      type="text"
                      value={magicAffinitySecondary}
                      onChange={(e) => setMagicAffinitySecondary(e.target.value)}
                      placeholder="Ex.: Gelo, Relâmpago, Plantas, Aço..."
                      className="bc-input w-full"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= PASSO 2: ESTILO, FUTURO, ANTECEDENTE & ORIGEM ================= */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Passo 2: Nível, Estilo de Combate, Futuro, Antecedente e Origem
                </h3>
                <p className="text-xs text-slate-400">
                  Estes quatro pilares definem seus PV, reserva de PM/PVi, Banco de PCM e Habilidades iniciais.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-300 font-semibold">Nível Inicial:</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  disabled={Boolean(campaignRules?.forceLevel1)}
                  className="bc-input w-36"
                >
                  {LEVELS_TABLE.map((lv) => (
                    <option key={lv.level} value={lv.level}>
                      Nível {lv.level} (BP +{lv.bp})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Estilo de Combate */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-clover-goldLight">
                1. Estilo de Combate
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {COMBAT_STYLES.map((st) => {
                  const selected = styleId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectStyle(st.id)}
                      className={`text-left p-4 rounded-xl border transition ${
                        selected
                          ? 'bg-clover-gold/10 border-clover-gold'
                          : 'bg-clover-surface border-clover-border hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">{st.name}</span>
                        <span className="font-mono text-xs text-clover-emeraldLight">{st.hitDie}</span>
                      </div>
                      <div className="text-[11px] text-clover-goldLight mt-0.5">{st.role}</div>
                      <div className="text-xs text-slate-300 mt-2 space-y-1">
                        <div>• PV Nv 1: {st.pvNv1} + CON (+{st.pvPerLevel}/nv)</div>
                        <div>• Perícias: {st.skillCount} + Resistência ({st.saveSkillId})</div>
                        <div className="text-slate-400">• {st.proficiencies}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {styleId === 'combatente' && (
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-semibold text-clover-goldLight">Postura de Vanguarda (Nv 1):</span>
                  {[
                    { id: 'golpe_pesado', label: 'Golpe Pesado (+2 dano CaC/toque)' },
                    { id: 'guarda_ferro', label: 'Guarda de Ferro (+1 Def e +2 RD)' },
                    { id: 'lamina_arcana', label: 'Lâmina Arcana (1 PM: +1d6 elemental)' },
                  ].map((opt) => (
                    <label key={opt.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="combatenteStance"
                        checked={combatenteStance === opt.id}
                        onChange={() => setCombatenteStance(opt.id)}
                        className="accent-clover-gold"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              )}

              {styleId === 'especialista' && (
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-semibold text-clover-goldLight">Olho Tático — Atributo somado à Iniciativa:</span>
                  {['INT', 'SAB'].map((attrKey) => (
                    <label key={attrKey} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="especialistaInitAttr"
                        checked={especialistaInitAttr === attrKey}
                        onChange={() => setEspecialistaInitAttr(attrKey)}
                        className="accent-clover-gold"
                      />
                      <span>Modificador de {attrKey}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Futuro */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-clover-goldLight">
                  2. Futuro (Classe Social em Clover)
                </span>
                {!antimagia && (
                  <button type="button" onClick={handleRollFuture1d100} className="bc-btn-ghost text-xs py-1">
                    <Dices className="w-3.5 h-3.5 text-clover-goldLight" />
                    Rolar Destino (1d100)
                  </button>
                )}
              </div>

              {futureRollInfo && (
                <div className="text-xs text-clover-emeraldLight bg-clover-emerald/10 border border-clover-emerald/30 rounded-lg px-3 py-2">
                  Rolagem 1d100: <strong>{futureRollInfo.roll}</strong> → Futuro sorteado: <strong>{futureRollInfo.name}</strong>!
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {FUTURES.map((ft) => {
                  const locked = antimagia && ft.id !== 'esquecido';
                  const selected = futureId === ft.id;
                  return (
                    <button
                      key={ft.id}
                      type="button"
                      disabled={locked}
                      onClick={() => handleSelectFuture(ft.id)}
                      className={`text-left p-3 rounded-xl border transition ${
                        selected
                          ? 'bg-clover-gold/10 border-clover-gold'
                          : 'bg-clover-surface border-clover-border hover:border-slate-500'
                      } disabled:opacity-35 disabled:cursor-not-allowed`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">{ft.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {ft.rollRange[0]}–{ft.rollRange[1]}
                        </span>
                      </div>
                      <div className="mt-2 text-[11px] space-y-0.5 text-slate-300">
                        <div>PCM Nv 1: <strong className="text-clover-goldLight">{ft.initialPcm}</strong></div>
                        <div>Habilidades: <strong className="text-clover-emeraldLight">+{ft.bonusAbilities}</strong></div>
                        <div>
                          PM:{' '}
                          <strong>
                            {ft.multPmBase < 1 ? '½ Base' : ft.bonusPmPerLevel > 0 ? `+${ft.bonusPmPerLevel}/nv` : 'Padrão'}
                          </strong>
                        </div>
                        <div className="text-slate-400">Yul: {ft.startingYulFormula}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="bg-clover-surface/70 border border-clover-border rounded-lg p-3 text-xs text-slate-300 space-y-1">
                {futureObj.traits.map((t, i) => (
                  <div key={i}>• {t}</div>
                ))}
              </div>
            </div>

            {/* Antecedente & Origem */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-clover-goldLight">
                  3. Antecedente (Linhagem / Despertar)
                </div>
                <div className="space-y-2">
                  {ANCESTRIES.filter((a) => (antimagia ? a.id === 'antimagia' : a.id !== 'antimagia')).map((anc) => {
                    const selected = ancestryId === anc.id;
                    return (
                      <button
                        key={anc.id}
                        type="button"
                        onClick={() => handleSelectAncestry(anc.id)}
                        className={`w-full text-left p-3 rounded-xl border transition ${
                          selected
                            ? 'bg-clover-gold/10 border-clover-gold'
                            : 'bg-clover-surface border-clover-border hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-white">{anc.name}</span>
                          <span className="text-[11px] font-mono text-slate-400">{anc.speedM}m</span>
                        </div>
                        <div className="text-[11px] text-clover-emeraldLight mt-0.5">{anc.attrRule}</div>
                        <div className="text-[11px] text-slate-400 mt-1">{anc.traits[0]}</div>
                      </button>
                    );
                  })}
                </div>
                {ancestryId === 'demonio' && grimoireTypeId !== 'trevo_5' && optRules.allowRareGrimoires && (
                  <button
                    type="button"
                    onClick={() => setGrimoireTypeId('trevo_5')}
                    className="bc-btn-emerald text-xs w-full"
                  >
                    Ajustar Grimório automaticamente para Trevo de 5 Folhas
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-clover-goldLight">
                  4. Origem (Ocupação Anterior)
                </div>
                <div className="space-y-2">
                  {ORIGINS.map((org) => {
                    const selected = originId === org.id;
                    return (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => handleSelectOrigin(org.id)}
                        className={`w-full text-left p-3 rounded-xl border transition ${
                          selected
                            ? 'bg-clover-gold/10 border-clover-gold'
                            : 'bg-clover-surface border-clover-border hover:border-slate-500'
                        }`}
                      >
                        <div className="font-bold text-sm text-white">{org.name}</div>
                        <div className="text-[11px] text-slate-300 mt-1">{org.trait}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= PASSO 3: ATRIBUTOS & BÔNUS ================= */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Passo 3: Atributos & Bônus de Antecedente
                </h3>
                <p className="text-xs text-slate-400">
                  Escolha o método oficial de distribuição e aplique os bônus de <strong>{ancestryObj.name}</strong> (teto 18 no 1º nível).
                </p>
              </div>
              <div className="flex gap-1.5 bg-clover-surface p-1 rounded-lg border border-clover-border">
                {[
                  { id: 'standard', label: 'Conjunto Padrão' },
                  { id: 'pointbuy', label: 'Compra (27 pts)' },
                  { id: 'roll', label: 'Rolagem 4d6' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAttrMethod(m.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                      attrMethod === m.id
                        ? 'bg-clover-gold text-clover-obsidian'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {attrMethod === 'pointbuy' && (
              <div className="flex items-center justify-between bg-clover-surface border border-clover-border rounded-xl px-4 py-3 text-sm">
                <span className="text-slate-300">
                  Orçamento de Compra por Pontos (8–15 base):
                </span>
                <span
                  className={`font-mono font-bold text-base ${
                    pointBuyRemaining === 0
                      ? 'text-clover-emeraldLight'
                      : pointBuyRemaining < 0
                      ? 'text-red-400'
                      : 'text-clover-goldLight'
                  }`}
                >
                  {pointBuyRemaining} / {POINT_BUY_BUDGET} pts restantes
                </span>
              </div>
            )}

            {attrMethod === 'roll' && (
              <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-300">
                    Role 6 conjuntos de 4d6 (descartando o menor dado) e distribua abaixo.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const pool = Array.from({ length: 6 }, () => roll4d6DropLowest());
                      setRolledPool(pool);
                      setRolledAssigned({ FOR: 0, DES: 1, CON: 2, INT: 3, SAB: 4, CAR: 5 });
                    }}
                    className="bc-btn-gold text-xs py-1.5"
                  >
                    <Dices className="w-4 h-4" /> Rolar 6 Valores (4d6)
                  </button>
                </div>
                {rolledPool.length === 6 && (
                  <div className="flex flex-wrap gap-2">
                    {rolledPool.map((item, idx) => (
                      <div
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-clover-card border border-clover-border text-xs font-mono"
                      >
                        <strong className="text-clover-goldLight">#{idx + 1}: {item.total}</strong>{' '}
                        <span className="text-slate-500">({item.raw.join(',')})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Grade dos 6 Atributos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ATTRIBUTES_LIST.map(({ id, name: attrName }) => {
                const baseVal = baseAttributes[id];
                const bonusVal = bonusAttributes[id];
                const total = baseVal + bonusVal;
                const mod = Math.floor((total - 10) / 2);
                const overCap = overCapAttrs.includes(id);

                return (
                  <div
                    key={id}
                    className={`rounded-xl p-4 border ${
                      overCap
                        ? 'bg-clover-crimson/10 border-clover-crimson'
                        : 'bg-clover-surface border-clover-border'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="font-bold text-sm text-white">{attrName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{id}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-bold font-mono text-clover-goldLight">
                          {total}{' '}
                          <span className="text-sm text-clover-emeraldLight">({formatSigned(mod)})</span>
                        </div>
                        {bonusVal > 0 && (
                          <div className="text-[10px] text-clover-emeraldLight font-mono">
                            Base {baseVal} + {bonusVal} Antec.
                          </div>
                        )}
                      </div>
                    </div>

                    {attrMethod === 'standard' && (
                      <select
                        value={stdAssigned[id] ?? ''}
                        onChange={(e) => {
                          const newVal = Number(e.target.value);
                          setStdAssigned((prev) => {
                            const next = { ...prev };
                            // Troca automática se outro atributo já usa esse valor
                            const prevOwner = Object.keys(next).find((k) => next[k] === newVal);
                            if (prevOwner && prevOwner !== id) {
                              next[prevOwner] = prev[id];
                            }
                            next[id] = newVal;
                            return next;
                          });
                        }}
                        className="bc-input w-full font-mono"
                      >
                        {STANDARD_ARRAY.map((v) => (
                          <option key={v} value={v}>
                            Valor Base: {v}
                          </option>
                        ))}
                      </select>
                    )}

                    {attrMethod === 'pointbuy' && (
                      <div className="flex items-center justify-between bg-clover-card rounded-lg p-1.5 border border-clover-border">
                        <button
                          type="button"
                          disabled={pbValues[id] <= 8}
                          onClick={() => setPbValues((p) => ({ ...p, [id]: Math.max(8, p[id] - 1) }))}
                          className="w-8 h-8 rounded bg-clover-elevated text-white font-bold disabled:opacity-30"
                        >
                          -
                        </button>
                        <div className="text-center">
                          <div className="font-mono font-bold text-sm">{pbValues[id]}</div>
                          <div className="text-[10px] text-slate-400">
                            Custo: {POINT_BUY_COSTS[pbValues[id]]} pts
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={pbValues[id] >= 15}
                          onClick={() => setPbValues((p) => ({ ...p, [id]: Math.min(15, p[id] + 1) }))}
                          className="w-8 h-8 rounded bg-clover-elevated text-white font-bold disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                    )}

                    {attrMethod === 'roll' && (
                      <select
                        value={rolledAssigned[id] ?? ''}
                        disabled={rolledPool.length !== 6}
                        onChange={(e) => {
                          const newIdx = Number(e.target.value);
                          setRolledAssigned((prev) => {
                            const next = { ...prev };
                            const prevOwner = Object.keys(next).find((k) => next[k] === newIdx);
                            if (prevOwner && prevOwner !== id) {
                              next[prevOwner] = prev[id];
                            }
                            next[id] = newIdx;
                            return next;
                          });
                        }}
                        className="bc-input w-full font-mono"
                      >
                        {rolledPool.length === 0 ? (
                          <option value="">Role os dados acima...</option>
                        ) : (
                          rolledPool.map((item, idx) => (
                            <option key={idx} value={idx}>
                              Slot #{idx + 1} → {item.total}
                            </option>
                          ))
                        )}
                      </select>
                    )}

                    {overCap && (
                      <div className="text-[11px] text-red-300 mt-2">
                        Máximo permitido no 1º nível é 18.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Seletor Guiado de Bônus do Antecedente */}
            <div className="bg-clover-surface border border-clover-gold/30 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-clover-goldLight uppercase">
                    Bônus de Atributo — {ancestryObj.name}
                  </div>
                  <div className="text-xs text-slate-400">{ancestryObj.attrRule}</div>
                </div>
                {ancestryId === 'humano' && (
                  <div className="flex gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setHumanBonusMode('2_1')}
                      className={`px-2.5 py-1 rounded-md border ${
                        humanBonusMode === '2_1'
                          ? 'bg-clover-gold/20 border-clover-gold text-clover-goldLight'
                          : 'border-clover-border text-slate-400'
                      }`}
                    >
                      +2 e +1
                    </button>
                    <button
                      type="button"
                      onClick={() => setHumanBonusMode('1_1_1')}
                      className={`px-2.5 py-1 rounded-md border ${
                        humanBonusMode === '1_1_1'
                          ? 'bg-clover-gold/20 border-clover-gold text-clover-goldLight'
                          : 'border-clover-border text-slate-400'
                      }`}
                    >
                      +1 / +1 / +1
                    </button>
                  </div>
                )}
              </div>

              {ancestryId === 'humano' && humanBonusMode === '1_1_1' ? (
                <div className="flex flex-wrap gap-2">
                  {ATTRIBUTES_LIST.map(({ id }) => {
                    const active = humanThreeAttrs.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setHumanThreeAttrs((prev) => {
                            if (prev.includes(id)) return prev.filter((x) => x !== id);
                            if (prev.length >= 3) return prev;
                            return [...prev, id];
                          });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border ${
                          active
                            ? 'bg-clover-emerald/20 border-clover-emerald text-clover-emeraldLight'
                            : 'bg-clover-card border-clover-border text-slate-400'
                        }`}
                      >
                        {id} {active ? '+1' : ''}
                      </button>
                    );
                  })}
                  <span className="text-xs text-slate-400 self-center ml-2">
                    ({humanThreeAttrs.length}/3 selecionados)
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Atributo com +2</label>
                    <select
                      value={bonusPlus2Attr}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBonusPlus2Attr(val);
                        if (val === bonusPlus1Attr) {
                          const alt = currentAncBonusRule.plus1.find((k) => k !== val);
                          if (alt) setBonusPlus1Attr(alt);
                        }
                      }}
                      className="bc-input w-full font-mono"
                    >
                      {currentAncBonusRule.plus2.map((k) => (
                        <option key={k} value={k}>
                          {k} (+2)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Atributo com +1</label>
                    <select
                      value={bonusPlus1Attr}
                      onChange={(e) => setBonusPlus1Attr(e.target.value)}
                      className="bc-input w-full font-mono"
                    >
                      {currentAncBonusRule.plus1
                        .filter((k) => k !== bonusPlus2Attr)
                        .map((k) => (
                          <option key={k} value={k}>
                            {k} (+1)
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= PASSO 4: PERÍCIAS OFICIAIS ================= */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Passo 4: Perícias Oficiais (Cotas Travadas)
              </h3>
              <p className="text-xs text-slate-400">
                Preencha todas as cotas de proficiência da sua Origem, Estilo e Antecedente.
              </p>
            </div>

            {/* 1. Automáticas + Origem */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold uppercase text-clover-emeraldLight">
                  Resistência Automática do Estilo
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-clover-emerald/15 border border-clover-emerald/40 text-sm font-semibold text-clover-emeraldLight">
                  <Lock className="w-3.5 h-3.5" />
                  {SKILLS_OFFICIAL.find((s) => s.id === styleObj.saveSkillId)?.name} (Proficiente)
                </div>
              </div>

              <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold uppercase text-clover-goldLight">
                  Perícia da Origem ({originObj.name})
                </div>
                {originObj.skills.length === 1 ? (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-clover-gold/15 border border-clover-gold/40 text-sm font-semibold text-clover-goldLight">
                    <Lock className="w-3.5 h-3.5" />
                    {SKILLS_OFFICIAL.find((s) => s.id === originObj.skills[0])?.name}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {originObj.skills.map((skId) => {
                      const sk = SKILLS_OFFICIAL.find((s) => s.id === skId);
                      const active = originSkillChoice === skId;
                      return (
                        <button
                          key={skId}
                          type="button"
                          onClick={() => {
                            setOriginSkillChoice(skId);
                            setStyleSkills((prev) => prev.filter((x) => x !== skId));
                            setAncestrySkills((prev) => prev.filter((x) => x !== skId));
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                            active
                              ? 'bg-clover-gold/20 border-clover-gold text-clover-goldLight'
                              : 'bg-clover-card border-clover-border text-slate-300'
                          }`}
                        >
                          {sk?.name} ({sk?.attr})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 2. Perícias do Estilo */}
            <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-clover-goldLight">
                  Perícias do Estilo {styleObj.name}
                </span>
                <span
                  className={`text-xs font-mono font-bold ${
                    styleSkills.length === styleObj.skillCount
                      ? 'text-clover-emeraldLight'
                      : 'text-clover-goldLight'
                  }`}
                >
                  {styleSkills.length} / {styleObj.skillCount} escolhidas
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {styleObj.allowedSkills.map((skId) => {
                  const sk = SKILLS_OFFICIAL.find((s) => s.id === skId);
                  if (!sk) return null;
                  const alreadyFixed = fixedSkillsSet.has(skId) || ancestrySkills.includes(skId);
                  const selected = styleSkills.includes(skId);
                  return (
                    <button
                      key={skId}
                      type="button"
                      disabled={alreadyFixed}
                      onClick={() => handleToggleStyleSkill(skId)}
                      className={`text-left px-3 py-2 rounded-lg text-xs border transition ${
                        selected
                          ? 'bg-clover-emerald/20 border-clover-emerald text-clover-emeraldLight font-semibold'
                          : alreadyFixed
                          ? 'bg-clover-card/40 border-clover-border/50 text-slate-500 cursor-not-allowed'
                          : 'bg-clover-card border-clover-border text-slate-200 hover:border-clover-gold/50'
                      }`}
                    >
                      <div>{sk.name}</div>
                      <div className="text-[10px] opacity-75">
                        {alreadyFixed ? 'Já obtida' : sk.attr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Perícias do Antecedente */}
            {(ancestryObj.extraSkills > 0 || ancestryId === 'humano') && (
              <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-clover-goldLight">
                    Perícias do Antecedente ({ancestryObj.name})
                  </span>
                  <span
                    className={`text-xs font-mono font-bold ${
                      ancestrySkills.length === ancestrySkillQuota
                        ? 'text-clover-emeraldLight'
                        : 'text-clover-goldLight'
                    }`}
                  >
                    {ancestrySkills.length} / {ancestrySkillQuota} escolhidas
                  </span>
                </div>

                {ancestryId === 'humano' && (
                  <label className="inline-flex items-center gap-2 text-xs text-clover-goldLight cursor-pointer bg-clover-card border border-clover-gold/30 rounded-lg px-3 py-2">
                    <input
                      type="checkbox"
                      checked={humanSwapSkillForAbility}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setHumanSwapSkillForAbility(checked);
                        if (checked && ancestrySkills.length > 1) {
                          setAncestrySkills((prev) => prev.slice(0, 1));
                        }
                      }}
                      className="accent-clover-gold"
                    />
                    Fácil Aprendizado: trocar 1 perícia por <strong>+1 Habilidade (Geral ou Mágica)</strong> no Passo 5
                  </label>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {(ancestryObj.allowedSkills || SKILLS_OFFICIAL.filter((s) => s.type === 'Perícia').map((s) => s.id)).map(
                    (skId) => {
                      const sk = SKILLS_OFFICIAL.find((s) => s.id === skId);
                      if (!sk) return null;
                      const takenElsewhere = fixedSkillsSet.has(skId) || styleSkills.includes(skId);
                      const selected = ancestrySkills.includes(skId);
                      return (
                        <button
                          key={skId}
                          type="button"
                          disabled={takenElsewhere}
                          onClick={() => handleToggleAncestrySkill(skId)}
                          className={`text-left px-3 py-2 rounded-lg text-xs border transition ${
                            selected
                              ? 'bg-clover-gold/20 border-clover-gold text-clover-goldLight font-semibold'
                              : takenElsewhere
                              ? 'bg-clover-card/40 border-clover-border/50 text-slate-500 cursor-not-allowed'
                              : 'bg-clover-card border-clover-border text-slate-200 hover:border-clover-gold/50'
                          }`}
                        >
                          <div>{sk.name}</div>
                          <div className="text-[10px] opacity-75">
                            {takenElsewhere ? 'Já obtida' : sk.attr}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            {/* 4. Olho Tático (Especialista) */}
            {styleId === 'especialista' && (
              <div className="bg-clover-surface border border-clover-gold/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase text-clover-goldLight">
                      Olho Tático (Especialista — 2× BP)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Escolha exatamente 2 perícias proficientes (não-resistência) para dobrar seu Bônus de Proficiência.
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold ${
                      olhoTaticoSkills.length === 2 ? 'text-clover-emeraldLight' : 'text-clover-goldLight'
                    }`}
                  >
                    {olhoTaticoSkills.length} / 2
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {olhoTaticoEligible.map((sk) => {
                    const active = olhoTaticoSkills.includes(sk.id);
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => handleToggleOlhoTatico(sk.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                          active
                            ? 'bg-clover-gold text-clover-obsidian border-clover-gold'
                            : 'bg-clover-card border-clover-border text-slate-200'
                        }`}
                      >
                        {sk.name} {active ? '(2× BP)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= PASSO 5: HABILIDADES, DEFEITOS & RIQUEZA ================= */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Passo 5: Defeitos Opcionais, Habilidades e Riqueza Inicial ({SYSTEM_INFO.currencySymbol})
              </h3>
              <p className="text-xs text-slate-400">
                Complete sua cota exata de Habilidades e role sua riqueza inicial em Yul conforme seu Futuro.
              </p>
            </div>

            {/* Defeitos Opcionais */}
            {optRules.allowDefects && (
              <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase text-red-300">
                      Defeitos Opcionais (Máx. 1 Maior OU até 2 Menores)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      1 Defeito Maior = +1 Habilidade • Cada Defeito Menor = +2 PCM (ou 2 Menores = +1 Habilidade).
                    </div>
                  </div>
                  <span className="text-xs font-mono text-slate-300">
                    Maiores: {majorDefectCount}/1 • Menores: {minorDefectCount}/2
                  </span>
                </div>

                {minorDefectCount === 2 && (
                  <div className="flex flex-wrap items-center gap-3 text-xs bg-clover-card border border-clover-gold/30 rounded-lg p-2.5">
                    <span className="font-semibold text-clover-goldLight">Recompensa dos 2 Defeitos Menores:</span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        checked={minorDefectRewardMode === 'pcm'}
                        onChange={() => {
                          setMinorDefectRewardMode('pcm');
                          setAbilityIds((prev) => prev.slice(0, Math.max(0, abilityQuota - 1)));
                        }}
                        className="accent-clover-gold"
                      />
                      +4 PCM Extras no Banco
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        checked={minorDefectRewardMode === 'ability'}
                        onChange={() => setMinorDefectRewardMode('ability')}
                        className="accent-clover-gold"
                      />
                      +1 Habilidade (Geral ou Mágica)
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {DEFECTS_CATALOG.map((def) => {
                    const selected = defectIds.includes(def.id);
                    const disabled =
                      !selected &&
                      ((def.severity === 'Maior' && (majorDefectCount >= 1 || minorDefectCount > 0)) ||
                        (def.severity === 'Menor' && (majorDefectCount > 0 || minorDefectCount >= 2)));
                    return (
                      <button
                        key={def.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleToggleDefect(def)}
                        className={`text-left p-2.5 rounded-lg border text-xs transition ${
                          selected
                            ? 'bg-clover-crimson/15 border-clover-crimson text-white'
                            : 'bg-clover-card border-clover-border text-slate-300 hover:border-slate-500'
                        } disabled:opacity-35 disabled:cursor-not-allowed`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{def.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded ${
                              def.severity === 'Maior'
                                ? 'bg-red-500/20 text-red-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {def.severity}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{def.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Habilidades Gerais & Mágicas */}
            <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase text-clover-goldLight">
                    Habilidades Iniciais (Cota Exata)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Futuro ({futureObj.bonusAbilities})
                    {ancestryId === 'humano' && humanSwapSkillForAbility ? ' + Humano (1)' : ''}
                    {defectExtraAbility ? ' + Defeito (1)' : ''} = <strong>{abilityQuota}</strong> habilidade(s)
                  </div>
                </div>
                <span
                  className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full border ${
                    abilityIds.length === abilityQuota
                      ? 'bg-clover-emerald/15 border-clover-emerald text-clover-emeraldLight'
                      : 'bg-clover-gold/15 border-clover-gold text-clover-goldLight'
                  }`}
                >
                  {abilityIds.length} / {abilityQuota} selecionadas
                </span>
              </div>

              {abilityQuota === 0 ? (
                <div className="text-xs text-slate-400 bg-clover-card border border-clover-border rounded-lg p-3">
                  O Futuro <strong>{futureObj.name}</strong> começa com <strong>0 Habilidades extras</strong> no 1º nível (compensado pelo alto Banco de PCM e PM/nível). Você pode avançar ou escolher 1 Defeito acima caso queira liberar +1 Habilidade.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={abilitySearch}
                        onChange={(e) => setAbilitySearch(e.target.value)}
                        placeholder="Filtrar habilidade por nome ou efeito..."
                        className="bc-input w-full pl-8 py-1.5 text-xs"
                      />
                    </div>
                    {['todas', 'gerais', 'magicas'].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setAbilityFilter(tab)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border ${
                          abilityFilter === tab
                            ? 'bg-clover-gold/20 border-clover-gold text-clover-goldLight'
                            : 'bg-clover-card border-clover-border text-slate-400'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                    {filteredAbilities.map((ab) => {
                      const selected = abilityIds.includes(ab.id);
                      const disabled = !selected && abilityIds.length >= abilityQuota;
                      return (
                        <button
                          key={ab.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleToggleAbility(ab.id)}
                          className={`text-left p-3 rounded-lg border text-xs transition ${
                            selected
                              ? 'bg-clover-emerald/15 border-clover-emerald text-white'
                              : 'bg-clover-card border-clover-border text-slate-300 hover:border-slate-500'
                          } disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-white">{ab.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-clover-elevated text-clover-goldLight">
                              {ab.category} • {ab.req}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{ab.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Riqueza Inicial (Yul) */}
            <div className="bg-clover-surface border border-clover-gold/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase text-clover-goldLight flex items-center gap-1.5">
                  <Coins className="w-4 h-4" /> Riqueza Inicial — Futuro {futureObj.name}
                </div>
                <div className="text-xs text-slate-300 mt-1">
                  Fórmula oficial: <strong className="font-mono text-white">{futureObj.startingYulFormula} {SYSTEM_INFO.currencySymbol}</strong>{' '}
                  (Média: {futureObj.startingYulAvg} {SYSTEM_INFO.currencySymbol})
                </div>
                {yulInitial !== null && (
                  <div className="text-xs text-clover-emeraldLight mt-1 font-mono">
                    Definido: <strong>{yulInitial} {SYSTEM_INFO.currencySymbol}</strong> ({yulRollDetail})
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const res = rollStartingYul(futureObj.id);
                    setYulInitial(res.total);
                    setYulRollDetail(res.detail);
                  }}
                  className="bc-btn-gold text-xs"
                >
                  <Dices className="w-4 h-4" /> Rolar Riqueza
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setYulInitial(futureObj.startingYulAvg);
                    setYulRollDetail('Média Oficial');
                  }}
                  className="bc-btn-ghost text-xs"
                >
                  Usar Média ({futureObj.startingYulAvg} {SYSTEM_INFO.currencySymbol})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= PASSO 6: REVISÃO FINAL ================= */}
        {step === 6 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-lg font-bold text-clover-goldLight flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-clover-emeraldLight" />
                Passo 6: Revisão Final da Ficha
              </h3>
              <p className="text-xs text-slate-400">
                Todos os valores abaixo foram calculados automaticamente pelo motor oficial v2.1. Revise e salve no seu Grimório na nuvem.
              </p>
            </div>

            <div className="bg-clover-surface border border-clover-gold/40 rounded-xl p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-clover-border pb-4">
                <div>
                  <h4 className="font-display text-2xl font-bold text-white">{draftSheet.name}</h4>
                  <div className="text-xs text-slate-300 mt-1 flex flex-wrap gap-2">
                    <span>Nível {draftCalc.level} (BP +{draftCalc.bp})</span>
                    <span>•</span>
                    <span>{draftCalc.style.name}</span>
                    <span>•</span>
                    <span>{draftCalc.future.name}</span>
                    <span>•</span>
                    <span>{draftCalc.ancestry.name}</span>
                    <span>•</span>
                    <span>{draftCalc.origin.name}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="bc-badge-gold">{draftCalc.squad.name}</span>
                  <span className="bc-badge-emerald">
                    {draftCalc.antimagia
                      ? 'Antimagia (5 Folhas)'
                      : `${draftCalc.grimoire.name} • ${draftSheet.magicAffinityPrimary}`}
                  </span>
                </div>
              </div>

              {/* Status Principais */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-center">
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">PV Máx</div>
                  <div className="text-lg font-bold font-mono text-red-400">{draftCalc.resources.pvMax}</div>
                </div>
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">{draftCalc.resources.resourceLabel} Máx</div>
                  <div className="text-lg font-bold font-mono text-clover-emeraldLight">{draftCalc.resources.resourceMax}</div>
                </div>
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Banco PCM</div>
                  <div className="text-lg font-bold font-mono text-clover-goldLight">{draftCalc.grimoireStats.pcmBankTotal}</div>
                </div>
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Páginas</div>
                  <div className="text-lg font-bold font-mono text-white">{draftCalc.grimoireStats.pagesLimit}</div>
                </div>
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Defesa</div>
                  <div className="text-lg font-bold font-mono text-white">{draftCalc.combat.defensePassive}</div>
                </div>
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Esquiva / Bloq</div>
                  <div className="text-sm font-bold font-mono text-slate-200 mt-1">
                    {draftCalc.combat.dodgeTotal} / {draftCalc.combat.blockTotal}
                  </div>
                </div>
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">CD ({draftCalc.castingAttrKey})</div>
                  <div className="text-lg font-bold font-mono text-indigo-300">{draftCalc.combat.magicCd}</div>
                </div>
                <div className="bg-clover-card border border-clover-border rounded-lg p-2.5">
                  <div className="text-[10px] uppercase text-slate-400">Yul Inicial</div>
                  <div className="text-base font-bold font-mono text-clover-goldLight mt-0.5">
                    {draftSheet.yul} {SYSTEM_INFO.currencySymbol}
                  </div>
                </div>
              </div>

              {/* Atributos */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {ATTRIBUTES_LIST.map(({ id }) => (
                  <div key={id} className="bg-clover-card border border-clover-border rounded-lg p-2">
                    <div className="text-[10px] text-slate-400 font-bold">{id}</div>
                    <div className="font-mono font-bold text-white text-base">
                      {draftCalc.attributes[id].total}
                    </div>
                    <div className="font-mono text-xs text-clover-emeraldLight">
                      {formatSigned(draftCalc.attributes[id].mod)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Perícias e Habilidades */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div className="font-bold uppercase text-clover-emeraldLight">Perícias Proficientes</div>
                  <div className="flex flex-wrap gap-1.5">
                    {draftCalc.skills
                      .filter((s) => s.prof)
                      .map((s) => (
                        <span
                          key={s.id}
                          className="px-2 py-0.5 rounded bg-clover-card border border-clover-border font-mono"
                        >
                          {s.name} {formatSigned(s.total)} {s.doubleBp ? '★2×' : ''}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold uppercase text-clover-goldLight">Habilidades & Defeitos</div>
                  <div className="flex flex-wrap gap-1.5">
                    {abilityIds.length === 0 ? (
                      <span className="text-slate-500">Nenhuma habilidade extra selecionada.</span>
                    ) : (
                      abilityIds.map((id) => {
                        const ab = ALL_ABILITIES.find((x) => x.id === id);
                        return (
                          <span
                            key={id}
                            className="px-2 py-0.5 rounded bg-clover-emerald/15 border border-clover-emerald/30 text-clover-emeraldLight"
                          >
                            {ab?.name || id}
                          </span>
                        );
                      })
                    )}
                    {defectIds.map((id) => {
                      const df = DEFECTS_CATALOG.find((x) => x.id === id);
                      return (
                        <span
                          key={id}
                          className="px-2 py-0.5 rounded bg-clover-crimson/15 border border-clover-crimson/40 text-red-300"
                        >
                          Defeito: {df?.name || id}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {saveError && (
              <div className="bg-clover-crimson/15 border border-clover-crimson/60 rounded-lg p-3 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {saveError}
              </div>
            )}
          </div>
        )}

        {/* AVISO DE BUDGET LOCK QUANDO BLOQUEADO */}
        {!stepValidation.valid && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-3.5 text-xs text-amber-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <Lock className="w-3.5 h-3.5" /> Resolva as pendências abaixo para avançar:
            </div>
            {stepValidation.errors.map((err, i) => (
              <div key={i}>• {err}</div>
            ))}
          </div>
        )}

        {/* RODAPÉ DE NAVEGAÇÃO DO WIZARD */}
        <div className="flex items-center justify-between pt-3 border-t border-clover-border">
          <button
            type="button"
            disabled={step === 1 || saving}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="bc-btn-ghost"
          >
            <ArrowLeft className="w-4 h-4" /> Anterior
          </button>

          {step < 6 ? (
            <button
              type="button"
              disabled={!stepValidation.valid}
              onClick={() => setStep((s) => Math.min(6, s + 1))}
              className="bc-btn-gold"
            >
              Próximo Passo <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="bc-btn-emerald px-6"
            >
              <Save className="w-4 h-4" />
              {saving ? 'A gravar no Grimório...' : 'Criar Ficha e Salvar na Nuvem'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
