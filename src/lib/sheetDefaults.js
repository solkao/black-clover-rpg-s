import { SKILLS_OFFICIAL } from '../data/rulesBase';

export function createEmptySkillsState() {
  return SKILLS_OFFICIAL.reduce((acc, skill) => {
    acc[skill.id] = { prof: false, doubleBp: false, other: 0 };
    return acc;
  }, {});
}

export function createDefaultSheet({ ownerId, ownerName = '', campaignId = null } = {}) {
  return {
    schemaVersion: '2.1',
    ownerId: ownerId || '',
    ownerName,
    campaignId,

    name: 'Novo Cavaleiro Mágico',
    level: 1,
    xp: 0,
    xpInitialExtra: 0,
    starsGold: 0,
    starsBlack: 0,
    starsGoldExtra: 0,
    starsBlackExtra: 0,
    rank: 'Cavaleiro Mágico Júnior (5ª Classe)',

    styleId: 'combatente',
    combatenteStance: 'golpe_pesado',
    especialistaInitAttr: 'INT',
    futureId: 'plebeu',
    ancestryId: 'humano',
    originId: 'fazendeiro',
    squadId: 'sem_esquadrao',
    grimoireTypeId: 'trevo_3',
    antimagia: false,
    magicAffinityPrimary: '',
    magicAffinitySecondary: '',

    attributes: {
      FOR: { base: 10, bonus: 0 },
      DES: { base: 10, bonus: 0 },
      CON: { base: 10, bonus: 0 },
      INT: { base: 10, bonus: 0 },
      SAB: { base: 10, bonus: 0 },
      CAR: { base: 10, bonus: 0 },
    },

    pvCurrent: 10,
    pvTemp: 0,
    pvBonusExtra: 0,
    pmCurrent: 12,
    pmTemp: 0,
    pmBonusExtra: 0,
    pviCurrent: 0,
    pviBonusExtra: 0,
    exhaustion: 0,
    reactionUsed: false,
    peleDeManaActive: false,
    zonaDeManaActive: false,
    speedBaseOverride: null,
    defenseHabBonus: 0,
    initiativeBonus: 0,

    skills: createEmptySkillsState(),

    pcmBonusExtra: 0,
    pagesBonusExtra: 0,
    signatureSpellId: null,
    spells: [],

    yul: 0,
    yulInitial: 0,
    yulSpent: 0,
    carryBonusExtra: 0,
    armor: {
      id: null,
      name: 'Nenhuma',
      category: 'Nenhuma',
      equipped: false,
      defenseBonus: 0,
      rdPassive: 0,
      penalty: 0,
      weight: 0,
      mods: [],
      material: null,
    },
    shield: {
      id: null,
      name: 'Nenhum',
      type: 'Nenhum',
      equipped: false,
      defenseBonus: 0,
      rdBlock: 0,
      penalty: 0,
      weight: 0,
      mods: [],
      material: null,
    },
    focus: {
      id: null,
      name: '',
      equipped: false,
      attackBonus: 0,
      cdBonus: 0,
      concBonus: 0,
      weight: 0,
      mods: [],
      material: null,
    },
    weapons: [],
    alchemy: [],
    inventory: [],
    customAttack: { name: '', attackFormula: '', damageFormula: '', cost: '', notes: '' },

    abilityIds: [],
    customAbilities: [],
    defectIds: [],
    customDefects: [],

    profile: {
      portraitUrl: '',
      age: '',
      gender: '',
      heightWeight: '',
      hair: '',
      eyes: '',
      skinMarks: '',
      personality: '',
      goals: '',
      bonds: '',
      backstory: '',
      alliesRivals: '',
    },
    missionsLog: [],

    createdAt: null,
    updatedAt: null,
  };
}

export function createDefaultCampaign({ gmId, gmProfile, title, description = '', mode = 'standard', optionalRules = {} }) {
  const rand = () => Math.random().toString(36).substring(2, 8).toUpperCase();
  const baseCode = `BC-${rand()}`;
  return {
    title: title || 'Nova Campanha de Clover',
    description,
    bannerUrl: '',
    systemVersion: '2.1',
    mode,
    optionalRules: {
      allowAntimagia: Boolean(optionalRules.allowAntimagia),
      allowRareGrimoires: Boolean(optionalRules.allowRareGrimoires),
      allowDefects: optionalRules.allowDefects !== false,
      allowFutureRoll1d100: Boolean(optionalRules.allowFutureRoll1d100),
    },
    joinCode: baseCode,
    coGmCode: `${baseCode}-GM${rand().slice(0, 3)}`,
    gmId,
    memberIds: [gmId],
    coGmIds: [],
    coGmEmails: [],
    memberProfiles: {
      [gmId]: {
        name: gmProfile?.displayName || 'Mestre',
        email: (gmProfile?.email || '').toLowerCase(),
        photoURL: gmProfile?.photoURL || '',
        role: 'gm',
      },
    },
    createdAt: null,
    updatedAt: null,
  };
}
