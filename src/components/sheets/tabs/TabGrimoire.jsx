import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Dices,
  Edit3,
  Flame,
  Plus,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { PCM_GRADES, PCM_PARAMETERS } from '../../../data/pcmCatalog';
import { formatSigned } from '../../../engine/sheetCalculator';
import SpellBuilderModal from '../SpellBuilderModal';

export default function TabGrimoire({
  sheet,
  calc,
  onChangeField,
  onRollD20,
  onRollDice,
}) {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingSpell, setEditingSpell] = useState(null);
  const [castNotice, setCastNotice] = useState('');

  const spells = calc.grimoireStats.spells || [];
  const isTrevo3 = calc.grimoire.id === 'trevo_3';
  const resourceKey = calc.antimagia ? 'pviCurrent' : 'pmCurrent';
  const currentRes = sheet[resourceKey] ?? 0;

  const openNewSpell = () => {
    setEditingSpell(null);
    setBuilderOpen(true);
  };

  const openEditSpell = (sp) => {
    setEditingSpell(sp);
    setBuilderOpen(true);
  };

  const handleSaveSpell = (savedSpell) => {
    const rawList = Array.isArray(sheet.spells) ? [...sheet.spells] : [];
    const idx = rawList.findIndex((s) => s.id === savedSpell.id);
    if (idx >= 0) {
      rawList[idx] = savedSpell;
    } else {
      rawList.push(savedSpell);
    }
    onChangeField('spells', rawList);
    setBuilderOpen(false);
    setEditingSpell(null);
  };

  const handleDeleteSpell = (spellId) => {
    if (!window.confirm('Apagar esta página do Grimório e devolver os PCM ao Banco?')) return;
    const next = (sheet.spells || []).filter((s) => s.id !== spellId);
    onChangeField('spells', next);
    if (sheet.signatureSpellId === spellId) {
      onChangeField('signatureSpellId', null);
    }
  };

  const handleCastSpell = (sp) => {
    const cost = sp.calc.finalPmCost || 0;
    if (cost > 0 && currentRes < cost) {
      setCastNotice(
        `${calc.resources.resourceLabel} insuficiente para conjurar "${sp.name}" (precisa de ${cost}).`
      );
      setTimeout(() => setCastNotice(''), 3000);
      return;
    }
    if (cost > 0) {
      onChangeField(resourceKey, Math.max(0, currentRes - cost));
    }
    if (sp.rollFormula) {
      onRollDice(`${sp.name} (${cost} ${calc.resources.resourceLabel})`, sp.rollFormula);
    } else {
      onRollD20(`${sp.name} (Ataque ${calc.castingAttrKey})`, calc.combat.magicAttack);
    }
    setCastNotice(`Conjurado: ${sp.name} (-${cost} ${calc.resources.resourceLabel})`);
    setTimeout(() => setCastNotice(''), 3000);
  };

  // PCM livre excluindo a magia em edição (para auditoria fiel no Construtor)
  const editingPcm = editingSpell?.calc?.pcmTotal || 0;
  const pcmAvailableForBuilder = calc.grimoireStats.pcmRemaining + editingPcm;

  return (
    <div className="space-y-5">
      {/* Cabeçalho do Grimório & Banco de PCM */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bc-card p-4 space-y-3 border-clover-gold/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-clover-goldLight flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" /> Grimório & Afinidades
            </span>
            <span className="bc-badge-emerald">{calc.grimoire.name}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Afinidade Principal</label>
              <input
                type="text"
                value={sheet.magicAffinityPrimary || ''}
                onChange={(e) => onChangeField('magicAffinityPrimary', e.target.value)}
                disabled={calc.antimagia}
                placeholder="Ex.: Fogo, Vento, Mercúrio..."
                className="bc-input w-full py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Afinidade Secundária</label>
              <input
                type="text"
                value={sheet.magicAffinitySecondary || ''}
                onChange={(e) => onChangeField('magicAffinitySecondary', e.target.value)}
                disabled={calc.grimoire.id !== 'grimorio_duplo'}
                placeholder="Exclusivo Grimório Duplo"
                className="bc-input w-full py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center bg-clover-surface border border-clover-border rounded-lg p-2.5 text-xs">
            <div>
              <div className="text-[10px] text-slate-400">Ataque ({calc.castingAttrKey})</div>
              <div className="font-mono font-bold text-indigo-300 text-sm">
                {formatSigned(calc.combat.magicAttack)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">CD Magia</div>
              <div className="font-mono font-bold text-clover-goldLight text-sm">
                {calc.combat.magicCd}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">{calc.resources.resourceLabel} Atual</div>
              <div className="font-mono font-bold text-clover-emeraldLight text-sm">
                {currentRes}/{calc.resources.resourceMax}
              </div>
            </div>
          </div>
        </div>

        {/* Banco Global de PCM */}
        <div className="lg:col-span-4 bc-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-clover-emeraldLight">
              Banco de PCM & Páginas
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                calc.grimoireStats.pcmRemaining < 0 || calc.grimoireStats.pagesRemaining < 0
                  ? 'bg-red-500/20 text-red-300'
                  : 'bg-clover-emerald/20 text-clover-emeraldLight'
              }`}
            >
              {calc.grimoireStats.pcmRemaining < 0 || calc.grimoireStats.pagesRemaining < 0
                ? 'ESTOURO'
                : 'OK'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">PCM Disponíveis</div>
              <div className="text-xl font-mono font-extrabold text-clover-goldLight">
                {calc.grimoireStats.pcmRemaining}{' '}
                <span className="text-xs text-slate-400">/ {calc.grimoireStats.pcmBankTotal}</span>
              </div>
              <div className="text-[10px] text-slate-500">Gastos: {calc.grimoireStats.pcmSpent}</div>
            </div>

            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Páginas Ocupadas</div>
              <div className="text-xl font-mono font-extrabold text-white">
                {calc.grimoireStats.pagesUsed}{' '}
                <span className="text-xs text-slate-400">/ {calc.grimoireStats.pagesLimit}</span>
              </div>
              <div className="text-[10px] text-slate-500">
                Livres: {calc.grimoireStats.pagesRemaining}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Bônus Extra PCM</label>
              <input
                type="number"
                value={sheet.pcmBonusExtra ?? 0}
                onChange={(e) => onChangeField('pcmBonusExtra', Number(e.target.value) || 0)}
                className="bc-input w-full py-1 text-center font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-0.5">Bônus Extra Páginas</label>
              <input
                type="number"
                value={sheet.pagesBonusExtra ?? 0}
                onChange={(e) => onChangeField('pagesBonusExtra', Number(e.target.value) || 0)}
                className="bc-input w-full py-1 text-center font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Tabela Rápida de Graus */}
        <div className="lg:col-span-3 bc-card p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase text-slate-300">Referência de Graus</div>
          <div className="space-y-1.5 text-xs">
            {PCM_GRADES.map((g) => {
              const unlocked = calc.level >= g.minLevel;
              return (
                <div
                  key={g.grade}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border ${
                    unlocked
                      ? 'bg-clover-surface border-clover-border text-slate-200'
                      : 'bg-clover-surface/40 border-clover-border/50 text-slate-500'
                  }`}
                >
                  <span className="font-bold text-clover-goldLight">{g.label}</span>
                  <span className="font-mono">{g.pcmMin}–{g.pcmMax} PCM</span>
                  <span className="font-mono text-clover-emeraldLight">{g.basePm} PM</span>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            disabled={spells.length >= 18}
            onClick={openNewSpell}
            className="bc-btn-gold w-full text-xs mt-1"
          >
            <Plus className="w-4 h-4" /> Criar Nova Magia (PCM)
          </button>
        </div>
      </div>

      {castNotice && (
        <div className="bg-clover-emerald/15 border border-clover-emerald/40 rounded-xl px-4 py-2.5 text-xs text-clover-emeraldLight font-semibold flex items-center gap-2">
          <Flame className="w-4 h-4" /> {castNotice}
        </div>
      )}

      {/* Lista de Páginas do Grimório */}
      {spells.length === 0 ? (
        <div className="bc-card p-10 text-center space-y-3">
          <Sparkles className="w-10 h-10 text-clover-gold mx-auto" />
          <div className="font-display text-lg font-bold text-white">
            Suas páginas do Grimório ainda estão em branco
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Você tem <strong className="text-clover-goldLight">{calc.grimoireStats.pcmBankTotal} PCM</strong> disponíveis e pode preencher até{' '}
            <strong className="text-white">{calc.grimoireStats.pagesLimit} páginas</strong>. Use o Construtor Modular para forjar suas magias exclusivas.
          </p>
          <button type="button" onClick={openNewSpell} className="bc-btn-gold mx-auto">
            <Plus className="w-4 h-4" /> Abrir Construtor Modular de Magias
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {spells.map((sp, index) => {
            const isSig = Boolean(sheet.signatureSpellId && sheet.signatureSpellId === sp.id);
            const execLabel =
              PCM_PARAMETERS.execution.find((x) => x.id === sp.executionId)?.label || 'Ação Padrão';
            const rangeLabel =
              PCM_PARAMETERS.range.find((x) => x.id === sp.rangeId)?.label || 'Curto (9m)';
            const areaLabel =
              PCM_PARAMETERS.targetArea.find((x) => x.id === sp.targetAreaId)?.label || '1 Alvo';
            const durLabel =
              PCM_PARAMETERS.duration.find((x) => x.id === sp.durationId)?.label || 'Instantânea';

            return (
              <div
                key={sp.id || index}
                className={`bc-card p-4 flex flex-col justify-between gap-3 ${
                  !sp.calc.isValid
                    ? 'border-amber-500/60'
                    : isSig
                    ? 'border-clover-gold shadow-gold-glow'
                    : 'border-clover-border'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono text-slate-500">
                          PÁG. {String(index + 1).padStart(2, '0')}
                        </span>
                        <h4 className="font-display font-bold text-base text-white">{sp.name}</h4>
                        {isSig && (
                          <span className="bc-badge-gold text-[10px]">
                            <Star className="w-2.5 h-2.5 fill-current" /> Assinatura
                          </span>
                        )}
                      </div>
                      {sp.affinityTag && (
                        <div className="text-[11px] text-clover-emeraldLight">{sp.affinityTag}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded bg-clover-surface border border-clover-border text-[11px] font-mono text-clover-goldLight">
                        {sp.calc.gradeLabel} • {sp.calc.pcmTotal} PCM
                      </span>
                      <span className="px-2 py-0.5 rounded bg-clover-emerald/15 border border-clover-emerald/40 text-[11px] font-mono text-clover-emeraldLight font-bold">
                        {sp.calc.finalPmCost} {calc.resources.resourceLabel}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] text-slate-300 bg-clover-surface border border-clover-border rounded-lg p-2">
                    <div>
                      <span className="text-slate-500 block">Execução</span>
                      {execLabel.replace(' (Padrão)', '')}
                    </div>
                    <div>
                      <span className="text-slate-500 block">Alcance</span>
                      {rangeLabel.replace(' (Padrão)', '')}
                    </div>
                    <div>
                      <span className="text-slate-500 block">Alvo/Área</span>
                      {areaLabel.replace(' (Padrão)', '')}
                    </div>
                    <div>
                      <span className="text-slate-500 block">Duração</span>
                      {durLabel.replace(' (Padrão)', '')}
                    </div>
                  </div>

                  {sp.description && (
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                      {sp.description}
                    </p>
                  )}

                  {!sp.calc.isValid && (
                    <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{sp.calc.warnings[0]}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-clover-border">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCastSpell(sp)}
                      className="bc-btn-emerald text-xs py-1.5 px-3"
                    >
                      <Flame className="w-3.5 h-3.5" /> Conjurar (-{sp.calc.finalPmCost}{' '}
                      {calc.resources.resourceLabel})
                    </button>
                    {sp.rollFormula && (
                      <button
                        type="button"
                        onClick={() => onRollDice(sp.name, sp.rollFormula)}
                        className="bc-btn-ghost text-xs py-1.5 px-2.5 font-mono"
                      >
                        <Dices className="w-3.5 h-3.5" /> {sp.rollFormula}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {isTrevo3 && (
                      <button
                        type="button"
                        title="Definir como Magia Assinatura (Trevo de 3 Folhas: -1 PM)"
                        onClick={() =>
                          onChangeField('signatureSpellId', isSig ? null : sp.id)
                        }
                        className={`bc-btn-ghost p-1.5 ${
                          isSig ? 'border-clover-gold text-clover-goldLight' : ''
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isSig ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Editar no Construtor PCM"
                      onClick={() => openEditSpell(sp)}
                      className="bc-btn-ghost p-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Apagar página"
                      onClick={() => handleDeleteSpell(sp.id)}
                      className="bc-btn-ghost p-1.5 hover:border-clover-crimson hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {builderOpen && (
        <SpellBuilderModal
          spell={editingSpell}
          calc={calc}
          isSignature={Boolean(editingSpell && sheet.signatureSpellId === editingSpell.id)}
          pcmAvailableExcludingSelf={pcmAvailableForBuilder}
          onSave={handleSaveSpell}
          onClose={() => {
            setBuilderOpen(false);
            setEditingSpell(null);
          }}
        />
      )}
    </div>
  );
}
