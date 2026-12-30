export const GENERAL_ABILITIES = [
  { id: 'acrobatico', name: 'Acrobático', category: 'Geral', req: 'DES 13', desc: 'Usa DES em Atletismo; ignora terreno difícil natural; metade do dano de queda.', mods: {} },
  { id: 'acuidade_arma', name: 'Acuidade com Arma', category: 'Geral', req: 'DES 13', desc: 'Usa DES no ataque e dano de qualquer arma CaC de uma mão.', mods: {} },
  { id: 'alerta', name: 'Alerta', category: 'Geral', req: '—', desc: '+2 em Percepção e Iniciativa; nunca é pego de Surpresa consciente.', mods: { initiative: 2, skills: { percepcao: 2 } } },
  { id: 'aparencia_inofensiva', name: 'Aparência Inofensiva', category: 'Geral', req: 'CAR 13', desc: '1x/cena, primeiro atacante faz Vontade (CD 10+BP+CAR) ou perde o ataque.', mods: {} },
  { id: 'armas_pesadas', name: 'Armas Pesadas', category: 'Geral', req: '—', desc: 'Prof. em armas marciais e armaduras pesadas (sem FOR 15); +1 dano com armas Pesadas/2M.', mods: {} },
  { id: 'arte_soco', name: 'Arte do Soco', category: 'Geral', req: '—', desc: 'Ataques desarmados causam 1d8 (1d10 no Nv 5) e contam como armas leves.', mods: {} },
  { id: 'ataque_poderoso', name: 'Ataque Poderoso', category: 'Geral', req: 'FOR 13', desc: '-2 ataque/+4 dano CaC (-3/+6 Nv 5; -4/+8 Nv 9).', mods: {} },
  { id: 'atletico', name: 'Atlético', category: 'Geral', req: 'FOR 13', desc: '+2 Atletismo, +1,5m deslocamento e Vantagem para escalar, nadar ou saltar.', mods: { speedM: 1.5, skills: { atletismo: 2 } } },
  { id: 'bloqueador', name: 'Bloqueador', category: 'Geral', req: 'FOR 13', desc: '+BP no Bloqueio Firme; +1 Defesa Passiva com escudo equipado.', mods: {}, conditionalFlag: 'bloqueador' },
  { id: 'casca_dura', name: 'Casca Dura', category: 'Geral', req: 'CON 13, sem armadura', desc: 'Sem armadura, recebe RD passiva igual ao BP (acumula com Pele de Mana).', mods: {}, conditionalFlag: 'casca_dura' },
  { id: 'corpo_preparado', name: 'Corpo Preparado', category: 'Geral', req: 'CON 13', desc: 'No Contra-Ataque, reduz dano recebido pela metade antes da RD e paga 1 PM/PVi.', mods: {} },
  { id: 'esquiva', name: 'Esquiva', category: 'Geral', req: 'DES 13', desc: '+1 Defesa Passiva permanente e +2 adicional em Esquiva Ágil.', mods: { defense: 1, dodge: 2 } },
  { id: 'estilo_arma_longa', name: 'Estilo de Arma Longa', category: 'Geral', req: 'FOR 13', desc: '+1 ataque com alongadas, ataca adjacentes (1,5m) e provoca AdO ao entrar no alcance.', mods: {} },
  { id: 'estilo_duas_armas', name: 'Estilo de Duas Armas', category: 'Geral', req: 'DES 13', desc: 'Ataque secundário com Ação Bônus somando modificador de atributo no dano.', mods: {} },
  { id: 'foco_arma', name: 'Foco em Arma', category: 'Geral', req: 'Prof. com a arma', desc: '+1 ataque e +1 dano com 1 tipo de arma ou Criação de Arma.', mods: {} },
  { id: 'perito_percepcao_mana', name: 'Perito em Percepção de Mana', category: 'Geral', req: 'Possuir Mana', desc: 'Sente mana a 15×SAB/INT m (100× concentrando); Vantagem em Percepção contra alvos com mana.', mods: {} },
  { id: 'preparado', name: 'Preparado', category: 'Geral', req: 'DES 13', desc: 'Soma BP na Iniciativa e +1,5m deslocamento na 1ª rodada.', mods: {}, conditionalFlag: 'preparado' },
  { id: 'presenca_aterradora', name: 'Presença Aterradora', category: 'Geral', req: 'Prof. Intimidação', desc: 'Ação Padrão + 2 PM/PVi: inimigos a 9m fazem Vontade (CD 10+BP+CAR/FOR) ou Amedrontados.', mods: {} },
  { id: 'soco_rapido', name: 'Soco Rápido', category: 'Geral', req: 'DES 13', desc: 'Usa DES em ataques desarmados e ganha 1 golpe desarmado extra como Ação Bônus.', mods: {} },
  { id: 'sortudo', name: 'Sortudo', category: 'Geral', req: '—', desc: '2x/Descanso Curto (2 PM/PVi): rerrola qualquer d20 recém-rolado.', mods: {} },
  { id: 'treinado_pontaria', name: 'Treinado em Pontaria', category: 'Geral', req: '—', desc: 'Com arcos/bestas: ignora cobertura parcial, sem Desv. em alcance longo e +2 dano.', mods: {} },
];

