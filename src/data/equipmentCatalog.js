export const ARMORS_CATALOG = [
  { id: 'manto_couro', name: 'Manto Reforçado / Couro', category: 'Leve', price: 25, weight: 4, defenseBonus: 1, rdPassive: 1, penalty: 0 },
  { id: 'couro_batido', name: 'Couro Batido / Traje Tático', category: 'Leve', price: 80, weight: 6, defenseBonus: 1, rdPassive: 2, penalty: 0 },
  { id: 'cota_malha', name: 'Cota de Malha', category: 'Média', price: 350, weight: 15, defenseBonus: 2, rdPassive: 3, penalty: -2 },
  { id: 'couraca_aco', name: 'Couraça de Aço', category: 'Média', price: 750, weight: 12, defenseBonus: 2, rdPassive: 4, penalty: -1 },
  { id: 'armadura_placas', name: 'Armadura de Placas', category: 'Pesada', reqStr: 15, price: 1800, weight: 25, defenseBonus: 3, rdPassive: 5, penalty: -3 },
  { id: 'armadura_cavaleiro', name: 'Armadura de Cavaleiro Mágico', category: 'Pesada', reqStr: 15, price: 3500, weight: 22, defenseBonus: 3, rdPassive: 6, penalty: -2, note: '+1 Resistências contra Magia' },
];

export const SHIELDS_CATALOG = [
  { id: 'escudo_leve', name: 'Escudo Leve (Broquel)', type: 'Escudo Leve', price: 40, weight: 2.5, defenseBonus: 1, rdBlock: 1, penalty: 0 },
  { id: 'escudo_pesado', name: 'Escudo Pesado', type: 'Escudo Pesado', price: 120, weight: 6, defenseBonus: 2, rdBlock: 2, penalty: -1 },
];

export const WEAPONS_CATALOG = [
  { id: 'adaga', name: 'Adaga', group: 'Simples', price: 2, damage: '1d4', damageType: 'Perfurante', attr: 'DES', weight: 0.5, props: 'Acuidade, Leve, Arremesso (6/18m)' },
  { id: 'bordao', name: 'Bordão / Cajado Simples', group: 'Simples', price: 5, damage: '1d6', damageType: 'Contundente', attr: 'FOR', weight: 1.5, props: 'Versátil (1d8)' },
  { id: 'espada_curta', name: 'Espada Curta', group: 'Simples', price: 10, damage: '1d6', damageType: 'Perf./Cort.', attr: 'DES', weight: 1, props: 'Acuidade, Leve' },
  { id: 'foice', name: 'Foice', group: 'Simples', price: 4, damage: '1d6', damageType: 'Cortante', attr: 'FOR', weight: 1, props: 'Leve' },
  { id: 'lanca', name: 'Lança', group: 'Simples', price: 3, damage: '1d6', damageType: 'Perfurante', attr: 'FOR', weight: 1.5, props: 'Arremesso (6/18m), Versátil (1d8)' },
  { id: 'martelo_maca', name: 'Martelo / Maça', group: 'Simples', price: 10, damage: '1d6', damageType: 'Contundente', attr: 'FOR', weight: 2, props: '—' },
  { id: 'arco_curto', name: 'Arco Curto', group: 'Simples', price: 25, damage: '1d6', damageType: 'Perfurante', attr: 'DES', weight: 1, props: 'Munição (24/72m), Duas Mãos' },
  { id: 'chicote', name: 'Chicote', group: 'Marcial', price: 5, damage: '1d4', damageType: 'Cortante', attr: 'DES', weight: 1, props: 'Acuidade, Alongada (3m), +2 Derrubar/Desarmar' },
  { id: 'espada_longa', name: 'Espada Longa', group: 'Marcial', price: 20, damage: '1d8', damageType: 'Cortante', attr: 'FOR', weight: 1.5, props: 'Versátil (1d10)' },
  { id: 'espada_bastarda', name: 'Espada Bastarda', group: 'Marcial', price: 35, damage: '1d10', damageType: 'Cortante', attr: 'FOR', weight: 2.5, props: 'Versátil (1d12); FOR 13 p/ 1 mão' },
  { id: 'espada_grande', name: 'Espada Grande', group: 'Marcial', price: 50, damage: '2d6', damageType: 'Cortante', attr: 'FOR', weight: 3, props: 'Pesada, Duas Mãos' },
  { id: 'foice_grande', name: 'Foice Grande', group: 'Marcial', price: 40, damage: '1d10', damageType: 'Cortante', attr: 'FOR', weight: 3, props: 'Alongada (3m), Pesada, Duas Mãos' },
  { id: 'katana', name: 'Katana', group: 'Marcial', price: 30, damage: '1d8', damageType: 'Cortante', attr: 'DES', weight: 1.5, props: 'Acuidade, Versátil (1d10)' },
  { id: 'lanca_longa', name: 'Lança Longa', group: 'Marcial', price: 40, damage: '1d10', damageType: 'Perfurante', attr: 'FOR', weight: 3, props: 'Alongada (3m), Duas Mãos' },
  { id: 'machado_grande', name: 'Machado Grande', group: 'Marcial', price: 35, damage: '1d12', damageType: 'Cortante', attr: 'FOR', weight: 3.5, props: 'Pesada, Duas Mãos' },
  { id: 'naginata', name: 'Naginata', group: 'Marcial', price: 35, damage: '1d10', damageType: 'Cortante', attr: 'FOR', weight: 2, props: 'Alongada (3m), Duas Mãos' },
  { id: 'tridente', name: 'Tridente', group: 'Marcial', price: 15, damage: '1d6', damageType: 'Perfurante', attr: 'FOR', weight: 2, props: 'Arremesso (6/18m), Versátil (1d8)' },
  { id: 'wakizashi', name: 'Wakizashi', group: 'Marcial', price: 15, damage: '1d6', damageType: 'Cortante', attr: 'DES', weight: 1, props: 'Acuidade, Leve' },
  { id: 'arco_longo', name: 'Arco Longo', group: 'Marcial', price: 50, damage: '1d8', damageType: 'Perfurante', attr: 'DES', weight: 1, props: 'Munição (36/120m), Pesada, Duas Mãos' },
  { id: 'besta_pesada', name: 'Besta Pesada', group: 'Marcial', price: 75, damage: '1d10', damageType: 'Perfurante', attr: 'DES', weight: 4.5, props: 'Munição (30/90m), Pesada, Recarga, 2M' },
];

