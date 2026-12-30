import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Minus,
  Plus,
  Save,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  PCM_BASE_EFFECTS,
  PCM_EXTRAS,
  PCM_GRADES,
  PCM_LIMITATIONS,
  PCM_PARAMETERS,
} from '../../data/pcmCatalog';
import { calculateSpellMetrics, formatSigned } from '../../engine/sheetCalculator';

function createInitialSpell(existing) {
  if (existing) {
    return {
      id: existing.id || `sp-${Date.now()}`,
      name: existing.name || '',
      mode: existing.mode || 'modular',
      affinityTag: existing.affinityTag || '',
      description: existing.description || '',
      effects: Array.isArray(existing.effects) ? existing.effects : [{ id: 'dano', qty: 1 }],
      executionId: existing.executionId || 'padrao',
      rangeId: existing.rangeId || 'curto',
      targetAreaId: existing.targetAreaId || 'alvo_1',
      durationId: existing.durationId || 'instantanea',
      extras: Array.isArray(existing.extras) ? existing.extras : [],
      limitations: Array.isArray(existing.limitations) ? existing.limitations : [],
      manualBasePcm: existing.manualBasePcm ?? 4,
      manualParamsPcm: existing.manualParamsPcm ?? 0,
      manualLimitsPcm: existing.manualLimitsPcm ?? 0,
      customDamageDice: existing.customDamageDice || '',
      resistSkill: existing.resistSkill || 'Reflexos',
    };
  }
  return {
    id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    mode: 'modular',
    affinityTag: '',
    description: '',
    effects: [{ id: 'dano', qty: 2 }],
    executionId: 'padrao',
    rangeId: 'curto',
    targetAreaId: 'alvo_1',
    durationId: 'instantanea',
    extras: [],
    limitations: [],
    manualBasePcm: 4,
    manualParamsPcm: 0,
    manualLimitsPcm: 0,
    customDamageDice: '',
    resistSkill: 'Reflexos',
  };
}

