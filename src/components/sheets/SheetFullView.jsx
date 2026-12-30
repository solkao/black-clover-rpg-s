import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Coins,
  Dices,
  Download,
  Lock,
  Settings2,
  Shield,
  Sparkles,
  Swords,
  User,
} from 'lucide-react';
import { SYSTEM_INFO } from '../../data/rulesBase';
import { calculateSheet, formatSigned } from '../../engine/sheetCalculator';
import { createDebouncedFn } from '../../lib/debounce';
import { rollD20Test, rollDiceExpression } from '../../lib/diceRoller';
import TabCombat from './tabs/TabCombat';
import TabGrimoire from './tabs/TabGrimoire';
import TabEquipment from './tabs/TabEquipment';
import TabAbilities from './tabs/TabAbilities';
import TabProfileMissions from './tabs/TabProfileMissions';

const SHEET_TABS = [
  { id: 'combat', label: '1. Personagem & Combate', short: 'Combate', icon: Swords },
  { id: 'grimoire', label: '2. Grimório PCM', short: 'Grimório', icon: Sparkles },
  { id: 'equipment', label: '3. Equipamentos & Loja', short: 'Equip.', icon: Shield },
  { id: 'abilities', label: '4. Habilidades & Esquadrão', short: 'Habil.', icon: Award },
  { id: 'profile', label: '5. Perfil, Lore & Missões', short: 'Perfil', icon: User },
];