export const FOCUSES_CATALOG = [
  { id: 'varinha', name: 'Varinha', price: 150, damage: '1d4', weight: 0.5, attackBonus: 1, cdBonus: 0, concBonus: 0, desc: '1 mão; +1 Ataque Mágico.' },
  { id: 'cajado_magico', name: 'Cajado Mágico', price: 250, damage: '1d6', weight: 1.5, attackBonus: 1, cdBonus: 0, concBonus: 1, desc: 'Versátil (1d8); +1 Ataque Mágico e +1 Fortitude para Concentração.' },
  { id: 'vassoura_magica', name: 'Vassoura Mágica', price: 300, damage: '1d4', weight: 1.5, attackBonus: 0, cdBonus: 0, concBonus: 0, desc: 'Voo livre fora de combate; em combate 1 PM + Mov. = Voo 9m (12m Bruxa).' },
];

export const ALCHEMY_CATALOG = [
  { id: 'acido', name: 'Ácido', type: 'Bomba / Veneno', price: 15, weight: 0.5, effect: 'Ação Padrão (9m): 2d6 ácido (Reflexos CD 10+BP+DES metade).' },
  { id: 'antidoto', name: 'Antídoto Alquímico', type: 'Antídoto', price: 25, weight: 0.1, effect: 'Encerra Envenenado ou Vantagem em Fortitude contra venenos por 1h.' },
  { id: 'balsamo', name: 'Bálsamo Restaurador', type: 'Cura (PV)', price: 15, weight: 0.5, effect: 'Restaura 2d4 + 2 PV (toque).' },
  { id: 'bomba_alquimica', name: 'Bomba Alquímica', type: 'Bomba / Veneno', price: 60, weight: 0.5, effect: 'Arremesso 9m, esfera 3m: 3d6 fogo/impacto (Reflexos CD 12+BP metade).' },
  { id: 'essencia_mana', name: 'Essência de Mana', type: 'Mana (PM)', price: 60, weight: 0.2, effect: 'Recupera 2d6 + 2 PM (máx. 2/Descanso Curto).' },
  { id: 'tonico_vigor', name: 'Tônico de Vigor', type: 'Buff / Tônico', price: 50, weight: 0.2, effect: 'Recupera 2d4 + 2 PVi ou Vantagem em Fortitude vs fadiga (máx. 2/Descanso Curto).' },
];

export const SUPPLIES_CATALOG = [
  { id: 'bolsa_grimorio', name: 'Bolsa de Grimório Reforçada', price: 15, weight: 0.5 },
  { id: 'corda_canhamo', name: 'Corda de Cânhamo (10m)', price: 1, weight: 5 },
  { id: 'flechas_20', name: 'Flechas / Virotes (20 un.)', price: 3, weight: 0.5 },
  { id: 'instrumento', name: 'Instrumento Musical', price: 50, weight: 1.5 },
  { id: 'kit_ladrao', name: 'Kit de Ladrão (Gazuas)', price: 25, weight: 0.5 },
  { id: 'kit_primeiros_socorros', name: 'Kit de Primeiros Socorros (5 usos)', price: 15, weight: 1 },
  { id: 'lampiao_mana', name: 'Lampião de Mana (9m)', price: 20, weight: 0.5 },
  { id: 'racao_viagem', name: 'Ração de Viagem (1 dia)', price: 0.5, weight: 0.5 },
  { id: 'saco_dormir', name: 'Saco de Dormir', price: 1, weight: 2.5 },
  { id: 'traje_plebeu', name: 'Traje de Plebeu', price: 0.5, weight: 1 },
  { id: 'traje_viajante', name: 'Traje de Viajante', price: 5, weight: 2 },
  { id: 'traje_camuflado', name: 'Traje Camuflado (+1 Furtividade)', price: 20, weight: 2 },
  { id: 'traje_corte', name: 'Traje da Corte (+1 Diplomacia c/ nobres)', price: 50, weight: 2 },
];

