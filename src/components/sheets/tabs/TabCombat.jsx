import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Dices,
  Flame,
  Heart,
  Moon,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import { ATTRIBUTES_LIST } from '../../../data/rulesBase';
import { formatSigned } from '../../../engine/sheetCalculator';

export default function TabCombat({
  sheet,
  calc,
  canEditProgression,
  onChangeField,
  onChangeNested,
  onLevelUp,
  onRollD20,
  onRollDice,
}) {
  const [editingAttrs, setEditingAttrs] = useState(false);

  const resourceKey = calc.antimagia ? 'pviCurrent' : 'pmCurrent';
  const resourceCurrent = sheet[resourceKey] ?? 0;
  const resourceMax = calc.resources.resourceMax;
  const pvCurrent = sheet.pvCurrent ?? 0;
  const pvMax = calc.resources.pvMax;

  const hasReservaEmergencia = (sheet.abilityIds || []).includes('reserva_emergencia');
  const hasCorpoPreparado = (sheet.abilityIds || []).includes('corpo_preparado');
  const contraAtaqueCost = hasCorpoPreparado ? 1 : 2;

  const handleShortRest = () => {
    const recoveredMana = Math.floor(resourceMax / 2);
    const nextRes = Math.min(resourceMax, resourceCurrent + recoveredMana);
    onChangeField(resourceKey, nextRes);
    onRollDice(
      `Descanso Curto (${calc.style.hitDie} + CON)`,
      `${calc.style.hitDie}${formatSigned(calc.attributes.CON.mod)}`
    );
  };

  const handleLongRest = () => {
    onChangeField('pvCurrent', pvMax);
    onChangeField('pvTemp', 0);
    onChangeField(resourceKey, resourceMax);
    onChangeField('pmTemp', 0);
    onChangeField('exhaustion', Math.max(0, (sheet.exhaustion || 0) - 1));
    onChangeField('reactionUsed', false);
  };

  const handleBreatheMana = () => {
    const gain = (hasReservaEmergencia ? 3 : 2) * calc.bp;
    onChangeField(resourceKey, Math.min(resourceMax, resourceCurrent + gain));
  };

  const handleToggleSkill = (skillId, key) => {
    const current = sheet.skills?.[skillId] || { prof: false, doubleBp: false, other: 0 };
    const nextSkill = { ...current, [key]: !current[key] };
    if (key === 'doubleBp' && nextSkill.doubleBp) nextSkill.prof = true;
    if (key === 'prof' && !nextSkill.prof) nextSkill.doubleBp = false;
    onChangeNested('skills', skillId, nextSkill);
  };

  const handleSkillOther = (skillId, val) => {
    const current = sheet.skills?.[skillId] || { prof: false, doubleBp: false, other: 0 };
    onChangeNested('skills', skillId, { ...current, other: Number(val) || 0 });
  };

  return (
    <div className="space-y-5">
      {/* Faixa de Progressão, XP, Descansos e Level Up */}
      <div className="bc-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-clover-gold/30">
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-clover-goldLight text-sm">
                Nível {calc.level} • BP +{calc.bp}
              </span>
              <span className="text-slate-400">({calc.levelData.milestone})</span>
            </div>
            <div className="font-mono text-slate-300">
              XP: <strong className="text-white">{calc.xpCurrent.toLocaleString('pt-BR')}</strong>
              {calc.nextLevelData
                ? ` / ${calc.nextLevelData.xpRequired.toLocaleString('pt-BR')} (Nv ${calc.nextLevelData.level})`
                : ' (Nível Máximo)'}
            </div>
          </div>
          <div className="h-2 rounded-full bg-clover-surface border border-clover-border overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-clover-emerald to-clover-gold transition-all"
              style={{ width: `${calc.xpProgressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {calc.canLevelUp && (
            <button
              type="button"
              onClick={onLevelUp}
              className="bc-btn-gold text-xs shadow-gold-glow animate-pulse"
            >
              <ArrowUpCircle className="w-4 h-4" /> Subir para Nível {calc.level + 1}
            </button>
          )}
          <button
            type="button"
            onClick={handleBreatheMana}
            title={`Recupera ${hasReservaEmergencia ? 3 : 2}×BP (${(hasReservaEmergencia ? 3 : 2) * calc.bp} ${calc.resources.resourceLabel})`}
            className="bc-btn-ghost text-xs py-1.5"
          >
            <Wind className="w-3.5 h-3.5 text-clover-emeraldLight" /> Respirar{' '}
            {calc.antimagia ? 'Fôlego' : 'Mana'} (+{(hasReservaEmergencia ? 3 : 2) * calc.bp})
          </button>
          <button type="button" onClick={handleShortRest} className="bc-btn-ghost text-xs py-1.5">
            <Sun className="w-3.5 h-3.5 text-amber-300" /> Desc. Curto
          </button>
          <button type="button" onClick={handleLongRest} className="bc-btn-ghost text-xs py-1.5">
            <Moon className="w-3.5 h-3.5 text-indigo-300" /> Desc. Longo
          </button>
        </div>
      </div>

      {/* PV, PM/PVi & Exaustão */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* PV */}
        <div className="bc-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-red-400 flex items-center gap-1.5">
              <Heart className="w-4 h-4" /> Pontos de Vida (PV)
            </span>
            <span className="text-xs font-mono text-slate-400">
              Máx: <strong className="text-white">{pvMax}</strong> ({calc.style.hitDie})
            </span>
          </div>
          <div className="h-2 rounded-full bg-clover-surface overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-700 to-red-400 transition-all"
              style={{ width: `${Math.min(100, Math.max(0, (pvCurrent / Math.max(1, pvMax)) * 100))}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Atual</label>
              <input
                type="number"
                value={pvCurrent}
                onChange={(e) => onChangeField('pvCurrent', Math.max(0, Number(e.target.value)))}
                className="bc-input w-full text-center font-mono font-bold text-red-300 py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Temporário</label>
              <input
                type="number"
                min={0}
                value={sheet.pvTemp ?? 0}
                onChange={(e) => onChangeField('pvTemp', Math.max(0, Number(e.target.value)))}
                className="bc-input w-full text-center font-mono text-amber-300 py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Bônus Máx</label>
              <input
                type="number"
                value={sheet.pvBonusExtra ?? 0}
                onChange={(e) => onChangeField('pvBonusExtra', Number(e.target.value) || 0)}
                className="bc-input w-full text-center font-mono text-slate-300 py-1.5"
              />
            </div>
          </div>
          <div className="flex gap-1.5">
            {[-5, -1, +1, +5].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => onChangeField('pvCurrent', Math.max(0, Math.min(pvMax, pvCurrent + delta)))}
                className="bc-btn-ghost flex-1 text-xs py-1 font-mono"
              >
                {formatSigned(delta)}
              </button>
            ))}
          </div>
        </div>

        {/* PM / PVi */}
        <div className="bc-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-clover-emeraldLight flex items-center gap-1.5">
              <Flame className="w-4 h-4" />{' '}
              {calc.antimagia ? 'Pontos de Vigor (PVi)' : 'Pontos de Mana (PM)'}
            </span>
            <span className="text-xs font-mono text-slate-400">
              Máx: <strong className="text-white">{resourceMax}</strong>
            </span>
          </div>
          <div className="h-2 rounded-full bg-clover-surface overflow-hidden">
            <div
              className={`h-full transition-all ${
                calc.antimagia
                  ? 'bg-gradient-to-r from-red-800 to-rose-500'
                  : 'bg-gradient-to-r from-emerald-700 to-emerald-400'
              }`}
              style={{
                width: `${Math.min(100, Math.max(0, (resourceCurrent / Math.max(1, resourceMax)) * 100))}%`,
              }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Atual</label>
              <input
                type="number"
                value={resourceCurrent}
                onChange={(e) => onChangeField(resourceKey, Math.max(0, Number(e.target.value)))}
                className="bc-input w-full text-center font-mono font-bold text-clover-emeraldLight py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Temp.</label>
              <input
                type="number"
                min={0}
                value={sheet.pmTemp ?? 0}
                onChange={(e) => onChangeField('pmTemp', Math.max(0, Number(e.target.value)))}
                className="bc-input w-full text-center font-mono text-indigo-300 py-1.5"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Bônus Máx</label>
              <input
                type="number"
                value={calc.antimagia ? sheet.pviBonusExtra ?? 0 : sheet.pmBonusExtra ?? 0}
                onChange={(e) =>
                  onChangeField(
                    calc.antimagia ? 'pviBonusExtra' : 'pmBonusExtra',
                    Number(e.target.value) || 0
                  )
                }
                className="bc-input w-full text-center font-mono text-slate-300 py-1.5"
              />
            </div>
          </div>
          <div className="flex gap-1.5">
            {[-5, -2, -1, +2].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() =>
                  onChangeField(resourceKey, Math.max(0, Math.min(resourceMax, resourceCurrent + delta)))
                }
                className="bc-btn-ghost flex-1 text-xs py-1 font-mono"
              >
                {formatSigned(delta)}
              </button>
            ))}
          </div>
        </div>

        {/* Exaustão & Marcos Ativos */}
        <div className="bc-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-amber-300">Exaustão & Marcos</span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                calc.exhaustion.level === 0
                  ? 'bg-clover-emerald/15 text-clover-emeraldLight'
                  : 'bg-clover-crimson/20 text-red-300'
              }`}
            >
              {calc.exhaustion.status}
            </span>
          </div>
          <select
            value={sheet.exhaustion ?? 0}
            onChange={(e) => onChangeField('exhaustion', Number(e.target.value))}
            className="bc-input w-full text-xs py-1.5"
          >
            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                Exaustão Nível {n} {n > 0 ? `(${-2 * n} d20/CD • ${-1.5 * n}m)` : '(Sem penalidade)'}
              </option>
            ))}
          </select>

          <div className="space-y-1.5 pt-1">
            <label
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg border text-xs ${
                calc.combat.peleDeManaUnlocked
                  ? 'bg-clover-surface border-clover-emerald/40 cursor-pointer'
                  : 'bg-clover-surface/40 border-clover-border opacity-50 cursor-not-allowed'
              }`}
            >
              <span className="font-semibold text-clover-emeraldLight">
                {calc.antimagia ? 'Revestimento de Ki' : 'Pele de Mana'} (Nv 5+ • +{calc.bp} RD, +3m)
              </span>
              <input
                type="checkbox"
                disabled={!calc.combat.peleDeManaUnlocked}
                checked={Boolean(sheet.peleDeManaActive)}
                onChange={(e) => onChangeField('peleDeManaActive', e.target.checked)}
                className="accent-clover-emerald"
              />
            </label>

            <label
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg border text-xs ${
                calc.combat.zonaDeManaUnlocked
                  ? 'bg-clover-surface border-clover-gold/40 cursor-pointer'
                  : 'bg-clover-surface/40 border-clover-border opacity-50 cursor-not-allowed'
              }`}
            >
              <span className="font-semibold text-clover-goldLight">
                {calc.antimagia ? 'Domínio do Ki' : 'Zona de Mana'} (Nv 10 • +2 Atq, +1 CD)
              </span>
              <input
                type="checkbox"
                disabled={!calc.combat.zonaDeManaUnlocked}
                checked={Boolean(sheet.zonaDeManaActive)}
                onChange={(e) => onChangeField('zonaDeManaActive', e.target.checked)}
                className="accent-clover-gold"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Bloco Defesa em 3 Camadas, Reação & Conjuração */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        <div className="bc-card p-3 text-center">
          <div className="text-[10px] uppercase text-slate-400">Defesa Passiva</div>
          <div className="text-2xl font-mono font-extrabold text-white">{calc.combat.defensePassive}</div>
          <div className="text-[10px] text-slate-400">RD Passiva: {calc.combat.rdPassive}</div>
        </div>

        <div className="bc-card p-3 text-center border-clover-emerald/30">
          <div className="text-[10px] uppercase text-clover-emeraldLight">Esquiva Ágil</div>
          <div className="text-2xl font-mono font-extrabold text-clover-emeraldLight">
            {calc.combat.dodgeTotal}
          </div>
          <div className="text-[10px] text-slate-400">Reação (Def+2+BP)</div>
        </div>

        <div className="bc-card p-3 text-center border-clover-gold/30">
          <div className="text-[10px] uppercase text-clover-goldLight">Bloqueio Firme</div>
          <div className="text-2xl font-mono font-extrabold text-clover-goldLight">
            {calc.combat.blockTotal}
          </div>
          <div className="text-[10px] text-slate-400">Reduz dano (até 0)</div>
        </div>

        <button
          type="button"
          onClick={() => onRollD20('Iniciativa', calc.combat.initiative)}
          className="bc-card p-3 text-center hover:border-clover-gold transition"
        >
          <div className="text-[10px] uppercase text-slate-400">Iniciativa</div>
          <div className="text-2xl font-mono font-extrabold text-clover-goldLight">
            {formatSigned(calc.combat.initiative)}
          </div>
          <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
            <Dices className="w-3 h-3" /> Rolar 1d20
          </div>
        </button>

        <button
          type="button"
          onClick={() => onRollD20(`Ataque (${calc.castingAttrKey})`, calc.combat.magicAttack)}
          className="bc-card p-3 text-center hover:border-clover-gold transition"
        >
          <div className="text-[10px] uppercase text-slate-400">
            Atq {calc.antimagia ? 'Antimagia' : 'Mágico'}
          </div>
          <div className="text-2xl font-mono font-extrabold text-indigo-300">
            {formatSigned(calc.combat.magicAttack)}
          </div>
          <div className="text-[10px] text-slate-400">CD: {calc.combat.magicCd}</div>
        </button>

        <div className="bc-card p-3 text-center">
          <div className="text-[10px] uppercase text-slate-400">Deslocamento</div>
          <div className="text-2xl font-mono font-extrabold text-white">
            {calc.combat.speedEffectiveM}m
          </div>
          <div className="text-[10px] text-slate-400">
            Base {calc.combat.speedBase}m {calc.equipment.isOverloaded ? '• Sobrecarga' : ''}
          </div>
        </div>

        <div className="bc-card p-3 flex flex-col justify-between items-center text-center">
          <div className="text-[10px] uppercase text-slate-400">1 Reação/Rod.</div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer my-1">
            <input
              type="checkbox"
              checked={Boolean(sheet.reactionUsed)}
              onChange={(e) => onChangeField('reactionUsed', e.target.checked)}
              className="accent-clover-crimson"
            />
            <span className={sheet.reactionUsed ? 'text-red-400' : 'text-clover-emeraldLight'}>
              {sheet.reactionUsed ? 'Usada' : 'Livre'}
            </span>
          </label>
          <div className="text-[10px] text-slate-500">Contra-Atq: {contraAtaqueCost} {calc.resources.resourceLabel}</div>
        </div>
      </div>

      {/* 6 Atributos */}
      <div className="bc-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase tracking-wider">
            Os Seis Atributos (clique para rolar teste)
          </h4>
          <button
            type="button"
            onClick={() => setEditingAttrs((v) => !v)}
            className="text-xs text-slate-400 hover:text-clover-goldLight transition"
          >
            {editingAttrs ? 'Concluir Edição' : 'Editar Base / Bônus'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {ATTRIBUTES_LIST.map(({ id, name }) => {
            const attr = calc.attributes[id];
            return (
              <div
                key={id}
                className="bg-clover-surface border border-clover-border rounded-xl p-3 text-center space-y-1.5"
              >
                <button
                  type="button"
                  onClick={() => onRollD20(`Teste de ${name}`, attr.mod + calc.exhaustion.penD20)}
                  className="w-full hover:text-clover-goldLight transition"
                >
                  <div className="text-[11px] font-bold text-slate-400">{id}</div>
                  <div className="text-2xl font-mono font-extrabold text-white">{attr.total}</div>
                  <div className="text-sm font-mono font-bold text-clover-emeraldLight">
                    {formatSigned(attr.mod)}
                  </div>
                </button>
                {editingAttrs && (
                  <div className="grid grid-cols-2 gap-1 pt-2 border-t border-clover-border text-[10px]">
                    <div>
                      <span className="text-slate-500">Base</span>
                      <input
                        type="number"
                        value={attr.base}
                        onChange={(e) =>
                          onChangeNested('attributes', id, {
                            base: Number(e.target.value) || 0,
                            bonus: attr.bonus,
                          })
                        }
                        className="bc-input w-full text-center py-0.5 px-1 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-slate-500">Bônus</span>
                      <input
                        type="number"
                        value={attr.bonus}
                        onChange={(e) =>
                          onChangeNested('attributes', id, {
                            base: attr.base,
                            bonus: Number(e.target.value) || 0,
                          })
                        }
                        className="bc-input w-full text-center py-0.5 px-1 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid Inferior: 19 Perícias Oficiais + Ataques Rápidos */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 19 Perícias */}
        <div className="xl:col-span-7 bc-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
              <Shield className="w-4 h-4" /> 19 Perícias Oficiais
            </h4>
            <span className="text-[11px] text-slate-400">
              Inclui Exaustão ({calc.exhaustion.penD20}) e Pen. Armadura ({calc.combat.totalArmorPenalty})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-slate-400 border-b border-clover-border">
                <tr>
                  <th className="py-1.5 text-left">Perícia</th>
                  <th className="py-1.5 text-center">Atrib</th>
                  <th className="py-1.5 text-center">Prof</th>
                  <th className="py-1.5 text-center">2×BP</th>
                  <th className="py-1.5 text-center">Outros</th>
                  <th className="py-1.5 text-right">Total / Rolar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-clover-border/40">
                {calc.skills.map((sk) => (
                  <tr
                    key={sk.id}
                    className={sk.type === 'Resistência' ? 'bg-clover-gold/5' : ''}
                  >
                    <td className="py-1.5 pr-2 font-medium text-slate-200">
                      {sk.name}
                      {sk.type === 'Resistência' && (
                        <span className="ml-1.5 text-[9px] uppercase px-1.5 py-0.5 rounded bg-clover-gold/20 text-clover-goldLight">
                          Res
                        </span>
                      )}
                      {sk.catalogBonus !== 0 && (
                        <span className="ml-1 text-[10px] font-mono text-clover-emeraldLight">
                          ({formatSigned(sk.catalogBonus)} cat)
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 text-center font-mono text-slate-400">{sk.attr}</td>
                    <td className="py-1.5 text-center">
                      <input
                        type="checkbox"
                        checked={sk.prof}
                        onChange={() => handleToggleSkill(sk.id, 'prof')}
                        className="accent-clover-emerald cursor-pointer"
                      />
                    </td>
                    <td className="py-1.5 text-center">
                      <input
                        type="checkbox"
                        disabled={sk.type === 'Resistência'}
                        checked={sk.doubleBp}
                        onChange={() => handleToggleSkill(sk.id, 'doubleBp')}
                        className="accent-clover-gold cursor-pointer disabled:opacity-25"
                      />
                    </td>
                    <td className="py-1.5 text-center">
                      <input
                        type="number"
                        value={sk.other}
                        onChange={(e) => handleSkillOther(sk.id, e.target.value)}
                        className="bc-input w-14 text-center py-0.5 px-1 text-xs font-mono"
                      />
                    </td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => onRollD20(sk.name, sk.total)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-clover-surface border border-clover-border hover:border-clover-gold font-mono font-bold text-clover-goldLight transition"
                      >
                        {formatSigned(sk.total)}
                        <Dices className="w-3 h-3 opacity-70" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Ataques Rápidos & Ações */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bc-card p-4 space-y-3">
            <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
              <Swords className="w-4 h-4" /> Ataques Rápidos & Ações
            </h4>

            {/* Linha 1: Disparo Mágico Básico */}
            <div className="bg-clover-surface border border-clover-emerald/30 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-clover-emeraldLight" /> Disparo Mágico Básico
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Alcance 9m • 0 PM • {sheet.magicAffinityPrimary || 'Elemento do Grimório'}
                  </div>
                </div>
                {calc.grimoireStats.basicShot.available ? (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRollD20('Disparo Mágico (Ataque)', calc.combat.magicAttack)}
                      className="bc-btn-ghost text-xs py-1 px-2 font-mono"
                    >
                      {calc.grimoireStats.basicShot.attackFormula}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onRollDice('Disparo Mágico (Dano)', calc.grimoireStats.basicShot.damageFormula)
                      }
                      className="bc-btn-emerald text-xs py-1 px-2 font-mono"
                    >
                      {calc.grimoireStats.basicShot.damageFormula}
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-red-300 font-semibold">Indisponível (Antimagia)</span>
                )}
              </div>
            </div>

            {/* Armas da Aba 3 */}
            {calc.equipment.weapons.length === 0 ? (
              <div className="text-xs text-slate-500 bg-clover-surface border border-clover-border rounded-xl p-3">
                Nenhuma arma equipada na Aba 3. Compre armas na Loja em Yul para vê-las aqui com rolagem rápida.
              </div>
            ) : (
              calc.equipment.weapons.slice(0, 4).map((w, idx) => (
                <div
                  key={w.id || idx}
                  className="bg-clover-surface border border-clover-border rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-sm text-white">{w.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {w.attr} • {w.props || w.damageType || 'Arma'}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRollD20(`${w.name} (Ataque)`, w.attackBonus)}
                      className="bc-btn-ghost text-xs py-1 px-2 font-mono"
                    >
                      {w.attackFormula}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRollDice(`${w.name} (Dano)`, w.damageFormula)}
                      className="bc-btn-gold text-xs py-1 px-2 font-mono"
                    >
                      {w.damageFormula}
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* Ataque Customizado Editável */}
            <div className="bg-clover-surface border border-clover-border rounded-xl p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase text-slate-400">
                Ataque / Técnica Rápida Customizada
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={sheet.customAttack?.name || ''}
                  onChange={(e) =>
                    onChangeField('customAttack', { ...(sheet.customAttack || {}), name: e.target.value })
                  }
                  placeholder="Nome (ex.: Golpe Desarmado)"
                  className="bc-input text-xs py-1.5 col-span-2"
                />
                <input
                  type="text"
                  value={sheet.customAttack?.damageFormula || ''}
                  onChange={(e) =>
                    onChangeField('customAttack', {
                      ...(sheet.customAttack || {}),
                      damageFormula: e.target.value,
                    })
                  }
                  placeholder="Dano (ex.: 1d8+3)"
                  className="bc-input text-xs py-1.5 font-mono"
                />
                <button
                  type="button"
                  disabled={!sheet.customAttack?.damageFormula}
                  onClick={() =>
                    onRollDice(
                      sheet.customAttack?.name || 'Ação Customizada',
                      sheet.customAttack?.damageFormula
                    )
                  }
                  className="bc-btn-ghost text-xs py-1.5"
                >
                  <Zap className="w-3.5 h-3.5 text-clover-goldLight" /> Rolar Dano
                </button>
              </div>
            </div>
          </div>

          {/* Modificadores Extras de Combate */}
          <div className="bc-card p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase text-slate-400">
              Ajustes Manuais de Combate (Habilidades / Buffs)
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Bônus Defesa (Hab.)</label>
                <input
                  type="number"
                  value={sheet.defenseHabBonus ?? 0}
                  onChange={(e) => onChangeField('defenseHabBonus', Number(e.target.value) || 0)}
                  className="bc-input w-full font-mono py-1.5"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Bônus Iniciativa</label>
                <input
                  type="number"
                  value={sheet.initiativeBonus ?? 0}
                  onChange={(e) => onChangeField('initiativeBonus', Number(e.target.value) || 0)}
                  className="bc-input w-full font-mono py-1.5"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
