export const PCM_GRADES = [
  { grade: 1, label: 'Grau 1', minLevel: 1, pcmMin: 2, pcmMax: 6, basePm: 2, diceCap: 2, limitCap: 3 },
  { grade: 2, label: 'Grau 2', minLevel: 5, pcmMin: 7, pcmMax: 11, basePm: 5, diceCap: 4, limitCap: 5 },
  { grade: 3, label: 'Grau 3', minLevel: 9, pcmMin: 12, pcmMax: 16, basePm: 9, diceCap: 6, limitCap: 8 },
];

export const PCM_BASE_EFFECTS = [
  { id: 'dano', name: 'Dano Mágico', pcmPerUnit: 2, unitLabel: '1d6', countsAsDice: true, scalable: true, minGrade: 1, desc: 'Causa dano do seu Atributo Mágico (+Mod. INT/FOR 1x).' },
  { id: 'cura', name: 'Cura Mágica', pcmPerUnit: 2, unitLabel: '1d6', countsAsDice: true, scalable: true, minGrade: 1, desc: 'Restaura PV do alvo (+Mod. INT 1x).' },
  { id: 'barreira', name: 'Barreira / Escudo', pcmPerUnit: 2, unitLabel: '1d8 PV Temp', countsAsDice: true, scalable: true, minGrade: 1, desc: 'Concede PV Temporários por 1 minuto (+Mod. INT 1x).' },
  { id: 'criacao_arma', name: 'Criação de Arma', pcmPerUnit: 3, unitLabel: '1d8 (cena)', countsAsDice: false, scalable: false, minGrade: 1, desc: 'Arma elemental pela cena sem Concentração; usa INT/FOR e proficiência automática.' },
  { id: 'reforco_2', name: 'Reforço / Enfraquecimento (+2 / +3m)', pcmPerUnit: 2, unitLabel: '+2 ou +3m', countsAsDice: false, scalable: false, minGrade: 1, desc: 'Bônus ou penalidade de ±2 em Ataque/Def/RD/Perícia ou ±3m de deslocamento.' },
  { id: 'reforco_4', name: 'Reforço / Enfraquecimento (+4 / +6m)', pcmPerUnit: 5, unitLabel: '+4 ou +6m', countsAsDice: false, scalable: false, minGrade: 1, desc: 'Bônus ou penalidade de ±4 em Ataque/Def/RD/Perícia ou ±6m de deslocamento.' },
  { id: 'cond_leve', name: 'Condição Leve', pcmPerUnit: 2, unitLabel: 'Leve', countsAsDice: false, scalable: false, minGrade: 1, desc: 'Empurrar 3m, Caído, Lento ou Desequilibrado.' },
  { id: 'cond_media', name: 'Condição Média', pcmPerUnit: 4, unitLabel: 'Média', countsAsDice: false, scalable: false, minGrade: 1, desc: 'Agarrado, Cego, Surdo, Amedrontado, Envenenado ou Silenciado.' },
  { id: 'cond_pesada', name: 'Condição Pesada (Grau 2+)', pcmPerUnit: 7, unitLabel: 'Pesada', countsAsDice: false, scalable: false, minGrade: 2, desc: 'Atordoado, Paralisado ou Petrificado. Exige Grau 2+.' },
  { id: 'teleporte', name: 'Teleporte / Portal (9m)', pcmPerUnit: 4, unitLabel: '9m (+2 PCM dobra)', countsAsDice: false, scalable: false, minGrade: 1, desc: 'Teleporta alvo a ponto visível em 9m; involuntários resistem com Vontade.' },
  { id: 'voo', name: 'Voo / Levitação', pcmPerUnit: 3, unitLabel: 'Voo', countsAsDice: false, scalable: false, minGrade: 1, desc: 'Concede deslocamento de voo igual ao terrestre durante a magia.' },
  { id: 'invocacao', name: 'Invocação / Construto', pcmPerUnit: 4, unitLabel: 'Construto (+2 PCM evolui)', countsAsDice: false, scalable: false, minGrade: 1, desc: 'PV = 6×PCM, Def 10+BP, 9m, ataque 1d6+INT (Ação Bônus).' },
];

