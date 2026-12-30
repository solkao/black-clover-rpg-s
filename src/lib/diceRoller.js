/**
 * Motor leve de rolagem de dados — BLACK CLOVER RPG S (v2.1)
 * Suporta 1d20 (Normal / Vantagem / Desvantagem), fórmulas XdY+Z e Crítico (20/x2).
 */
export function rollD20Test(label, bonus = 0, mode = 'normal', critRange = 20) {
  const r1 = Math.floor(Math.random() * 20) + 1;
  const r2 = mode === 'normal' ? null : Math.floor(Math.random() * 20) + 1;
  let chosen = r1;
  if (mode === 'advantage') chosen = Math.max(r1, r2);
  if (mode === 'disadvantage') chosen = Math.min(r1, r2);

  const total = chosen + bonus;
  const isCrit = chosen >= critRange;
  const isFumble = chosen === 1;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'd20',
    label,
    mode,
    rolls: r2 !== null ? [r1, r2] : [r1],
    chosen,
    bonus,
    total,
    isCrit,
    isFumble,
    timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}

export function rollDiceExpression(label, expression = '1d6', { isCrit = false, multiplier = 2 } = {}) {
  const clean = String(expression || '1d6').replace(/\s+/g, '');
  const match = clean.match(/^(\d+)d(\d+)([+-]\d+)?$/i);
  if (!match) {
    const flat = Number(clean) || 0;
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: 'dice',
      label,
      expression: clean,
      rolls: [],
      bonus: flat,
      total: flat,
      isCrit: false,
      isFumble: false,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
  }

  const baseCount = Math.max(1, Math.min(30, parseInt(match[1], 10)));
  const faces = Math.max(2, Math.min(100, parseInt(match[2], 10)));
  const bonus = match[3] ? parseInt(match[3], 10) : 0;
  const count = isCrit ? baseCount * multiplier : baseCount;

  const rolls = [];
  for (let i = 0; i < count; i += 1) {
    rolls.push(Math.floor(Math.random() * faces) + 1);
  }
  const diceSum = rolls.reduce((a, b) => a + b, 0);
  const total = diceSum + bonus;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'dice',
    label: isCrit ? `${label} (CRÍTICO ×${multiplier})` : label,
    expression: isCrit ? `${count}d${faces}${bonus >= 0 ? (bonus > 0 ? `+${bonus}` : '') : bonus}` : clean,
    rolls,
    bonus,
    total,
    isCrit,
    isFumble: false,
    timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}
