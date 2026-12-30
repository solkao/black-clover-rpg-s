import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Dices,
  Download,
  Flame,
  Heart,
  Shield,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { ATTRIBUTES_LIST, SYSTEM_INFO } from '../../data/rulesBase';
import { ALL_ABILITIES, DEFECTS_CATALOG } from '../../data/abilitiesCatalog';
import { calculateSheet, formatSigned } from '../../engine/sheetCalculator';
import { createDebouncedFn } from '../../lib/debounce';

export default function SheetQuickModal({ sheet, onClose, onPatchSheet, onExport }) {
  const [localState, setLocalState] = useState({
    pvCurrent: sheet.pvCurrent ?? 0,
    pmCurrent: sheet.pmCurrent ?? 0,
    pviCurrent: sheet.pviCurrent ?? 0,
    exhaustion: sheet.exhaustion ?? 0,
    peleDeManaActive: Boolean(sheet.peleDeManaActive),
    zonaDeManaActive: Boolean(sheet.zonaDeManaActive),
  });
  const [lastRoll, setLastRoll] = useState(null);

  // Debounce obrigatório (700ms) para edições contínuas de PV/PM/Exaustão
  const debouncedSaveRef = useRef(null);
  useEffect(() => {
    debouncedSaveRef.current = createDebouncedFn((patch) => {
      onPatchSheet(sheet.id, patch);
    }, 700);
    return () => {
      debouncedSaveRef.current?.flush();
    };
  }, [sheet.id, onPatchSheet]);

  const mergedSheet = useMemo(() => ({ ...sheet, ...localState }), [sheet, localState]);
  const calc = useMemo(() => calculateSheet(mergedSheet), [mergedSheet]);

  const updateField = (field, value) => {
    setLocalState((prev) => {
      const next = { ...prev, [field]: value };
      debouncedSaveRef.current?.({ [field]: value });
      return next;
    });
  };

  const rollD20 = (label, bonus) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    setLastRoll({
      label,
      d20,
      bonus,
      total: d20 + bonus,
      crit: d20 === 20,
      fumble: d20 === 1,
    });
  };

  const resourceKey = calc.antimagia ? 'pviCurrent' : 'pmCurrent';
  const resourceCurrent = localState[resourceKey] ?? 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bc-card w-full max-w-4xl max-h-[90vh] overflow-y-auto border-clover-gold/40">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-clover-surface/95 backdrop-blur border-b border-clover-border px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: calc.squad.color }}
              />
              <h3 className="font-display text-xl font-bold text-clover-goldLight">{sheet.name}</h3>
              <span className="bc-badge-emerald">Nv {calc.level} • BP +{calc.bp}</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {calc.style.name} • {calc.future.name} • {calc.ancestry.name} • {calc.origin.name} • {calc.squad.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onExport(mergedSheet)} className="bc-btn-ghost text-xs">
              <Download className="w-3.5 h-3.5" /> JSON
            </button>
            <button type="button" onClick={onClose} className="bc-btn-ghost p-2">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Resultado da última rolagem */}
          {lastRoll && (
            <div
              className={`rounded-xl px-4 py-3 border flex items-center justify-between ${
                lastRoll.crit
                  ? 'bg-clover-gold/15 border-clover-gold text-clover-goldLight'
                  : lastRoll.fumble
                  ? 'bg-clover-crimson/15 border-clover-crimson text-red-300'
                  : 'bg-clover-surface border-clover-emerald/40 text-slate-100'
              }`}
            >
              <div className="flex items-center gap-2 text-sm">
                <Dices className="w-4 h-4" />
                <span>
                  <strong>{lastRoll.label}:</strong> d20 ({lastRoll.d20}) {formatSigned(lastRoll.bonus)}
                </span>
                {lastRoll.crit && <span className="bc-badge-gold">CRÍTICO!</span>}
                {lastRoll.fumble && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 font-bold">
                    ERRO CRÍTICO
                  </span>
                )}
              </div>
              <div className="text-2xl font-mono font-extrabold">{lastRoll.total}</div>
            </div>
          )}

          {/* Controles Rápidos de PV, PM/PVi & Exaustão */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-clover-surface border border-clover-border rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-red-400 font-bold flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5" /> Pontos de Vida (PV)
                </span>
                <span className="font-mono text-slate-400">Máx {calc.resources.pvMax}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateField('pvCurrent', Math.max(0, localState.pvCurrent - 1))}
                  className="bc-btn-ghost px-2.5 py-1 text-xs"
                >
                  -1
                </button>
                <input
                  type="number"
                  value={localState.pvCurrent}
                  onChange={(e) => updateField('pvCurrent', Math.max(0, Number(e.target.value)))}
                  className="bc-input w-full text-center font-mono font-bold text-red-300 py-1"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateField('pvCurrent', Math.min(calc.resources.pvMax, localState.pvCurrent + 1))
                  }
                  className="bc-btn-ghost px-2.5 py-1 text-xs"
                >
                  +1
                </button>
              </div>
            </div>

            <div className="bg-clover-surface border border-clover-border rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-clover-emeraldLight font-bold flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" /> {calc.resources.resourceLabel}
                </span>
                <span className="font-mono text-slate-400">Máx {calc.resources.resourceMax}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateField(resourceKey, Math.max(0, resourceCurrent - 1))}
                  className="bc-btn-ghost px-2.5 py-1 text-xs"
                >
                  -1
                </button>
                <input
                  type="number"
                  value={resourceCurrent}
                  onChange={(e) => updateField(resourceKey, Math.max(0, Number(e.target.value)))}
                  className="bc-input w-full text-center font-mono font-bold text-clover-emeraldLight py-1"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateField(resourceKey, Math.min(calc.resources.resourceMax, resourceCurrent + 1))
                  }
                  className="bc-btn-ghost px-2.5 py-1 text-xs"
                >
                  +1
                </button>
              </div>
            </div>

            <div className="bg-clover-surface border border-clover-border rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-amber-300 font-bold">Exaustão (0–6)</span>
                <span className="text-[11px] text-slate-400">{calc.exhaustion.status}</span>
              </div>
              <select
                value={localState.exhaustion}
                onChange={(e) => updateField('exhaustion', Number(e.target.value))}
                className="bc-input w-full py-1.5 text-xs"
              >
                {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    Nível {n} {n > 0 ? `(${-2 * n} d20/CD, ${-1.5 * n}m)` : '(Normal)'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Defesa, Combate & Grimório */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Defesa Passiva</div>
              <div className="text-lg font-mono font-bold text-white">{calc.combat.defensePassive}</div>
              <div className="text-[10px] text-slate-400">RD {calc.combat.rdPassive}</div>
            </div>
            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Esquiva / Bloqueio</div>
              <div className="text-base font-mono font-bold text-clover-emeraldLight mt-0.5">
                {calc.combat.dodgeTotal} / {calc.combat.blockTotal}
              </div>
            </div>
            <button
              type="button"
              onClick={() => rollD20('Iniciativa', calc.combat.initiative)}
              className="bg-clover-surface border border-clover-border hover:border-clover-gold rounded-lg p-2.5 transition"
            >
              <div className="text-[10px] uppercase text-slate-400">Iniciativa (Rolar)</div>
              <div className="text-lg font-mono font-bold text-clover-goldLight">
                {formatSigned(calc.combat.initiative)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => rollD20(`Ataque (${calc.castingAttrKey})`, calc.combat.magicAttack)}
              className="bg-clover-surface border border-clover-border hover:border-clover-gold rounded-lg p-2.5 transition"
            >
              <div className="text-[10px] uppercase text-slate-400">Atq Mágico / CD</div>
              <div className="text-base font-mono font-bold text-indigo-300 mt-0.5">
                {formatSigned(calc.combat.magicAttack)} / CD {calc.combat.magicCd}
              </div>
            </button>
            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Banco PCM</div>
              <div className="text-lg font-mono font-bold text-clover-goldLight">
                {calc.grimoireStats.pcmRemaining}/{calc.grimoireStats.pcmBankTotal}
              </div>
              <div className="text-[10px] text-slate-400">{calc.grimoireStats.pagesLimit} págs</div>
            </div>
            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Yul / Estrelas</div>
              <div className="text-sm font-mono font-bold text-clover-goldLight mt-0.5 flex items-center justify-center gap-1">
                <Coins className="w-3.5 h-3.5" /> {sheet.yul ?? 0} {SYSTEM_INFO.currencySymbol}
              </div>
              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                <Star className="w-3 h-3 text-clover-gold" /> {calc.guild.starsBalance}
              </div>
            </div>
          </div>

          {/* Atributos */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
            {ATTRIBUTES_LIST.map(({ id }) => (
              <button
                key={id}
                type="button"
                onClick={() => rollD20(`Teste de ${id}`, calc.attributes[id].mod + calc.exhaustion.penD20)}
                className="bg-clover-surface border border-clover-border hover:border-clover-gold rounded-lg p-2 transition"
              >
                <div className="text-[10px] font-bold text-slate-400">{id}</div>
                <div className="font-mono font-bold text-white text-base">{calc.attributes[id].total}</div>
                <div className="font-mono text-xs text-clover-emeraldLight">
                  {formatSigned(calc.attributes[id].mod)}
                </div>
              </button>
            ))}
          </div>

          {/* 19 Perícias clicáveis para rolar */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-clover-goldLight flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> 19 Perícias Oficiais (clique para rolar 1d20)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
              {calc.skills.map((sk) => (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => rollD20(sk.name, sk.total)}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs border transition ${
                    sk.prof
                      ? 'bg-clover-emerald/10 border-clover-emerald/40 text-white hover:border-clover-gold'
                      : 'bg-clover-surface border-clover-border text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="truncate">
                    {sk.name} {sk.doubleBp ? '★' : ''}
                  </span>
                  <span className="font-mono font-bold text-clover-goldLight ml-1">
                    {formatSigned(sk.total)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Habilidades & Defeitos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-clover-surface border border-clover-border rounded-xl p-3.5 space-y-2">
              <div className="font-bold uppercase text-clover-emeraldLight flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Habilidades ({(sheet.abilityIds || []).length})
              </div>
              {(sheet.abilityIds || []).length === 0 ? (
                <p className="text-slate-500">Nenhuma habilidade cadastrada.</p>
              ) : (
                <div className="space-y-1.5">
                  {sheet.abilityIds.map((id) => {
                    const ab = ALL_ABILITIES.find((a) => a.id === id);
                    return (
                      <div key={id}>
                        <strong className="text-white">{ab?.name || id}:</strong>{' '}
                        <span className="text-slate-400">{ab?.desc}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-clover-surface border border-clover-border rounded-xl p-3.5 space-y-2">
              <div className="font-bold uppercase text-clover-goldLight">
                Grimório & Próxima Etapa
              </div>
              <p className="text-slate-300">
                <strong>Grimório:</strong> {calc.grimoire.name} ({sheet.magicAffinityPrimary || 'Sem afinidade'})
              </p>
              {(sheet.defectIds || []).length > 0 && (
                <div className="text-red-300">
                  <strong>Defeitos:</strong>{' '}
                  {sheet.defectIds
                    .map((id) => DEFECTS_CATALOG.find((d) => d.id === id)?.name || id)
                    .join(', ')}
                </div>
              )}
              <p className="text-[11px] text-slate-400 pt-1 border-t border-clover-border">
                Na <strong>Etapa 3</strong>, este painel vira o Editor Completo em 5 Abas com o Construtor Modular de Magias (PCM) e a Loja Integrada em Yul.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