export const PCM_PARAMETERS = {
  execution: [
    { id: 'completa', label: 'Ação Completa', pcm: -2 },
    { id: 'padrao', label: 'Ação Padrão (Padrão)', pcm: 0 },
    { id: 'movimento', label: 'Ação de Movimento', pcm: 2 },
    { id: 'bonus', label: 'Ação Bônus', pcm: 3 },
    { id: 'reacao', label: 'Reação', pcm: 3 },
  ],
  range: [
    { id: 'pessoal_toque', label: 'Pessoal ou Toque', pcm: -1 },
    { id: 'curto', label: 'Curto — 9m (Padrão)', pcm: 0 },
    { id: 'medio', label: 'Médio — 18m', pcm: 2 },
    { id: 'longo', label: 'Longo — 36m', pcm: 4 },
  ],
  targetArea: [
    { id: 'alvo_1', label: '1 Alvo (Padrão)', pcm: 0, isArea: false },
    { id: 'alvo_2', label: '+1 Alvo (2 Alvos)', pcm: 2, isArea: false },
    { id: 'linha_9_cone_45', label: 'Linha 9m ou Cone 4,5m', pcm: 2, isArea: true },
    { id: 'esfera_3_cone_9', label: 'Esfera 3m ou Cone 9m', pcm: 3, isArea: true },
    { id: 'esfera_6', label: 'Esfera 6m', pcm: 5, isArea: true },
  ],
  duration: [
    { id: 'instantanea', label: 'Instantânea / 1 Turno (Padrão)', pcm: 0 },
    { id: 'turnos_3', label: '3 Turnos (sem Conc.)', pcm: 2 },
    { id: 'cena_conc', label: 'Cena (com Concentração)', pcm: 3 },
    { id: 'cena_sem_conc', label: 'Cena (sem Concentração)', pcm: 5 },
    { id: 'runa_1h', label: 'Runa / Armadilha (1h)', pcm: 2 },
  ],
};

export const PCM_EXTRAS = [
  { id: 'subir_passo', name: 'Subir Passo do Dado (máx. 2x)', pcm: 2, maxStacks: 2, desc: 'Eleva o dado em +1 degrau (d6 → d8 → d10).' },
  { id: 'dano_continuo', name: 'Dano Contínuo', pcm: 2, maxStacks: 1, desc: 'Metade dos dados no início do turno seguinte (Fortitude anula).' },
  { id: 'perfurante', name: 'Perfurante', pcm: 3, maxStacks: 1, desc: 'Ignora metade da RD passiva do alvo.' },
  { id: 'seletivo', name: 'Seletivo', pcm: 2, maxStacks: 1, desc: 'Poupa aliados escolhidos dentro da área.' },
  { id: 'preciso_potente', name: 'Preciso / Potente', pcm: 2, maxStacks: 1, desc: '+2 na rolagem de ataque OU +1 na CD da magia.' },
  { id: 'dano_garantido', name: 'Dano Garantido', pcm: 2, maxStacks: 1, desc: 'Causa metade do dano mesmo errando a rolagem de ataque.' },
  { id: 'critico_aprimorado', name: 'Crítico Aprimorado', pcm: 2, maxStacks: 1, desc: '+1 na margem de ameaça OU +1 no multiplicador.' },
];

export const PCM_LIMITATIONS = [
  { id: 'recarga_curta', name: 'Recarga Curta', pcmReturn: 2, maxStacks: 1, extraPmCost: 0, desc: 'Precisa aguardar 1 turno inteiro antes de reutilizar.' },
  { id: 'uso_unico_cena', name: 'Uso Único na Cena', pcmReturn: 4, maxStacks: 1, extraPmCost: 0, desc: 'Só pode ser conjurada 1 vez por combate.' },
  { id: 'custo_pesado', name: 'Custo Pesado (+2 PM; máx. 2x)', pcmReturn: 2, maxStacks: 2, extraPmCost: 2, desc: 'Aumenta o custo em PM da magia em +2 PM por aplicação.' },
  { id: 'imovel_conjurar', name: 'Imóvel ao Conjurar', pcmReturn: 1, maxStacks: 1, extraPmCost: 0, desc: 'Seu deslocamento cai para 0m neste turno (ou no próximo se Reação).' },
  { id: 'condicional', name: 'Condicional', pcmReturn: 2, maxStacks: 1, extraPmCost: 0, desc: 'Exige requisito real em cena (alvo molhado, terreno natural, etc.).' },
  { id: 'desgaste_fisico', name: 'Desgaste Físico', pcmReturn: 2, maxStacks: 1, extraPmCost: 0, desc: 'Sofre 1d6 de dano por Grau da magia (sem RD).' },
  { id: 'canalizacao_obvia', name: 'Canalização Óbvia', pcmReturn: 2, maxStacks: 1, extraPmCost: 0, desc: 'Exige Ação Bônus prévia OU concede +2 na Esquiva do alvo.' },
];