export const MODIFICATION_SLOT_COSTS = [0, 150, 800, 2500, 5500];

export const MODIFICATIONS_CATALOG = [
  { id: 'certeira', name: 'Certeira', appliesTo: ['weapon'], slots: 1, desc: '+1 nas rolagens de ataque.' },
  { id: 'pungente', name: 'Pungente', appliesTo: ['weapon'], slots: 2, req: 'certeira', desc: '+2 ataque (substitui Certeira; 2 slots).' },
  { id: 'cruel', name: 'Cruel', appliesTo: ['weapon'], slots: 1, desc: '+1 nas rolagens de dano.' },
  { id: 'atroz', name: 'Atroz', appliesTo: ['weapon'], slots: 2, req: 'cruel', desc: '+2 dano (substitui Cruel; 2 slots).' },
  { id: 'precisa', name: 'Precisa', appliesTo: ['weapon'], slots: 1, desc: '+1 Margem de Ameaça (incompatível com Maciça).' },
  { id: 'macica', name: 'Maciça', appliesTo: ['weapon'], slots: 1, desc: '+1 Multiplicador de Crítico (incompatível com Precisa).' },
  { id: 'mira_telescopica', name: 'Mira Telescópica', appliesTo: ['weapon'], slots: 1, desc: '+50% alcance e ignora cobertura parcial em curto.' },
  { id: 'canalizador_runico', name: 'Canalizador Rúnico', appliesTo: ['focus'], slots: 1, desc: '+1 Ataque Mágico OU +1 CD (máx. 1x).' },
  { id: 'foco_equilibrado', name: 'Foco Equilibrado', appliesTo: ['focus'], slots: 1, desc: 'Sem Desv. adjacente e +1 Fortitude para Concentração.' },
  { id: 'ajustada', name: 'Ajustada', appliesTo: ['armor', 'shield'], slots: 1, desc: 'Reduz Penalidade de Armadura em 1 (mín. 0).' },
  { id: 'sob_medida', name: 'Sob Medida', appliesTo: ['armor'], slots: 2, req: 'ajustada', desc: 'Reduz Penalidade de Armadura em 2 (substitui Ajustada).' },
  { id: 'reforcada', name: 'Reforçada', appliesTo: ['armor', 'shield'], slots: 1, desc: '+1 RD passiva (armadura) ou +1 RD no Bloqueio (escudo).' },
  { id: 'selada', name: 'Selada', appliesTo: ['armor'], slots: 1, desc: '+1 Fortitude, Reflexos e Vontade (Médias/Pesadas).' },
  { id: 'banhado_ouro', name: 'Banhado a Ouro', appliesTo: ['weapon', 'armor', 'shield', 'focus'], slots: 1, desc: '+2 Diplomacia com aristocratas.' },
];

export const SPECIAL_MATERIALS = [
  { id: 'aco_rubi', name: 'Aço-Rubi', prices: { weapon: 2000, focus: 2000, light: 1000, medium: 1500, heavy: 2000, shield: 1000 }, desc: 'Armas/Focos: ignoram metade da RD. Armaduras/Escudos: 25%/50% anular crítico.' },
  { id: 'adamante', name: 'Adamante', prices: { weapon: 1500, focus: 1500, light: 1500, medium: 3500, heavy: 6000, shield: 1500 }, desc: 'Armas: +1 passo de dano. Armaduras/Escudos: +1/+2/+3 RD.' },
  { id: 'madeira_heart', name: 'Madeira de Heart', prices: { weapon: 600, focus: 600, shield: 1000 }, desc: 'Armas/Focos mágicos: ignoram metade da RD de criaturas mágicas/construtos. Escudos/Cajados: +2 resistências vs magia.' },
  { id: 'mitral', name: 'Mitral', prices: { weapon: 1200, focus: 1200, light: 1000, medium: 2500, heavy: 4000, shield: 1500 }, desc: 'Armas: +1 Margem de Ameaça (máx 18–20). Armaduras: metade do peso, -2 penalidade e +1 Def (média/pesada).' },
  { id: 'safira_metalica', name: 'Safira Metálica', prices: { weapon: 2800, focus: 2800 }, desc: 'Acertos consecutivos geram 1–3 cargas de Ressonância (+1/+2/+3 PM/turno, teto 2×BP PM/cena).' },
];
