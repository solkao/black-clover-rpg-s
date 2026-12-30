import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  FlaskConical,
  Hammer,
  Package,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  ALCHEMY_CATALOG,
  ARMORS_CATALOG,
  FOCUSES_CATALOG,
  MODIFICATIONS_CATALOG,
  MODIFICATION_SLOT_COSTS,
  SHIELDS_CATALOG,
  SPECIAL_MATERIALS,
  SUPPLIES_CATALOG,
  WEAPONS_CATALOG,
} from '../../data/equipmentCatalog';
import { SYSTEM_INFO } from '../../data/rulesBase';
import { stepDamageDice } from '../../engine/sheetCalculator';

const SHOP_TABS = [
  { id: 'weapons', label: 'Armas', icon: Swords },
  { id: 'armors', label: 'Armaduras & Escudos', icon: Shield },
  { id: 'focuses', label: 'Focos Mágicos', icon: Sparkles },
  { id: 'alchemy', label: 'Alquimia', icon: FlaskConical },
  { id: 'supplies', label: 'Suprimentos', icon: Package },
  { id: 'forge', label: 'Forja & Materiais', icon: Hammer },
];

export default function YulShopModal({ sheet, calc, onPurchase, onForgeItem, onClose }) {
  const [tab, setTab] = useState('weapons');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  // Estado da aba Forja
  const [forgeTarget, setForgeTarget] = useState('armor'); // armor | shield | focus | weapon:0
  const [selectedModId, setSelectedModId] = useState('');
  const [selectedMatId, setSelectedMatId] = useState('');

  const currentYul = Number(sheet.yul ?? 0);
  const discountRate = calc.squad.shopDiscount || 0; // Orcas Púrpuras = 10% em itens comuns

  const applyCommonDiscount = (price) => {
    if (!discountRate) return price;
    return Math.max(0.5, Number((price * (1 - discountRate)).toFixed(1)));
  };

  const showToast = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3200);
  };

  const handleBuy = (category, item, rawPrice) => {
    const finalPrice = category === 'forge' ? rawPrice : applyCommonDiscount(rawPrice);
    if (currentYul < finalPrice) {
      showToast(`Saldo insuficiente! Você precisa de ${finalPrice} ${SYSTEM_INFO.currencySymbol}.`);
      return;
    }
    onPurchase(category, item, finalPrice);
    showToast(`Comprado: ${item.name} (-${finalPrice} ${SYSTEM_INFO.currencySymbol})`);
  };

  // Resolve item alvo da Forja
  const forgeContext = useMemo(() => {
    if (forgeTarget === 'armor' && sheet.armor?.category && sheet.armor.category !== 'Nenhuma') {
      const matKey =
        sheet.armor.category === 'Pesada'
          ? 'heavy'
          : sheet.armor.category === 'Média'
          ? 'medium'
          : 'light';
      return { kind: 'armor', matKey, item: sheet.armor, label: sheet.armor.name };
    }
    if (forgeTarget === 'shield' && sheet.shield?.type && sheet.shield.type !== 'Nenhum') {
      return { kind: 'shield', matKey: 'shield', item: sheet.shield, label: sheet.shield.name };
    }
    if (forgeTarget === 'focus' && sheet.focus?.name) {
      return { kind: 'focus', matKey: 'focus', item: sheet.focus, label: sheet.focus.name };
    }
    if (forgeTarget.startsWith('weapon:')) {
      const idx = Number(forgeTarget.split(':')[1]);
      const w = (sheet.weapons || [])[idx];
      if (w) return { kind: 'weapon', weaponIndex: idx, matKey: 'weapon', item: w, label: w.name };
    }
    return null;
  }, [forgeTarget, sheet.armor, sheet.shield, sheet.focus, sheet.weapons]);

  const currentModSlotsUsed = useMemo(() => {
    if (!forgeContext?.item) return 0;
    const modsCount = (forgeContext.item.mods || []).length;
    const matCount = forgeContext.item.material ? 1 : 0;
    return modsCount + matCount;
  }, [forgeContext]);

  const handleApplyModification = () => {
    if (!forgeContext || !selectedModId) return;
    const modDef = MODIFICATIONS_CATALOG.find((m) => m.id === selectedModId);
    if (!modDef) return;
    const nextSlots = currentModSlotsUsed + 1;
    if (nextSlots > 4) {
      showToast('Limite máximo de 4 modificações por item no Livro Base.');
      return;
    }
    const cost = MODIFICATION_SLOT_COSTS[nextSlots] || 150;
    if (currentYul < cost) {
      showToast(`Yul insuficiente para a ${nextSlots}ª modificação (${cost} ${SYSTEM_INFO.currencySymbol}).`);
      return;
    }
    onForgeItem(forgeContext, { type: 'mod', modDef, cost });
    setSelectedModId('');
    showToast(`Forjado: ${modDef.name} em ${forgeContext.label} (-${cost} ${SYSTEM_INFO.currencySymbol})`);
  };

  const handleApplyMaterial = () => {
    if (!forgeContext || !selectedMatId) return;
    const matDef = SPECIAL_MATERIALS.find((m) => m.id === selectedMatId);
    if (!matDef) return;
    const matPrice = matDef.prices[forgeContext.matKey];
    if (!matPrice) {
      showToast(`${matDef.name} não pode ser forjado neste tipo de item.`);
      return;
    }
    const nextSlots = currentModSlotsUsed + 1;
    if (nextSlots > 4) {
      showToast('Limite máximo de 4 modificações (incluindo Material Especial).');
      return;
    }
    const slotCost = MODIFICATION_SLOT_COSTS[nextSlots] || 150;
    const totalCost = slotCost + matPrice;
    if (currentYul < totalCost) {
      showToast(`Yul insuficiente (${totalCost} ${SYSTEM_INFO.currencySymbol} necessários).`);
      return;
    }
    onForgeItem(forgeContext, {
      type: 'material',
      matDef,
      cost: totalCost,
      stepDamageFn: stepDamageDice,
    });
    setSelectedMatId('');
    showToast(`Material aplicado: ${matDef.name} em ${forgeContext.label} (-${totalCost} ${SYSTEM_INFO.currencySymbol})`);
  };

  const q = search.trim().toLowerCase();
  const matchQ = (item) =>
    !q ||
    (item.name || '').toLowerCase().includes(q) ||
    (item.props || item.desc || item.effect || '').toLowerCase().includes(q);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bc-card w-full max-w-5xl max-h-[90vh] flex flex-col border-clover-gold/50 overflow-hidden">
        {/* Header */}
        <div className="bg-clover-surface border-b border-clover-border px-5 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-clover-goldLight" />
              <h3 className="font-display text-lg sm:text-xl font-bold text-clover-goldLight">
                Mercado Real & Forja de Clover
              </h3>
              {discountRate > 0 && (
                <span className="bc-badge-emerald">Orcas Púrpuras: -10% Itens Comuns</span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Compras debitam Yul automaticamente (proteção anti-trapaça ativa).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-clover-card border border-clover-gold/40 rounded-lg px-3.5 py-1.5 flex items-center gap-2">
              <Coins className="w-4 h-4 text-clover-goldLight" />
              <span className="font-mono font-bold text-sm text-clover-goldLight">
                {currentYul} {SYSTEM_INFO.currencySymbol}
              </span>
            </div>
            <button type="button" onClick={onClose} className="bc-btn-ghost p-2">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Abas + Busca */}
        <div className="bg-clover-obsidian/70 border-b border-clover-border px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {SHOP_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    active
                      ? 'bg-clover-gold text-clover-obsidian'
                      : 'bg-clover-surface border border-clover-border text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab !== 'forge' && (
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar itens..."
                className="bc-input w-full pl-8 py-1.5 text-xs"
              />
            </div>
          )}
        </div>

        {feedback && (
          <div className="bg-clover-emerald/15 border-b border-clover-emerald/40 px-5 py-2 text-xs text-clover-emeraldLight flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4" /> {feedback}
          </div>
        )}

        {/* Lista de Itens */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {tab === 'weapons' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {WEAPONS_CATALOG.filter(matchQ).map((w) => {
                const price = applyCommonDiscount(w.price);
                const canAfford = currentYul >= price;
                return (
                  <div
                    key={w.id}
                    className="bg-clover-surface border border-clover-border rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{w.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-clover-card text-slate-300">
                          {w.group}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-clover-emeraldLight mt-0.5">
                        {w.damage} ({w.damageType}) • {w.attr} • {w.weight} kg
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{w.props}</div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuy('weapon', w, w.price)}
                      className="bc-btn-gold text-xs py-1.5 shrink-0"
                    >
                      {price} {SYSTEM_INFO.currencySymbol}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'armors' && (
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase text-clover-goldLight">Armaduras</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {ARMORS_CATALOG.filter(matchQ).map((a) => {
                  const price = applyCommonDiscount(a.price);
                  return (
                    <div
                      key={a.id}
                      className="bg-clover-surface border border-clover-border rounded-xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm text-white">
                          {a.name}{' '}
                          <span className="text-[10px] text-slate-400 font-normal">({a.category})</span>
                        </div>
                        <div className="text-xs font-mono text-clover-emeraldLight mt-0.5">
                          +{a.defenseBonus} Def • RD {a.rdPassive} • Pen. {a.penalty} • {a.weight} kg
                        </div>
                        {a.reqStr && (
                          <div className="text-[11px] text-amber-300">Req.: FOR {a.reqStr}+ {a.note ? `• ${a.note}` : ''}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={currentYul < price}
                        onClick={() => handleBuy('armor', a, a.price)}
                        className="bc-btn-gold text-xs py-1.5 shrink-0"
                      >
                        {price} {SYSTEM_INFO.currencySymbol}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="text-xs font-bold uppercase text-clover-goldLight pt-2">Escudos</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {SHIELDS_CATALOG.filter(matchQ).map((s) => {
                  const price = applyCommonDiscount(s.price);
                  return (
                    <div
                      key={s.id}
                      className="bg-clover-surface border border-clover-border rounded-xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm text-white">{s.name}</div>
                        <div className="text-xs font-mono text-clover-emeraldLight mt-0.5">
                          +{s.defenseBonus} Def • +{s.rdBlock} RD no Bloqueio • Pen. {s.penalty} • {s.weight} kg
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={currentYul < price}
                        onClick={() => handleBuy('shield', s, s.price)}
                        className="bc-btn-gold text-xs py-1.5 shrink-0"
                      >
                        {price} {SYSTEM_INFO.currencySymbol}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'focuses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {FOCUSES_CATALOG.filter(matchQ).map((f) => {
                const price = applyCommonDiscount(f.price);
                return (
                  <div
                    key={f.id}
                    className="bg-clover-surface border border-clover-border rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-white">{f.name}</div>
                      <div className="text-xs text-slate-300 mt-0.5">{f.desc}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        Dano {f.damage} • {f.weight} kg
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={currentYul < price}
                      onClick={() => handleBuy('focus', f, f.price)}
                      className="bc-btn-gold text-xs py-1.5 shrink-0"
                    >
                      {price} {SYSTEM_INFO.currencySymbol}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'alchemy' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ALCHEMY_CATALOG.filter(matchQ).map((al) => {
                const price = applyCommonDiscount(al.price);
                return (
                  <div
                    key={al.id}
                    className="bg-clover-surface border border-clover-border rounded-xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-white">
                        {al.name}{' '}
                        <span className="text-[10px] text-clover-emeraldLight font-normal">({al.type})</span>
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5">{al.effect}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">{al.weight} kg</div>
                    </div>
                    <button
                      type="button"
                      disabled={currentYul < price}
                      onClick={() => handleBuy('alchemy', al, al.price)}
                      className="bc-btn-gold text-xs py-1.5 shrink-0"
                    >
                      {price} {SYSTEM_INFO.currencySymbol}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'supplies' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SUPPLIES_CATALOG.filter(matchQ).map((sup) => {
                const price = applyCommonDiscount(sup.price);
                return (
                  <div
                    key={sup.id}
                    className="bg-clover-surface border border-clover-border rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-white">{sup.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{sup.weight} kg</div>
                    </div>
                    <button
                      type="button"
                      disabled={currentYul < price}
                      onClick={() => handleBuy('supply', sup, sup.price)}
                      className="bc-btn-gold text-xs py-1.5 shrink-0"
                    >
                      {price} {SYSTEM_INFO.currencySymbol}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'forge' && (
            <div className="space-y-5">
              <div className="bg-clover-surface border border-clover-gold/30 rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold uppercase text-clover-goldLight">
                  1. Selecione o Equipamento para Aprimorar (máx. 4 slots)
                </div>
                <select
                  value={forgeTarget}
                  onChange={(e) => {
                    setForgeTarget(e.target.value);
                    setSelectedModId('');
                    setSelectedMatId('');
                  }}
                  className="bc-input w-full"
                >
                  <option value="armor">
                    Armadura: {sheet.armor?.name || 'Nenhuma'}
                  </option>
                  <option value="shield">
                    Escudo: {sheet.shield?.name || 'Nenhum'}
                  </option>
                  <option value="focus">
                    Foco Mágico: {sheet.focus?.name || 'Nenhum'}
                  </option>
                  {(sheet.weapons || []).map((w, idx) => (
                    <option key={w.id || idx} value={`weapon:${idx}`}>
                      Arma #{idx + 1}: {w.name} ({w.damage})
                    </option>
                  ))}
                </select>

                {!forgeContext ? (
                  <p className="text-xs text-slate-400">
                    Compre ou equipe um item nesta categoria primeiro para aplicar modificações de forja.
                  </p>
                ) : (
                  <div className="text-xs text-slate-300 flex flex-wrap items-center gap-3">
                    <span>
                      Slots ocupados: <strong className="font-mono text-clover-goldLight">{currentModSlotsUsed}/4</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Próximo slot:{' '}
                      <strong className="font-mono text-clover-emeraldLight">
                        {currentModSlotsUsed < 4
                          ? `${MODIFICATION_SLOT_COSTS[currentModSlotsUsed + 1]} ${SYSTEM_INFO.currencySymbol}`
                          : 'Limite atingido'}
                      </strong>
                    </span>
                    {forgeContext.item.material && (
                      <span className="bc-badge-gold">Material: {forgeContext.item.material}</span>
                    )}
                  </div>
                )}
              </div>

              {forgeContext && currentModSlotsUsed < 4 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Modificações */}
                  <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-3">
                    <div className="text-xs font-bold uppercase text-clover-emeraldLight">
                      Aplicar Modificação Superior (Cap. 6.5)
                    </div>
                    <select
                      value={selectedModId}
                      onChange={(e) => setSelectedModId(e.target.value)}
                      className="bc-input w-full text-xs"
                    >
                      <option value="">Escolha uma modificação...</option>
                      {MODIFICATIONS_CATALOG.filter(
                        (m) =>
                          m.appliesTo.includes(forgeContext.kind) &&
                          !(forgeContext.item.mods || []).includes(m.name)
                      ).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} — {m.desc}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedModId}
                      onClick={handleApplyModification}
                      className="bc-btn-emerald w-full text-xs"
                    >
                      <Hammer className="w-4 h-4" /> Forjar Modificação (
                      {MODIFICATION_SLOT_COSTS[currentModSlotsUsed + 1]} {SYSTEM_INFO.currencySymbol})
                    </button>
                  </div>

                  {/* Materiais Especiais */}
                  <div className="bg-clover-surface border border-clover-border rounded-xl p-4 space-y-3">
                    <div className="text-xs font-bold uppercase text-clover-goldLight">
                      Forjar com Material Especial (Cap. 6.6)
                    </div>
                    {forgeContext.item.material ? (
                      <p className="text-xs text-slate-400">
                        Este item já foi forjado com <strong>{forgeContext.item.material}</strong>.
                      </p>
                    ) : (
                      <>
                        <select
                          value={selectedMatId}
                          onChange={(e) => setSelectedMatId(e.target.value)}
                          className="bc-input w-full text-xs"
                        >
                          <option value="">Escolha um Material dos Quatro Reinos...</option>
                          {SPECIAL_MATERIALS.filter((mat) => mat.prices[forgeContext.matKey]).map((mat) => {
                            const total =
                              (MODIFICATION_SLOT_COSTS[currentModSlotsUsed + 1] || 0) +
                              mat.prices[forgeContext.matKey];
                            return (
                              <option key={mat.id} value={mat.id}>
                                {mat.name} ({total} {SYSTEM_INFO.currencySymbol}) — {mat.desc}
                              </option>
                            );
                          })}
                        </select>
                        <button
                          type="button"
                          disabled={!selectedMatId}
                          onClick={handleApplyMaterial}
                          className="bc-btn-gold w-full text-xs"
                        >
                          <Sparkles className="w-4 h-4" /> Aplicar Material Especial
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