export default function SheetFullView({
  sheet,
  isCampaignSheet = false,
  isGm = false,
  onBack,
  onPatchSheet,
  onExportSheet,
  onRollEmit,
}) {
  const [activeTab, setActiveTab] = useState('combat');
  const [localSheet, setLocalSheet] = useState(sheet);
  const [rollMode, setRollMode] = useState('normal'); // normal | advantage | disadvantage
  const [critDamageToggle, setCritDamageToggle] = useState(false);
  const [rollHistory, setRollHistory] = useState([]);
  const [showPersonalAdjust, setShowPersonalAdjust] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);

  // Acumulador de patch granular para não enviar o documento inteiro ao Firestore
  const pendingPatchRef = useRef({});
  const debouncedFlushRef = useRef(null);

  const isCampaignLocked = Boolean(isCampaignSheet && !isGm);

  // Sincroniza alterações vindas do servidor (ex.: GM entregou XP/Yul/Missão) sem perder edições locais pendentes
  useEffect(() => {
    setLocalSheet((prev) => {
      if (prev.id !== sheet.id) {
        pendingPatchRef.current = {};
        return sheet;
      }
      return {
        ...sheet,
        ...pendingPatchRef.current,
      };
    });
  }, [sheet]);

  useEffect(() => {
    debouncedFlushRef.current = createDebouncedFn(async () => {
      const patch = { ...pendingPatchRef.current };
      if (Object.keys(patch).length === 0) return;
      pendingPatchRef.current = {};
      try {
        await onPatchSheet(sheet.id, patch);
      } finally {
        setPendingSave(false);
      }
    }, 700);

    return () => {
      debouncedFlushRef.current?.flush();
    };
  }, [sheet.id, onPatchSheet]);

  const queuePatch = useCallback((patchObj) => {
    setLocalSheet((prev) => ({ ...prev, ...patchObj }));
    pendingPatchRef.current = { ...pendingPatchRef.current, ...patchObj };
    setPendingSave(true);
    debouncedFlushRef.current?.();
  }, []);

  const handleChangeField = useCallback(
    (field, value) => {
      // Proteção extra de UI anti-trapaça em campanha
      if (isCampaignLocked) {
        if (['xp', 'starsGold', 'starsBlack', 'missionsLog'].includes(field)) return;
        if (field === 'yul' && Number(value) > Number(localSheet.yul ?? 0)) return;
      }
      queuePatch({ [field]: value });
    },
    [isCampaignLocked, localSheet.yul, queuePatch]
  );

  const handleChangeNested = useCallback(
    (parentKey, childKey, childValue) => {
      setLocalSheet((prev) => {
        const nextParent = {
          ...(prev[parentKey] || {}),
          [childKey]: childValue,
        };
        pendingPatchRef.current = { ...pendingPatchRef.current, [parentKey]: nextParent };
        setPendingSave(true);
        debouncedFlushRef.current?.();
        return { ...prev, [parentKey]: nextParent };
      });
    },
    []
  );

  const calc = useMemo(() => calculateSheet(localSheet), [localSheet]);

  // Level Up (+1 nível por clique quando atingir limiar de XP)
  const handleLevelUp = useCallback(() => {
    if (!calc.canLevelUp || calc.level >= 10) return;
    const nextLevel = calc.level + 1;
    const previewNext = calculateSheet({ ...localSheet, level: nextLevel });

    const pvDiff = Math.max(0, previewNext.resources.pvMax - calc.resources.pvMax);
    const pmDiff = Math.max(0, previewNext.resources.pmMax - calc.resources.pmMax);
    const pviDiff = Math.max(0, previewNext.resources.pviMax - calc.resources.pviMax);

    const patch = {
      level: nextLevel,
      pvCurrent: Math.min(previewNext.resources.pvMax, (localSheet.pvCurrent ?? calc.resources.pvMax) + pvDiff),
    };
    if (calc.antimagia) {
      patch.pviCurrent = Math.min(
        previewNext.resources.pviMax,
        (localSheet.pviCurrent ?? calc.resources.pviMax) + pviDiff
      );
    } else {
      patch.pmCurrent = Math.min(
        previewNext.resources.pmMax,
        (localSheet.pmCurrent ?? calc.resources.pmMax) + pmDiff
      );
    }
    queuePatch(patch);
  }, [calc, localSheet, queuePatch]);

  const recordRoll = useCallback(
    (result) => {
      setRollHistory((prev) => [result, ...prev].slice(0, 8));
      if (onRollEmit) onRollEmit(result);
    },
    [onRollEmit]
  );

  const handleRollD20 = useCallback(
    (label, bonus) => {
      const res = rollD20Test(label, bonus, rollMode);
      recordRoll(res);
    },
    [rollMode, recordRoll]
  );

  const handleRollDice = useCallback(
    (label, expression) => {
      const res = rollDiceExpression(label, expression, {
        isCrit: critDamageToggle,
        multiplier: 2,
      });
      if (critDamageToggle) setCritDamageToggle(false);
      recordRoll(res);
    },
    [critDamageToggle, recordRoll]
  );

  const lastRoll = rollHistory[0] || null;

  return (
    <div className="space-y-5">
      {/* Barra Superior da Ficha */}
      <div className="bc-card p-4 border-clover-gold/40 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                debouncedFlushRef.current?.flush();
                onBack();
              }}
              className="bc-btn-ghost p-2 shrink-0 mt-0.5"
              title="Voltar às Fichas"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: calc.squad.color }}
                />
                <input
                  type="text"
                  value={localSheet.name || ''}
                  onChange={(e) => handleChangeField('name', e.target.value)}
                  className="bg-transparent font-display text-xl sm:text-2xl font-bold text-clover-goldLight focus:outline-none focus:border-b focus:border-clover-gold min-w-[160px]"
                />
                <span className="bc-badge-emerald">Nv {calc.level} • BP +{calc.bp}</span>
                {calc.antimagia && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-clover-crimson/20 text-red-300 border border-clover-crimson/50">
                    Antimagia
                  </span>
                )}
                {pendingSave && (
                  <span className="text-[11px] text-clover-goldLight animate-pulse">
                    A salvar na nuvem...
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-1.5">
                <span>{calc.style.name}</span>
                <span>•</span>
                <span>{calc.future.name}</span>
                <span>•</span>
                <span>{calc.ancestry.name}</span>
                <span>•</span>
                <span>{calc.origin.name}</span>
                <span>•</span>
                <span className="text-slate-300">{calc.squad.name}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isCampaignLocked ? (
              <button
                type="button"
                onClick={() => setShowPersonalAdjust((v) => !v)}
                className="bc-btn-ghost text-xs"
              >
                <Settings2 className="w-3.5 h-3.5" />
                {isGm ? 'Ajuste do Mestre' : 'XP / Yul (Pessoal)'}
              </button>
            ) : (
              <span className="bc-badge-gold text-[11px]">
                <Lock className="w-3 h-3" /> Mesa Anti-Trapaça
              </span>
            )}
            <button
              type="button"
              onClick={() => onExportSheet(localSheet)}
              className="bc-btn-ghost text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Exportar JSON
            </button>
          </div>
        </div>

        {/* Painel de Ajuste Pessoal / GM (oculto para jogadores em mesa!) */}
        {showPersonalAdjust && !isCampaignLocked && (
          <div className="bg-clover-surface border border-clover-gold/30 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">XP Atual</label>
              <input
                type="number"
                min={0}
                value={localSheet.xp ?? 0}
                onChange={(e) => handleChangeField('xp', Math.max(0, Number(e.target.value) || 0))}
                className="bc-input w-full py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Saldo em Yul ({SYSTEM_INFO.currencySymbol})
              </label>
              <input
                type="number"
                min={0}
                value={localSheet.yul ?? 0}
                onChange={(e) => handleChangeField('yul', Math.max(0, Number(e.target.value) || 0))}
                className="bc-input w-full py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Estrelas Douradas</label>
              <input
                type="number"
                min={0}
                value={localSheet.starsGold ?? 0}
                onChange={(e) =>
                  handleChangeField('starsGold', Math.max(0, Number(e.target.value) || 0))
                }
                className="bc-input w-full py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Estrelas Negras</label>
              <input
                type="number"
                min={0}
                value={localSheet.starsBlack ?? 0}
                onChange={(e) =>
                  handleChangeField('starsBlack', Math.max(0, Number(e.target.value) || 0))
                }
                className="bc-input w-full py-1.5 font-mono"
              />
            </div>
          </div>
        )}

        {/* Navegação das 5 Abas Oficiais */}
        <div className="flex flex-wrap gap-1.5 border-t border-clover-border pt-3">
          {SHEET_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                  active
                    ? 'bg-clover-gold text-clover-obsidian shadow-gold-glow'
                    : 'bg-clover-surface border border-clover-border text-slate-300 hover:text-white hover:border-clover-gold/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Barra Compacta do Rolador de Dados Integrado */}
      <div className="bc-card px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-clover-goldLight flex items-center gap-1.5">
            <Dices className="w-4 h-4" /> Rolador:
          </span>
          <div className="flex rounded-lg overflow-hidden border border-clover-border">
            {[
              { id: 'normal', label: 'Normal' },
              { id: 'advantage', label: 'Vantagem' },
              { id: 'disadvantage', label: 'Desvant.' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setRollMode(m.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold ${
                  rollMode === m.id
                    ? 'bg-clover-gold text-clover-obsidian'
                    : 'bg-clover-surface text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 cursor-pointer bg-clover-surface border border-clover-border px-2.5 py-1 rounded-lg text-[11px]">
            <input
              type="checkbox"
              checked={critDamageToggle}
              onChange={(e) => setCritDamageToggle(e.target.checked)}
              className="accent-clover-gold"
            />
            Próximo Dano Crítico (×2)
          </label>

          <div className="flex items-center gap-1">
            {['1d4', '1d6', '1d8', '1d10', '1d12', '1d20'].map((die) => (
              <button
                key={die}
                type="button"
                onClick={() =>
                  die === '1d20' ? handleRollD20('d20 Livre', 0) : handleRollDice(`Dado ${die}`, die)
                }
                className="px-2 py-1 rounded bg-clover-surface border border-clover-border hover:border-clover-gold font-mono text-[11px] text-slate-200"
              >
                {die}
              </button>
            ))}
          </div>
        </div>

        {/* Último Resultado */}
        {lastRoll ? (
          <div
            className={`rounded-lg px-3.5 py-1.5 border flex items-center justify-between gap-3 text-xs ${
              lastRoll.isCrit
                ? 'bg-clover-gold/15 border-clover-gold text-clover-goldLight'
                : lastRoll.isFumble
                ? 'bg-clover-crimson/15 border-clover-crimson text-red-300'
                : 'bg-clover-surface border-clover-emerald/40 text-slate-200'
            }`}
          >
            <div className="truncate">
              <strong className="text-white">{lastRoll.label}:</strong>{' '}
              <span className="font-mono text-slate-300">
                [{lastRoll.rolls.join(', ')}]
                {lastRoll.bonus !== 0 ? ` ${formatSigned(lastRoll.bonus)}` : ''}
              </span>
              {lastRoll.isCrit && <span className="ml-1.5 font-bold text-clover-goldLight">CRÍTICO!</span>}
              {lastRoll.isFumble && <span className="ml-1.5 font-bold text-red-300">FALHA CRÍTICA!</span>}
            </div>
            <span className="font-mono font-extrabold text-lg text-clover-goldLight shrink-0">
              = {lastRoll.total}
            </span>
          </div>
        ) : (
          <div className="text-xs text-slate-500">
            Clique em qualquer atributo, perícia, arma ou magia para rolar.
          </div>
        )}
      </div>

      {/* CONTEÚDO DA ABA ATIVA */}
      {activeTab === 'combat' && (
        <TabCombat
          sheet={localSheet}
          calc={calc}
          canEditProgression={!isCampaignLocked}
          onChangeField={handleChangeField}
          onChangeNested={handleChangeNested}
          onLevelUp={handleLevelUp}
          onRollD20={handleRollD20}
          onRollDice={handleRollDice}
        />
      )}

      {activeTab === 'grimoire' && (
        <TabGrimoire
          sheet={localSheet}
          calc={calc}
          onChangeField={handleChangeField}
          onRollD20={handleRollD20}
          onRollDice={handleRollDice}
        />
      )}

      {activeTab === 'equipment' && (
        <TabEquipment
          sheet={localSheet}
          calc={calc}
          onChangeField={handleChangeField}
          onRollD20={handleRollD20}
          onRollDice={handleRollDice}
        />
      )}

      {activeTab === 'abilities' && (
        <TabAbilities
          sheet={localSheet}
          calc={calc}
          isCampaignLocked={isCampaignLocked}
          onChangeField={handleChangeField}
        />
      )}

      {activeTab === 'profile' && (
        <TabProfileMissions
          sheet={localSheet}
          calc={calc}
          onChangeField={handleChangeField}
        />
      )}
    </div>
  );
}