export default function SpellBuilderModal({
  spell,
  calc,
  isSignature,
  pcmAvailableExcludingSelf,
  onSave,
  onClose,
}) {
  const [draft, setDraft] = useState(() => createInitialSpell(spell));

  const metrics = useMemo(
    () =>
      calculateSpellMetrics(draft, {
        level: calc.level,
        isSignature,
        grimoireTypeId: calc.grimoire.id,
      }),
    [draft, calc.level, isSignature, calc.grimoire.id]
  );

  const bankAfterSave = pcmAvailableExcludingSelf - metrics.pcmTotal;
  const exceedsBank = bankAfterSave < 0;

  // Sugestão automática de fórmula de dano/cura/barreira para facilitar rolagem em combate
  const autoRollPreview = useMemo(() => {
    if (draft.mode === 'manual') return draft.customDamageDice || '';
    const stepExtra = (draft.extras || []).find((e) => e.id === 'subir_passo');
    const stepCount = stepExtra?.stacks || 0;
    const castingMod = calc.attributes[calc.castingAttrKey]?.mod ?? 0;

    const parts = [];
    (draft.effects || []).forEach((ef) => {
      if (ef.id === 'dano' || ef.id === 'cura') {
        const dieFaces = stepCount === 2 ? 10 : stepCount === 1 ? 8 : 6;
        parts.push(`${ef.qty}d${dieFaces}${castingMod !== 0 ? formatSigned(castingMod) : ''}`);
      } else if (ef.id === 'barreira') {
        const dieFaces = stepCount === 2 ? 12 : stepCount === 1 ? 10 : 8;
        parts.push(`${ef.qty}d${dieFaces}${castingMod !== 0 ? formatSigned(castingMod) : ''} PV Temp`);
      } else if (ef.id === 'criacao_arma') {
        const dieFaces = stepCount === 2 ? 12 : stepCount === 1 ? 10 : 8;
        parts.push(`1d${dieFaces}${castingMod !== 0 ? formatSigned(castingMod) : ''}`);
      }
    });
    return parts.join(' • ');
  }, [draft, calc.attributes, calc.castingAttrKey]);

  const toggleEffect = (efDef) => {
    setDraft((prev) => {
      const exists = prev.effects.find((e) => e.id === efDef.id);
      if (exists) {
        return { ...prev, effects: prev.effects.filter((e) => e.id !== efDef.id) };
      }
      return { ...prev, effects: [...prev.effects, { id: efDef.id, qty: 1 }] };
    });
  };

  const changeEffectQty = (id, delta) => {
    setDraft((prev) => ({
      ...prev,
      effects: prev.effects.map((e) =>
        e.id === id ? { ...e, qty: Math.max(1, Math.min(6, (e.qty || 1) + delta)) } : e
      ),
    }));
  };

  const toggleExtra = (exDef) => {
    setDraft((prev) => {
      const exists = prev.extras.find((e) => e.id === exDef.id);
      if (!exists) {
        return { ...prev, extras: [...prev.extras, { id: exDef.id, stacks: 1 }] };
      }
      if (exists.stacks < exDef.maxStacks) {
        return {
          ...prev,
          extras: prev.extras.map((e) => (e.id === exDef.id ? { ...e, stacks: e.stacks + 1 } : e)),
        };
      }
      return { ...prev, extras: prev.extras.filter((e) => e.id !== exDef.id) };
    });
  };

  const toggleLimitation = (limDef) => {
    setDraft((prev) => {
      const exists = prev.limitations.find((l) => l.id === limDef.id);
      if (!exists) {
        return { ...prev, limitations: [...prev.limitations, { id: limDef.id, stacks: 1 }] };
      }
      if (exists.stacks < limDef.maxStacks) {
        return {
          ...prev,
          limitations: prev.limitations.map((l) =>
            l.id === limDef.id ? { ...l, stacks: l.stacks + 1 } : l
          ),
        };
      }
      return { ...prev, limitations: prev.limitations.filter((l) => l.id !== limDef.id) };
    });
  };

  const handleConfirm = () => {
    if (!draft.name.trim()) return;
    const finalRollFormula = draft.customDamageDice.trim() || autoRollPreview.split(' • ')[0]?.replace(' PV Temp', '') || '';
    onSave({
      ...draft,
      name: draft.name.trim(),
      rollFormula: finalRollFormula,
    });
  };

  const gradeDef = PCM_GRADES.find((g) => g.grade === metrics.grade);
  const selectedArea = PCM_PARAMETERS.targetArea.find((a) => a.id === draft.targetAreaId);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bc-card w-full max-w-5xl max-h-[92vh] flex flex-col border-clover-gold/50 overflow-hidden">
        {/* Topo */}
        <div className="bg-clover-surface border-b border-clover-border px-5 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-clover-goldLight" />
              <h3 className="font-display text-lg sm:text-xl font-bold text-clover-goldLight">
                Construtor Modular de Magias (PCM)
              </h3>
              {isSignature && (
                <span className="bc-badge-gold">
                  <Star className="w-3 h-3 fill-current" /> Magia Assinatura (-1 PM / +1 PCM teto)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Combine Efeitos Base, Parâmetros, Extras e Limitações com auditoria matemática automática do Livro v2.1.
            </p>
          </div>
          <button type="button" onClick={onClose} className="bc-btn-ghost p-2">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de Auditoria PCM em Tempo Real */}
        <div className="bg-clover-obsidian/80 border-b border-clover-border px-5 py-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center shrink-0">
          <div className="bg-clover-surface border border-clover-border rounded-lg p-2">
            <div className="text-[10px] uppercase text-slate-400">Custo PCM da Magia</div>
            <div className="font-mono font-bold text-base text-clover-goldLight">
              {metrics.pcmTotal} PCM
            </div>
            <div className="text-[10px] text-slate-500 font-mono">
              {metrics.basePcm}B {formatSigned(metrics.paramsPcm)}P +{metrics.extrasPcm}E -{metrics.limitsPcm}L
            </div>
          </div>
          <div className="bg-clover-surface border border-clover-border rounded-lg p-2">
            <div className="text-[10px] uppercase text-slate-400">Grau / Nível</div>
            <div className="font-mono font-bold text-base text-white">{metrics.gradeLabel}</div>
            <div className="text-[10px] text-slate-400">
              {gradeDef ? `Nv ${gradeDef.minLevel}+ • ${gradeDef.pcmMin}–${gradeDef.pcmMax} PCM` : 'Fora da faixa'}
            </div>
          </div>
          <div className="bg-clover-surface border border-clover-border rounded-lg p-2">
            <div className="text-[10px] uppercase text-slate-400">
              Custo em {calc.resources.resourceLabel}
            </div>
            <div className="font-mono font-bold text-base text-clover-emeraldLight">
              {metrics.finalPmCost} {calc.resources.resourceLabel}
            </div>
            <div className="text-[10px] text-slate-400">
              {metrics.extraPmCost > 0 ? `Base ${metrics.basePmCost} + ${metrics.extraPmCost} Pesado` : 'Custo padrão'}
            </div>
          </div>
          <div className="bg-clover-surface border border-clover-border rounded-lg p-2">
            <div className="text-[10px] uppercase text-slate-400">Tetos (Dados / Limit.)</div>
            <div className="font-mono font-bold text-sm text-slate-200 mt-0.5">
              {metrics.diceCount}/{gradeDef?.diceCap ?? '—'}d • {metrics.limitsPcm}/{gradeDef?.limitCap ?? '—'}L
            </div>
          </div>
          <div
            className={`rounded-lg p-2 border ${
              exceedsBank
                ? 'bg-clover-crimson/15 border-clover-crimson text-red-300'
                : 'bg-clover-surface border-clover-border'
            }`}
          >
            <div className="text-[10px] uppercase text-slate-400">Saldo Banco PCM</div>
            <div
              className={`font-mono font-bold text-base ${
                exceedsBank ? 'text-red-300' : 'text-clover-emeraldLight'
              }`}
            >
              {bankAfterSave} PCM
            </div>
            <div className="text-[10px] text-slate-400">
              {exceedsBank ? 'Estoura o Banco!' : 'Dentro do orçamento'}
            </div>
          </div>
        </div>

        {/* Corpo com scroll */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Nome, Modo & Afinidade */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Nome da Magia / Técnica *
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ex.: Lança de Vento Perfurante, Muralha de Mercúrio..."
                className="bc-input w-full"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Etiqueta / Elemento
              </label>
              <input
                type="text"
                value={draft.affinityTag}
                onChange={(e) => setDraft((p) => ({ ...p, affinityTag: e.target.value }))}
                placeholder={calc.antimagia ? 'Antimagia' : 'Ex.: Fogo, Espiritual...'}
                className="bc-input w-full"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Modo de Montagem</label>
              <div className="grid grid-cols-2 gap-1 bg-clover-surface p-1 rounded-lg border border-clover-border">
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, mode: 'modular' }))}
                  className={`py-1.5 rounded text-xs font-semibold ${
                    draft.mode === 'modular'
                      ? 'bg-clover-gold text-clover-obsidian'
                      : 'text-slate-400'
                  }`}
                >
                  Modular
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, mode: 'manual' }))}
                  className={`py-1.5 rounded text-xs font-semibold ${
                    draft.mode === 'manual'
                      ? 'bg-clover-gold text-clover-obsidian'
                      : 'text-slate-400'
                  }`}
                >
                  Manual
                </button>
              </div>
            </div>
          </div>

          {draft.mode === 'manual' ? (
            <div className="bg-clover-surface border border-clover-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">PCM Base</label>
                <input
                  type="number"
                  min={0}
                  value={draft.manualBasePcm}
                  onChange={(e) => setDraft((p) => ({ ...p, manualBasePcm: Number(e.target.value) }))}
                  className="bc-input w-full font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Parâmetros & Extras (+)</label>
                <input
                  type="number"
                  value={draft.manualParamsPcm}
                  onChange={(e) => setDraft((p) => ({ ...p, manualParamsPcm: Number(e.target.value) }))}
                  className="bc-input w-full font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Limitações (−)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.manualLimitsPcm}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, manualLimitsPcm: Math.abs(Number(e.target.value)) }))
                  }
                  className="bc-input w-full font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Fórmula de Dano/Cura</label>
                <input
                  type="text"
                  value={draft.customDamageDice}
                  onChange={(e) => setDraft((p) => ({ ...p, customDamageDice: e.target.value }))}
                  placeholder="Ex.: 2d6+3"
                  className="bc-input w-full font-mono"
                />
              </div>
            </div>
          ) : (
            <>
              {/* PASSO 1: EFEITOS BASE */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-clover-goldLight">
                  1. Efeitos Base (selecione 1 ou combine efeitos)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {PCM_BASE_EFFECTS.map((efDef) => {
                    const active = draft.effects.find((e) => e.id === efDef.id);
                    return (
                      <div
                        key={efDef.id}
                        className={`rounded-xl p-3 border text-xs transition ${
                          active
                            ? 'bg-clover-emerald/15 border-clover-emerald text-white'
                            : 'bg-clover-surface border-clover-border text-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleEffect(efDef)}
                            className="text-left flex-1"
                          >
                            <div className="font-bold text-white">{efDef.name}</div>
                            <div className="text-[11px] text-clover-goldLight font-mono">
                              {efDef.pcmPerUnit} PCM • {efDef.unitLabel}
                            </div>
                          </button>
                          {active && efDef.scalable && (
                            <div className="flex items-center gap-1 bg-clover-card border border-clover-border rounded-md p-0.5">
                              <button
                                type="button"
                                onClick={() => changeEffectQty(efDef.id, -1)}
                                className="p-1 hover:text-clover-goldLight"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono font-bold px-1">{active.qty}</span>
                              <button
                                type="button"
                                onClick={() => changeEffectQty(efDef.id, 1)}
                                className="p-1 hover:text-clover-goldLight"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{efDef.desc}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* PASSO 2: PARÂMETROS */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-clover-goldLight">
                  2. Parâmetros da Magia
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Execução</label>
                    <select
                      value={draft.executionId}
                      onChange={(e) => setDraft((p) => ({ ...p, executionId: e.target.value }))}
                      className="bc-input w-full text-xs"
                    >
                      {PCM_PARAMETERS.execution.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} ({p.pcm === 0 ? '0' : formatSigned(p.pcm)} PCM)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Alcance</label>
                    <select
                      value={draft.rangeId}
                      onChange={(e) => setDraft((p) => ({ ...p, rangeId: e.target.value }))}
                      className="bc-input w-full text-xs"
                    >
                      {PCM_PARAMETERS.range.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} ({p.pcm === 0 ? '0' : formatSigned(p.pcm)} PCM)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Alvo / Área</label>
                    <select
                      value={draft.targetAreaId}
                      onChange={(e) => setDraft((p) => ({ ...p, targetAreaId: e.target.value }))}
                      className="bc-input w-full text-xs"
                    >
                      {PCM_PARAMETERS.targetArea.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} ({p.pcm === 0 ? '0' : formatSigned(p.pcm)} PCM)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Duração</label>
                    <select
                      value={draft.durationId}
                      onChange={(e) => setDraft((p) => ({ ...p, durationId: e.target.value }))}
                      className="bc-input w-full text-xs"
                    >
                      {PCM_PARAMETERS.duration.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} ({p.pcm === 0 ? '0' : formatSigned(p.pcm)} PCM)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedArea?.isArea && (
                  <div className="bg-clover-surface border border-clover-gold/30 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300">
                      Magias em área usam teste de resistência contra sua <strong>CD {calc.combat.magicCd}</strong>:
                    </span>
                    <select
                      value={draft.resistSkill}
                      onChange={(e) => setDraft((p) => ({ ...p, resistSkill: e.target.value }))}
                      className="bc-input py-1 text-xs w-40"
                    >
                      <option value="Reflexos">Reflexos (DES)</option>
                      <option value="Fortitude">Fortitude (CON)</option>
                      <option value="Vontade">Vontade (SAB)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* PASSO 3: EXTRAS E LIMITAÇÕES */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-clover-emeraldLight">
                    3. Extras (+PCM)
                  </div>
                  <div className="space-y-1.5">
                    {PCM_EXTRAS.map((ex) => {
                      const active = draft.extras.find((e) => e.id === ex.id);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => toggleExtra(ex)}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs transition ${
                            active
                              ? 'bg-clover-emerald/15 border-clover-emerald text-white'
                              : 'bg-clover-surface border-clover-border text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">
                              {ex.name} {active ? `(×${active.stacks})` : ''}
                            </span>
                            <span className="font-mono text-clover-emeraldLight">+{ex.pcm} PCM</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{ex.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-red-300">
                    4. Limitações (−PCM • respeita teto do Grau)
                  </div>
                  <div className="space-y-1.5">
                    {PCM_LIMITATIONS.map((lim) => {
                      const active = draft.limitations.find((l) => l.id === lim.id);
                      return (
                        <button
                          key={lim.id}
                          type="button"
                          onClick={() => toggleLimitation(lim)}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs transition ${
                            active
                              ? 'bg-clover-crimson/15 border-clover-crimson text-white'
                              : 'bg-clover-surface border-clover-border text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">
                              {lim.name} {active ? `(×${active.stacks})` : ''}
                            </span>
                            <span className="font-mono text-red-300">-{lim.pcmReturn} PCM</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{lim.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Descrição e Fórmula */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Descrição Narrativa e Efeito em Jogo
              </label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Descreva visualmente como a magia se manifesta e quaisquer detalhes acordados com o Mestre..."
                className="bc-input w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Fórmula de Rolagem (opcional)
              </label>
              <input
                type="text"
                value={draft.customDamageDice}
                onChange={(e) => setDraft((p) => ({ ...p, customDamageDice: e.target.value }))}
                placeholder={autoRollPreview || 'Ex.: 2d6+3'}
                className="bc-input w-full font-mono"
              />
              {autoRollPreview && (
                <p className="text-[11px] text-clover-emeraldLight mt-1 font-mono">
                  Automático: {autoRollPreview}
                </p>
              )}
            </div>
          </div>

          {/* Alertas de validação */}
          {(metrics.warnings.length > 0 || exceedsBank) && (
            <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-3.5 text-xs text-amber-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-amber-300">
                <AlertTriangle className="w-4 h-4" /> Auditoria PCM encontrou alertas:
              </div>
              {metrics.warnings.map((w, i) => (
                <div key={i}>• {w}</div>
              ))}
              {exceedsBank && (
                <div>• Esta magia ultrapassa o seu Banco Global de PCM em {Math.abs(bankAfterSave)} pontos.</div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="bg-clover-surface border-t border-clover-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            {metrics.isValid && !exceedsBank ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-clover-emeraldLight" />
                <span className="text-clover-emeraldLight">Magia válida pelas regras v2.1</span>
              </>
            ) : (
              <span>Corrija os alertas acima ou salve como rascunho para revisar com o Mestre.</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="bc-btn-ghost text-xs">
              Cancelar
            </button>
            <button
              type="button"
              disabled={!draft.name.trim()}
              onClick={handleConfirm}
              className="bc-btn-gold text-xs px-5"
            >
              <Save className="w-4 h-4" /> Salvar Página no Grimório
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
