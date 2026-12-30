import React, { useState } from 'react';
import {
  Award,
  Lock,
  Plus,
  Search,
  Shield,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { ALL_ABILITIES, DEFECTS_CATALOG } from '../../../data/abilitiesCatalog';
import { SQUADS, SYSTEM_INFO } from '../../../data/rulesBase';

export default function TabAbilities({ sheet, calc, isCampaignLocked, onChangeField }) {
  const [abilitySearch, setAbilitySearch] = useState('');
  const [showAddAbility, setShowAddAbility] = useState(false);
  const [showAddDefect, setShowAddDefect] = useState(false);

  const selectedAbilityIds = sheet.abilityIds || [];
  const selectedDefectIds = sheet.defectIds || [];

  const toggleAbility = (id) => {
    const exists = selectedAbilityIds.includes(id);
    const next = exists
      ? selectedAbilityIds.filter((x) => x !== id)
      : [...selectedAbilityIds, id];
    onChangeField('abilityIds', next);
  };

  const toggleDefect = (id) => {
    const exists = selectedDefectIds.includes(id);
    const next = exists
      ? selectedDefectIds.filter((x) => x !== id)
      : [...selectedDefectIds, id];
    onChangeField('defectIds', next);
  };

  return (
    <div className="space-y-5">
      {/* Cartão Esquadrão, Estrelas & Reputação */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bc-card p-4 space-y-3 border-clover-gold/30">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-clover-goldLight flex items-center gap-1.5">
              <Award className="w-4 h-4" /> Esquadrão & Patente de Cavaleiro
            </span>
            <span className="bc-badge-emerald">{calc.guild.reputation}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Esquadrão</label>
              <select
                value={sheet.squadId || 'sem_esquadrao'}
                onChange={(e) => onChangeField('squadId', e.target.value)}
                className="bc-input w-full text-xs"
              >
                {SQUADS.map((sq) => (
                  <option key={sq.id} value={sq.id}>
                    {sq.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Rank Sugerido (pelas Estrelas)</label>
              <div className="bc-input text-xs text-clover-goldLight font-semibold flex items-center justify-between">
                <span className="truncate">{calc.guild.suggestedRank}</span>
                <span className="font-mono text-[11px] text-slate-400 ml-2 shrink-0">
                  {calc.guild.salaryYul} {SYSTEM_INFO.currencySymbol}/mês
                </span>
              </div>
            </div>
          </div>

          <div className="bg-clover-surface border border-clover-border rounded-lg p-3 text-xs text-slate-300">
            <strong className="text-clover-goldLight">Traço do Esquadrão:</strong> {calc.squad.trait}
          </div>
        </div>

        {/* Estrelas Douradas / Negras (Trava Anti-Trapaça em Campanha) */}
        <div className="lg:col-span-6 bc-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-clover-goldLight flex items-center gap-1.5">
              <Star className="w-4 h-4 fill-current" /> Méritos & Estrelas do Reino
            </span>
            {isCampaignLocked && (
              <span className="text-[10px] inline-flex items-center gap-1 text-amber-300">
                <Lock className="w-3 h-3" /> Controlado pelo Mestre
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="bg-clover-surface border border-clover-gold/40 rounded-xl p-3">
              <div className="text-[10px] uppercase text-clover-goldLight">Estrelas Douradas</div>
              <div className="text-2xl font-mono font-extrabold text-clover-goldLight">
                ★ {calc.guild.starsGoldTotal}
              </div>
            </div>
            <div className="bg-clover-surface border border-clover-crimson/40 rounded-xl p-3">
              <div className="text-[10px] uppercase text-red-300">Estrelas Negras</div>
              <div className="text-2xl font-mono font-extrabold text-red-400">
                ★ {calc.guild.starsBlackTotal}
              </div>
            </div>
            <div className="bg-clover-surface border border-clover-emerald/40 rounded-xl p-3">
              <div className="text-[10px] uppercase text-clover-emeraldLight">Saldo Final</div>
              <div className="text-2xl font-mono font-extrabold text-white">
                {calc.guild.starsBalance}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Marco Nv 5</div>
              <div
                className={`font-bold ${
                  calc.combat.peleDeManaUnlocked ? 'text-clover-emeraldLight' : 'text-slate-500'
                }`}
              >
                {calc.combat.peleDeManaUnlocked
                  ? calc.antimagia
                    ? 'DESBLOQUEADO (Revestimento de Ki)'
                    : 'DESBLOQUEADO (Pele de Mana)'
                  : `Bloqueado (faltam ${5 - calc.level} nv)`}
              </div>
            </div>
            <div className="bg-clover-surface border border-clover-border rounded-lg p-2.5">
              <div className="text-[10px] uppercase text-slate-400">Marco Nv 10</div>
              <div
                className={`font-bold ${
                  calc.combat.zonaDeManaUnlocked ? 'text-clover-goldLight' : 'text-slate-500'
                }`}
              >
                {calc.combat.zonaDeManaUnlocked
                  ? calc.antimagia
                    ? 'DESBLOQUEADO (Domínio do Ki)'
                    : 'DESBLOQUEADO (Zona de Mana)'
                  : `Bloqueado (faltam ${10 - calc.level} nv)`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Habilidades de Estilo, Futuro, Antecedente, Origem & Grimório */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bc-card p-4 space-y-2.5">
          <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
            <Shield className="w-4 h-4" /> Estilo {calc.style.name} (Desbloqueadas até Nv {calc.level})
          </h4>
          <div className="space-y-2">
            {calc.style.features.map((ft) => {
              const unlocked = calc.level >= ft.level;
              return (
                <div
                  key={ft.name}
                  className={`rounded-lg p-2.5 border text-xs ${
                    unlocked
                      ? 'bg-clover-surface border-clover-emerald/40 text-slate-200'
                      : 'bg-clover-surface/35 border-clover-border text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{ft.name}</span>
                    <span className="font-mono text-[10px]">
                      Nv {ft.level} {unlocked ? '✓' : '🔒'}
                    </span>
                  </div>
                  <p className="mt-0.5 leading-snug">{ft.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bc-card p-4 space-y-3 text-xs">
          <h4 className="font-display text-sm font-bold text-clover-emeraldLight uppercase">
            Traços de Futuro, Antecedente, Origem & Grimório
          </h4>
          <div className="space-y-2">
            <div className="bg-clover-surface border border-clover-border rounded-lg p-3 space-y-1">
              <div className="font-bold text-clover-goldLight">Futuro: {calc.future.name}</div>
              {calc.future.traits.map((t, i) => (
                <div key={i} className="text-slate-300">• {t}</div>
              ))}
            </div>
            <div className="bg-clover-surface border border-clover-border rounded-lg p-3 space-y-1">
              <div className="font-bold text-clover-emeraldLight">Antecedente: {calc.ancestry.name}</div>
              {calc.ancestry.traits.map((t, i) => (
                <div key={i} className="text-slate-300">• {t}</div>
              ))}
            </div>
            <div className="bg-clover-surface border border-clover-border rounded-lg p-3 space-y-1">
              <div className="font-bold text-white">Origem: {calc.origin.name}</div>
              <div className="text-slate-300">• {calc.origin.trait}</div>
            </div>
            <div className="bg-clover-surface border border-clover-border rounded-lg p-3 space-y-1">
              <div className="font-bold text-indigo-300">Grimório: {calc.grimoire.name}</div>
              {calc.grimoire.traits.map((t, i) => (
                <div key={i} className="text-slate-300">• {t}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Habilidades Gerais & Mágicas (Motor Ativo) */}
      <div className="bc-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Habilidades Gerais & Mágicas ({selectedAbilityIds.length})
          </h4>
          <button
            type="button"
            onClick={() => setShowAddAbility((v) => !v)}
            className="bc-btn-gold text-xs py-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> {showAddAbility ? 'Fechar Catálogo' : 'Gerir Habilidades'}
          </button>
        </div>

        {showAddAbility && (
          <div className="bg-clover-surface border border-clover-gold/30 rounded-xl p-3.5 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={abilitySearch}
                onChange={(e) => setAbilitySearch(e.target.value)}
                placeholder="Buscar entre as 31 Habilidades Gerais e Mágicas..."
                className="bc-input w-full pl-8 py-1.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {ALL_ABILITIES.filter(
                (a) =>
                  !abilitySearch.trim() ||
                  a.name.toLowerCase().includes(abilitySearch.toLowerCase()) ||
                  a.desc.toLowerCase().includes(abilitySearch.toLowerCase())
              ).map((ab) => {
                const active = selectedAbilityIds.includes(ab.id);
                return (
                  <button
                    key={ab.id}
                    type="button"
                    onClick={() => toggleAbility(ab.id)}
                    className={`text-left p-2.5 rounded-lg border text-xs transition ${
                      active
                        ? 'bg-clover-emerald/15 border-clover-emerald text-white'
                        : 'bg-clover-card border-clover-border text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{ab.name}</span>
                      <span className="text-[10px] text-clover-goldLight">
                        {ab.category} • {ab.req}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{ab.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {selectedAbilityIds.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhuma habilidade geral ou mágica adicionada.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {selectedAbilityIds.map((id) => {
              const ab = ALL_ABILITIES.find((a) => a.id === id);
              return (
                <div
                  key={id}
                  className="bg-clover-surface border border-clover-border rounded-xl p-3 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">
                      {ab?.name || id}{' '}
                      <span className="text-[10px] text-clover-emeraldLight font-normal">
                        ({ab?.category})
                      </span>
                    </div>
                    <p className="text-slate-400 mt-0.5">{ab?.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleAbility(id)}
                    className="text-slate-500 hover:text-red-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Defeitos */}
      <div className="bc-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-display text-sm font-bold text-red-300 uppercase">
            Defeitos ({selectedDefectIds.length})
          </h4>
          <button
            type="button"
            onClick={() => setShowAddDefect((v) => !v)}
            className="bc-btn-ghost text-xs py-1"
          >
            {showAddDefect ? 'Fechar Lista' : 'Gerir Defeitos'}
          </button>
        </div>

        {showAddDefect && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {DEFECTS_CATALOG.map((def) => {
              const active = selectedDefectIds.includes(def.id);
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => toggleDefect(def.id)}
                  className={`text-left p-2.5 rounded-lg border text-xs ${
                    active
                      ? 'bg-clover-crimson/15 border-clover-crimson text-white'
                      : 'bg-clover-surface border-clover-border text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{def.name}</span>
                    <span className="text-[10px] text-red-300">{def.severity}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{def.desc}</p>
                </button>
              );
            })}
          </div>
        )}

        {selectedDefectIds.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {selectedDefectIds.map((id) => {
              const def = DEFECTS_CATALOG.find((d) => d.id === id);
              return (
                <div
                  key={id}
                  className="bg-clover-crimson/10 border border-clover-crimson/40 rounded-lg p-3 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-red-200">
                      {def?.name || id} ({def?.severity})
                    </div>
                    <p className="text-slate-300 mt-0.5">{def?.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDefect(id)}
                    className="text-slate-400 hover:text-red-300 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