export const MAGICAL_ABILITIES = [
  { id: 'armadilha_runica', name: 'Armadilha Rúnica', category: 'Mágica', req: 'INT 13', desc: 'Grava até BP magias de Grau 1–2 como Runa Oculta (1 min, sem custo de PCM Runa).', mods: {} },
  { id: 'bencao_mana', name: 'Bênção de Mana', category: 'Mágica', req: 'Possuir Mana', desc: '+2 PM máximos por nível (retroativo).', mods: { pmPerLevel: 2 } },
  { id: 'controle_mana', name: 'Controle de Mana', category: 'Mágica', req: 'INT 15', desc: 'Ao errar ataque mágico ou alvo resistir sem efeito (1 alvo), recupera metade dos PM (mín. 1).', mods: {} },
  { id: 'cura_gentil', name: 'Cura Gentil', category: 'Mágica', req: 'Possuir Mana', desc: 'Soma CAR ou SAB (mín. +1) aos PV de curas e PV Temp de barreiras.', mods: {} },
  { id: 'especialista_elemental', name: 'Especialista Elemental', category: 'Mágica', req: 'INT 13', desc: 'Magias do elemento ignoram metade da RD passiva e causam +1 dano por dado (máx. +BP).', mods: {} },
  { id: 'foco_concentrado', name: 'Foco Concentrado', category: 'Mágica', req: 'CON 13 ou INT 13', desc: 'Vantagem em Fortitude para Concentração e +1 CD em magias sustentadas.', mods: {} },
  { id: 'magia_acelerada', name: 'Magia Acelerada', category: 'Mágica', req: 'INT 15', desc: '1x/turno, reduz execução para Ação Bônus pagando +3 PM (Grau 1) ou +5 PM (Grau 2).', mods: {} },
  { id: 'magia_combinada', name: 'Magia Combinada', category: 'Mágica', req: '—', desc: 'Reação + 2 PM quando aliado a 9m conjura: +2 ataque (ou +1 CD) e +1d6 dano por Grau.', mods: {} },
  { id: 'paginas_expandidas_1', name: 'Páginas Expandidas (I)', category: 'Mágica', req: 'INT 13', desc: '+3 PCM no Banco Global e +2 no Limite de Páginas Preenchidas.', mods: { pcmBonus: 3, pagesBonus: 2 } },
  { id: 'paginas_expandidas_2', name: 'Páginas Expandidas (II)', category: 'Mágica', req: 'INT 13, Páginas Expandidas I', desc: 'Segunda aquisição: +3 PCM adicionais e +2 no Limite de Páginas.', mods: { pcmBonus: 3, pagesBonus: 2 } },
  { id: 'reserva_emergencia', name: 'Reserva de Emergência', category: 'Mágica', req: '—', desc: 'Respirar Mana/Fôlego vira Ação Padrão e recupera 3×BP pontos.', mods: {} },
];

export const ALL_ABILITIES = [...GENERAL_ABILITIES, ...MAGICAL_ABILITIES];

export const DEFECTS_CATALOG = [
  { id: 'cego', name: 'Cego', severity: 'Maior', reward: '+1 Habilidade', desc: 'Falha em visão; percebe até 4,5m; ataques além de 4,5m com Desvantagem e -2 Def contra distância.', mods: {} },
  { id: 'corpo_fragil', name: 'Corpo Frágil', severity: 'Maior', reward: '+1 Habilidade', desc: '-2 PV máximos por nível (piso = Nível) e -2 em Fortitude.', mods: { pvPerLevel: -2, skills: { fortitude: -2 } } },
  { id: 'mana_instavel', name: 'Mana Instável', severity: 'Maior', reward: '+1 Habilidade', desc: '1 natural em ataque mágico ou falha em Concentração causa 1d6/Grau sem RD e +2 PM gastos.', mods: {} },
  { id: 'mudo', name: 'Mudo', severity: 'Maior', reward: '+1 Habilidade', desc: 'Desvantagem em perícias sociais vocais e exige linha de visão para suporte/comando.', mods: {} },
  { id: 'perna_debilitada', name: 'Perna Debilitada', severity: 'Maior', reward: '+1 Habilidade', desc: '-3m deslocamento base (mín. 4,5m antes de Exaustão); sem Disparada em turnos seguidos.', mods: { speedM: -3 }, conditionalFlag: 'perna_debilitada' },
  { id: 'sem_um_braco', name: 'Sem um Braço', severity: 'Maior', reward: '+1 Habilidade', desc: 'Sem armas 2M nem Escudo+Arma; Desv. em Atletismo/Prestidigitação de 2 mãos e -2 vs desarmar.', mods: {} },
  { id: 'caolho', name: 'Caolho (Visão Parcial)', severity: 'Menor', reward: '+1 Perícia ou +2 PCM', desc: '-2 em Percepção visual e ataques à distância além de 9m.', mods: {} },
  { id: 'divida_infame', name: 'Dívida ou Marca Infame', severity: 'Menor', reward: '+1 Perícia ou +2 PCM', desc: 'Entrega 20% das recompensas OU Desvantagem em Diplomacia com autoridades.', mods: {} },
  { id: 'fobia_severa', name: 'Fobia Severa', severity: 'Menor', reward: '+1 Perícia ou +2 PCM', desc: 'Vontade CD 12 ao enfrentar gatilho na cena ou Amedrontado por 1 turno.', mods: {} },
  { id: 'insonia_sono_pesado', name: 'Insônia / Sono Pesado', severity: 'Menor', reward: '+1 Perícia ou +2 PCM', desc: 'Descanso Longo exige 10h; se acordado de surpresa, -2 na Iniciativa.', mods: {} },
  { id: 'orgulho_incontrolavel', name: 'Orgulho Incontrolável', severity: 'Menor', reward: '+1 Perícia ou +2 PCM', desc: 'Desvantagem em Vontade contra provocações e CD 12 para recuar de duelo.', mods: {} },
  { id: 'sem_instrucao', name: 'Sem Instrução Formal', severity: 'Menor', reward: '+1 Perícia ou +2 PCM', desc: 'Desvantagem em História, Conhecimento acadêmico e Diplomacia na Região Nobre.', mods: {} },
];
