import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Coins,
  Save,
  ScrollText,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { MISSION_RANK_PRESETS, MISSION_STATUS_LIST, SYSTEM_INFO } from '../../data/rulesBase';
import { computeEffectiveReward } from '../../services/missionService';
import { formatSigned } from '../../engine/sheetCalculator';

export default function MissionControlModal({
  existingMission = null,
  campaignSheets = [],
  onSave,
  onClose,
}) {
  const isEditing = Boolean(existingMission?.id);

  const [title, setTitle] = useState(existingMission?.title || '');
  const [date, setDate] = useState(
    existingMission?.date || new Date().toLocaleDateString('pt-BR')
  );
  const [rank, setRank] = useState(existingMission?.rank || 'Rank D');
  const [status, setStatus] = useState(existingMission?.status || 'Concluída');
  const [xp, setXp] = useState(existingMission?.xp ?? 150);
  const [yul, setYul] = useState(existingMission?.yul ?? 100);
  const [starsGold, setStarsGold] = useState(existingMission?.starsGold ?? 1);
  const [starsBlack, setStarsBlack] = useState(existingMission?.starsBlack ?? 0);
  const [notes, setNotes] = useState(existingMission?.notes || '');
  const [participantSheetIds, setParticipantSheetIds] = useState(() => {
    if (isEditing) return [...(existingMission.participantSheetIds || [])];
    return campaignSheets.map((s) => s.id);
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const applyPreset = (preset) => {
    setRank(preset.rank);
    setXp(preset.suggestedXp);
    setYul(preset.suggestedYul);
    setStarsGold(preset.suggestedStarsGold);
    if (preset.rank === 'Especial') setStarsBlack(0);
  };

  const toggleParticipant = (sheetId) => {
    setParticipantSheetIds((prev) =>
      prev.includes(sheetId) ? prev.filter((id) => id !== sheetId) : [...prev, sheetId]
    );
  };

  const effectivePreview = useMemo(
    () => computeEffectiveReward({ status, xp, yul, starsGold, starsBlack }),
    [status, xp, yul, starsGold, starsBlack]
  );

  // Prévia de Delta (+/-) ao editar missão existente
  const deltaSummary = useMemo(() => {
    if (!isEditing) return null;
    const prevEff = computeEffectiveReward(existingMission);
    return {
      xp: effectivePreview.xp - prevEff.xp,
      yul: Number((effectivePreview.yul - prevEff.yul).toFixed(2)),
      starsGold: effectivePreview.starsGold - prevEff.starsGold,
      starsBlack: effectivePreview.starsBlack - prevEff.starsBlack,
      removedCount: (existingMission.participantSheetIds || []).filter(
        (id) => !participantSheetIds.includes(id)
      ).length,
      addedCount: participantSheetIds.filter(
        (id) => !(existingMission.participantSheetIds || []).includes(id)
      ).length,
    };
  }, [isEditing, existingMission, effectivePreview, participantSheetIds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Informe o título da missão ou sessão.');
      return;
    }
    if (participantSheetIds.length === 0) {
      setError('Selecione ao menos 1 ficha participante.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        date: date.trim(),
        rank,
        status,
        xp: Number(xp) || 0,
        yul: Number(yul) || 0,
        starsGold: Number(starsGold) || 0,
        starsBlack: Number(starsBlack) || 0,
        notes: notes.trim(),
        participantSheetIds,
      });
    } catch (err) {
      setError(err?.message || 'Erro ao salvar missão.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="bc-card w-full max-w-3xl max-h-[92vh] flex flex-col border-clover-gold/50 overflow-hidden"
      >
        {/* Header */}
        <div className="bg-clover-surface border-b border-clover-border px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-clover-goldLight" />
              <h3 className="font-display text-lg sm:text-xl font-bold text-clover-goldLight">
                {isEditing ? 'Editar Missão (Cálculo Automático de Delta)' : 'Nova Missão / Entrega de Sessão'}
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Entrega XP, Yul e Estrelas em tempo real nas fichas selecionadas e grava no Diário Oficial.
            </p>
          </div>
          <button type="button" onClick={onClose} className="bc-btn-ghost p-2">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Presets rápidos de Rank */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase text-clover-goldLight">
              Presets Rápidos por Rank (Livro v2.1 Cap. 8.5 — editáveis abaixo)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MISSION_RANK_PRESETS.map((p) => (
                <button
                  key={p.rank}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border transition ${
                    rank === p.rank
                      ? 'bg-clover-gold/20 border-clover-gold text-clover-goldLight font-semibold'
                      : 'bg-clover-surface border-clover-border text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {p.rank}{' '}
                  <span className="text-[10px] opacity-75">
                    ({p.suggestedXp} XP • {p.suggestedYul} {SYSTEM_INFO.currencySymbol})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Dados da Missão */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Título da Missão / Sessão *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Sessão 03 — A Masmorra da Fronteira"
                className="bc-input w-full"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Data</label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="DD/MM/AAAA"
                className="bc-input w-full font-mono text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Rank</label>
              <select value={rank} onChange={(e) => setRank(e.target.value)} className="bc-input w-full text-xs">
                {MISSION_RANK_PRESETS.map((p) => (
                  <option key={p.rank} value={p.rank}>
                    {p.rank}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="bc-input w-full text-xs"
              >
                {MISSION_STATUS_LIST.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Recompensas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-clover-surface border border-clover-border rounded-xl p-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-clover-emeraldLight" /> XP por Ficha
              </label>
              <input
                type="number"
                min={0}
                value={xp}
                onChange={(e) => setXp(Math.max(0, Number(e.target.value) || 0))}
                className="bc-input w-full font-mono font-bold text-clover-emeraldLight"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-clover-goldLight" /> Yul ({SYSTEM_INFO.currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                value={yul}
                onChange={(e) => setYul(Math.max(0, Number(e.target.value) || 0))}
                className="bc-input w-full font-mono font-bold text-clover-goldLight"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-clover-gold fill-current" /> Estrelas Douradas
              </label>
              <input
                type="number"
                min={0}
                value={starsGold}
                onChange={(e) => setStarsGold(Math.max(0, Number(e.target.value) || 0))}
                className="bc-input w-full font-mono font-bold text-clover-goldLight"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-red-400 fill-current" /> Estrelas Negras
              </label>
              <input
                type="number"
                min={0}
                value={starsBlack}
                onChange={(e) => setStarsBlack(Math.max(0, Number(e.target.value) || 0))}
                className="bc-input w-full font-mono font-bold text-red-400"
              />
            </div>

            <div className="col-span-2 sm:col-span-4 text-[11px] text-slate-400 pt-1 border-t border-clover-border">
              Efeito efetivo com status <strong className="text-white">{status}</strong>:{' '}
              <span className="font-mono text-clover-emeraldLight">+{effectivePreview.xp} XP</span> •{' '}
              <span className="font-mono text-clover-goldLight">
                +{effectivePreview.yul} {SYSTEM_INFO.currencySymbol}
              </span>{' '}
              • <span className="font-mono text-clover-goldLight">+{effectivePreview.starsGold} ★D</span> •{' '}
              <span className="font-mono text-red-300">+{effectivePreview.starsBlack} ★N</span>
              {status === 'Em andamento' && ' (recompensas ficam guardadas até mudar para Concluída)'}
              {status === 'Falhou' && ' (em falha, apenas Estrelas Negras são aplicadas)'}
            </div>
          </div>

          {/* Prévia de Delta ao Editar */}
          {deltaSummary && (
            <div className="bg-clover-gold/10 border border-clover-gold/40 rounded-xl p-3.5 text-xs space-y-1">
              <div className="font-bold text-clover-goldLight flex items-center gap-1.5">
                <Award className="w-4 h-4" /> Prévia de Ajuste por Delta (+/-) nas Fichas Mantidas:
              </div>
              <div className="font-mono text-slate-200 flex flex-wrap gap-3">
                <span>XP: {formatSigned(deltaSummary.xp)}</span>
                <span>Yul: {formatSigned(deltaSummary.yul)} {SYSTEM_INFO.currencySymbol}</span>
                <span>★ Douradas: {formatSigned(deltaSummary.starsGold)}</span>
                <span>★ Negras: {formatSigned(deltaSummary.starsBlack)}</span>
              </div>
              {(deltaSummary.removedCount > 0 || deltaSummary.addedCount > 0) && (
                <div className="text-[11px] text-amber-200">
                  {deltaSummary.removedCount > 0 &&
                    `• ${deltaSummary.removedCount} ficha(s) removida(s) receberão estorno automático completo (Rollback) e remoção do Diário. `}
                  {deltaSummary.addedCount > 0 &&
                    `• ${deltaSummary.addedCount} nova(s) ficha(s) incluída(s) receberão a recompensa integral.`}
                </div>
              )}
            </div>
          )}

          {/* Notas */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Resumo / Recompensas Extras (visível no Diário das Fichas)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Grupo salvou os aldeões e recuperou 1 lingote de Mitral..."
              className="bc-input w-full text-xs"
            />
          </div>

          {/* Seleção de Fichas Participantes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-clover-emeraldLight flex items-center gap-1.5">
                <Users className="w-4 h-4" /> Fichas Participantes ({participantSheetIds.length}/
                {campaignSheets.length})
              </span>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setParticipantSheetIds(campaignSheets.map((s) => s.id))}
                  className="text-clover-goldLight hover:underline"
                >
                  Selecionar todas
                </button>
                <button
                  type="button"
                  onClick={() => setParticipantSheetIds([])}
                  className="text-slate-400 hover:underline"
                >
                  Limpar
                </button>
              </div>
            </div>

            {campaignSheets.length === 0 ? (
              <div className="bg-clover-surface border border-clover-border rounded-xl p-4 text-xs text-slate-400">
                Nenhuma ficha vinculada a esta mesa ainda. Peça aos jogadores para criarem ou vincularem suas fichas na aba Fichas da Mesa.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {campaignSheets.map((sh) => {
                  const selected = participantSheetIds.includes(sh.id);
                  const wasIn = isEditing && (existingMission.participantSheetIds || []).includes(sh.id);
                  return (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => toggleParticipant(sh.id)}
                      className={`text-left p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition ${
                        selected
                          ? 'bg-clover-emerald/15 border-clover-emerald text-white'
                          : wasIn
                          ? 'bg-clover-crimson/10 border-clover-crimson/50 text-red-200'
                          : 'bg-clover-surface border-clover-border text-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{sh.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          Nv {sh.level || 1} • {sh.ownerName || 'Jogador'}
                          {wasIn && !selected ? ' • (Será estornado!)' : ''}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                          selected
                            ? 'bg-clover-emerald border-clover-emerald text-clover-obsidian'
                            : 'border-clover-border'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {error && (
            <div className="bg-clover-crimson/15 border border-clover-crimson/60 rounded-lg p-3 text-xs text-red-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="bg-clover-surface border-t border-clover-border px-5 py-3.5 flex items-center justify-end gap-2 shrink-0">
          <button type="button" onClick={onClose} disabled={saving} className="bc-btn-ghost text-xs">
            Cancelar
          </button>
          <button type="submit" disabled={saving || campaignSheets.length === 0} className="bc-btn-gold text-xs px-5">
            <Save className="w-4 h-4" />
            {saving
              ? 'A aplicar nas fichas...'
              : isEditing
              ? 'Aplicar Delta e Atualizar Diários'
              : 'Entregar Missão em Tempo Real'}
          </button>
        </div>
      </form>
    </div>
  );
}
