import React, { useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Dices,
  FlaskConical,
  Package,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import { SYSTEM_INFO } from '../../../data/rulesBase';
import YulShopModal from '../YulShopModal';

export default function TabEquipment({
  sheet,
  calc,
  onChangeField,
  onRollD20,
  onRollDice,
}) {
  const [shopOpen, setShopOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemWeight, setNewItemWeight] = useState(0.5);

  const handlePurchase = (category, item, finalPrice) => {
    const nextYul = Math.max(0, Number((Number(sheet.yul || 0) - finalPrice).toFixed(2)));
    const nextSpent = Number((Number(sheet.yulSpent || 0) + finalPrice).toFixed(2));
    onChangeField('yul', nextYul);
    onChangeField('yulSpent', nextSpent);

    if (category === 'armor') {
      onChangeField('armor', {
        id: item.id,
        name: item.name,
        category: item.category,
        equipped: true,
        defenseBonus: item.defenseBonus,
        rdPassive: item.rdPassive,
        penalty: item.penalty,
        weight: item.weight,
        mods: [],
        material: null,
      });
    } else if (category === 'shield') {
      onChangeField('shield', {
        id: item.id,
        name: item.name,
        type: item.type,
        equipped: true,
        defenseBonus: item.defenseBonus,
        rdBlock: item.rdBlock,
        penalty: item.penalty,
        weight: item.weight,
        mods: [],
        material: null,
      });
    } else if (category === 'focus') {
      onChangeField('focus', {
        id: item.id,
        name: item.name,
        equipped: true,
        attackBonus: item.attackBonus,
        cdBonus: item.cdBonus,
        concBonus: item.concBonus,
        weight: item.weight,
        mods: [],
        material: null,
      });
    } else if (category === 'weapon') {
      const weapons = [...(sheet.weapons || [])];
      weapons.push({
        id: `${item.id}-${Date.now()}`,
        name: item.name,
        damage: item.damage,
        damageType: item.damageType,
        attr: item.attr,
        attackBonus: 0,
        damageBonus: 0,
        weight: item.weight,
        props: item.props,
        mods: [],
        material: null,
      });
      onChangeField('weapons', weapons);
    } else if (category === 'alchemy') {
      const alchemy = [...(sheet.alchemy || [])];
      const existingIdx = alchemy.findIndex((a) => a.id === item.id);
      if (existingIdx >= 0) {
        alchemy[existingIdx] = { ...alchemy[existingIdx], qty: (alchemy[existingIdx].qty || 1) + 1 };
      } else {
        alchemy.push({
          id: item.id,
          name: item.name,
          type: item.type,
          qty: 1,
          unitWeight: item.weight,
          effect: item.effect,
        });
      }
      onChangeField('alchemy', alchemy);
    } else if (category === 'supply') {
      const inv = [...(sheet.inventory || [])];
      const existingIdx = inv.findIndex((i) => i.id === item.id);
      if (existingIdx >= 0) {
        inv[existingIdx] = { ...inv[existingIdx], qty: (inv[existingIdx].qty || 1) + 1 };
      } else {
        inv.push({
          id: item.id,
          name: item.name,
          qty: 1,
          unitWeight: item.weight,
          notes: '',
        });
      }
      onChangeField('inventory', inv);
    }
  };

  const handleForgeItem = (forgeContext, action) => {
    const nextYul = Math.max(0, Number((Number(sheet.yul || 0) - action.cost).toFixed(2)));
    const nextSpent = Number((Number(sheet.yulSpent || 0) + action.cost).toFixed(2));
    onChangeField('yul', nextYul);
    onChangeField('yulSpent', nextSpent);

    const updated = { ...forgeContext.item };
    if (action.type === 'mod') {
      const mod = action.modDef;
      updated.mods = [...(updated.mods || []), mod.name];
      if (mod.id === 'certeira') updated.attackBonus = (updated.attackBonus || 0) + 1;
      if (mod.id === 'pungente') updated.attackBonus = (updated.attackBonus || 0) + 1;
      if (mod.id === 'cruel') updated.damageBonus = (updated.damageBonus || 0) + 1;
      if (mod.id === 'atroz') updated.damageBonus = (updated.damageBonus || 0) + 1;
      if (mod.id === 'canalizador_runico') updated.attackBonus = (updated.attackBonus || 0) + 1;
      if (mod.id === 'ajustada') updated.penalty = Math.min(0, (updated.penalty || 0) + 1);
      if (mod.id === 'sob_medida') updated.penalty = Math.min(0, (updated.penalty || 0) + 1);
      if (mod.id === 'reforcada') {
        if (forgeContext.kind === 'armor') updated.rdPassive = (updated.rdPassive || 0) + 1;
        if (forgeContext.kind === 'shield') updated.rdBlock = (updated.rdBlock || 0) + 1;
      }
    } else if (action.type === 'material') {
      const mat = action.matDef;
      updated.material = mat.name;
      if (mat.id === 'adamante') {
        if (forgeContext.kind === 'weapon' && action.stepDamageFn) {
          updated.damage = action.stepDamageFn(updated.damage, 1);
        } else if (forgeContext.kind === 'armor') {
          const rdAdd = updated.category === 'Pesada' ? 3 : updated.category === 'Média' ? 2 : 1;
          updated.rdPassive = (updated.rdPassive || 0) + rdAdd;
        } else if (forgeContext.kind === 'shield') {
          updated.rdBlock = (updated.rdBlock || 0) + 1;
        }
      } else if (mat.id === 'mitral') {
        if (forgeContext.kind === 'armor' || forgeContext.kind === 'shield') {
          updated.weight = Number(((updated.weight || 0) / 2).toFixed(2));
          updated.penalty = Math.min(0, (updated.penalty || 0) + 2);
          if (forgeContext.kind === 'armor' && (updated.category === 'Média' || updated.category === 'Pesada')) {
            updated.defenseBonus = (updated.defenseBonus || 0) + 1;
          }
        }
      }
    }

    if (forgeContext.kind === 'armor') onChangeField('armor', updated);
    if (forgeContext.kind === 'shield') onChangeField('shield', updated);
    if (forgeContext.kind === 'focus') onChangeField('focus', updated);
    if (forgeContext.kind === 'weapon') {
      const nextWeapons = [...(sheet.weapons || [])];
      nextWeapons[forgeContext.weaponIndex] = updated;
      onChangeField('weapons', nextWeapons);
    }
  };

  const handleUseAlchemy = (idx) => {
    const list = [...(sheet.alchemy || [])];
    const item = list[idx];
    if (!item) return;

    if (item.id === 'balsamo') onRollDice('Bálsamo Restaurador (PV)', '2d4+2');
    else if (item.id === 'essencia_mana') onRollDice('Essência de Mana (PM)', '2d6+2');
    else if (item.id === 'tonico_vigor') onRollDice('Tônico de Vigor (PVi)', '2d4+2');
    else if (item.id === 'acido') onRollDice('Ácido (Dano)', '2d6');
    else if (item.id === 'bomba_alquimica') onRollDice('Bomba Alquímica (Área 3m)', '3d6');

    if ((item.qty || 1) <= 1) {
      list.splice(idx, 1);
    } else {
      list[idx] = { ...item, qty: item.qty - 1 };
    }
    onChangeField('alchemy', list);
  };

  const handleAddCustomSupply = () => {
    if (!newItemName.trim()) return;
    const inv = [...(sheet.inventory || [])];
    inv.push({
      id: `item-${Date.now()}`,
      name: newItemName.trim(),
      qty: 1,
      unitWeight: Math.max(0, Number(newItemWeight) || 0),
      notes: '',
    });
    onChangeField('inventory', inv);
    setNewItemName('');
    setNewItemWeight(0.5);
  };

  const loadPct = Math.min(
    100,
    Math.round((calc.equipment.carryCurrentKg / Math.max(1, calc.equipment.carryMaxKg)) * 100)
  );

  return (
    <div className="space-y-5">
      {/* Topo: Saldo Yul, Botão Loja & Barra de Carga */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bc-card p-4 flex flex-wrap items-center justify-between gap-3 border-clover-gold/40">
          <div>
            <div className="text-xs uppercase text-slate-400">Tesouro em Yul</div>
            <div className="text-2xl font-mono font-extrabold text-clover-goldLight flex items-center gap-2 mt-0.5">
              <Coins className="w-6 h-6" />
              {sheet.yul ?? 0} {SYSTEM_INFO.currencySymbol}
            </div>
            <div className="text-[11px] text-slate-400">
              Gastos acumulados: {sheet.yulSpent ?? 0} {SYSTEM_INFO.currencySymbol}
            </div>
          </div>
          <button type="button" onClick={() => setShopOpen(true)} className="bc-btn-gold">
            <ShoppingBag className="w-4 h-4" /> Abrir Loja & Forja
          </button>
        </div>

        <div className="lg:col-span-7 bc-card p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold uppercase text-slate-300 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-clover-emeraldLight" /> Capacidade de Carga (FOR × 10 kg)
            </span>
            <span
              className={`font-mono font-bold ${
                calc.equipment.isOverloaded ? 'text-red-400' : 'text-clover-emeraldLight'
              }`}
            >
              {calc.equipment.carryCurrentKg} / {calc.equipment.carryMaxKg} kg ({calc.equipment.carryStatus})
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-clover-surface border border-clover-border overflow-hidden">
            <div
              className={`h-full transition-all ${
                calc.equipment.isOverloaded ? 'bg-clover-crimson' : 'bg-clover-emerald'
              }`}
              style={{ width: `${loadPct}%` }}
            />
          </div>
          {calc.equipment.isOverloaded && (
            <div className="text-[11px] text-red-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Sobrecarga ativa: -3m no deslocamento e Desvantagem em Atletismo, Acrobacia e Furtividade (exceto Meio-Anão).
            </div>
          )}
        </div>
      </div>

      {/* Armadura, Escudo & Foco Mágico (vinculados em tempo real à Aba 1) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Armadura */}
        <div className="bc-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-clover-goldLight flex items-center gap-1.5">
              <Shield className="w-4 h-4" /> Armadura
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                disabled={!sheet.armor?.category || sheet.armor.category === 'Nenhuma'}
                checked={Boolean(sheet.armor?.equipped)}
                onChange={(e) =>
                  onChangeField('armor', { ...sheet.armor, equipped: e.target.checked })
                }
                className="accent-clover-emerald"
              />
              Equipada
            </label>
          </div>
          <div className="font-bold text-sm text-white">{sheet.armor?.name || 'Nenhuma'}</div>
          <div className="text-xs font-mono text-slate-300">
            Def +{sheet.armor?.defenseBonus || 0} • RD {sheet.armor?.rdPassive || 0} • Pen.{' '}
            {sheet.armor?.penalty || 0} • {sheet.armor?.weight || 0} kg
          </div>
          {(sheet.armor?.mods?.length > 0 || sheet.armor?.material) && (
            <div className="flex flex-wrap gap-1 pt-1">
              {sheet.armor.material && <span className="bc-badge-gold">{sheet.armor.material}</span>}
              {(sheet.armor.mods || []).map((m, i) => (
                <span key={i} className="bc-badge-emerald">{m}</span>
              ))}
            </div>
          )}
        </div>

        {/* Escudo */}
        <div className="bc-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-clover-goldLight flex items-center gap-1.5">
              <Shield className="w-4 h-4" /> Escudo
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                disabled={!sheet.shield?.type || sheet.shield.type === 'Nenhum'}
                checked={Boolean(sheet.shield?.equipped)}
                onChange={(e) =>
                  onChangeField('shield', { ...sheet.shield, equipped: e.target.checked })
                }
                className="accent-clover-emerald"
              />
              Equipado
            </label>
          </div>
          <div className="font-bold text-sm text-white">{sheet.shield?.name || 'Nenhum'}</div>
          <div className="text-xs font-mono text-slate-300">
            Def +{sheet.shield?.defenseBonus || 0} • Bloqueio +{sheet.shield?.rdBlock || 0} • Pen.{' '}
            {sheet.shield?.penalty || 0} • {sheet.shield?.weight || 0} kg
          </div>
          {(sheet.shield?.mods?.length > 0 || sheet.shield?.material) && (
            <div className="flex flex-wrap gap-1 pt-1">
              {sheet.shield.material && <span className="bc-badge-gold">{sheet.shield.material}</span>}
              {(sheet.shield.mods || []).map((m, i) => (
                <span key={i} className="bc-badge-emerald">{m}</span>
              ))}
            </div>
          )}
        </div>

        {/* Foco Mágico */}
        <div className="bc-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-clover-emeraldLight flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Foco / Item Mágico
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                disabled={!sheet.focus?.name}
                checked={Boolean(sheet.focus?.equipped)}
                onChange={(e) =>
                  onChangeField('focus', { ...sheet.focus, equipped: e.target.checked })
                }
                className="accent-clover-emerald"
              />
              Equipado
            </label>
          </div>
          <div className="font-bold text-sm text-white">{sheet.focus?.name || 'Nenhum'}</div>
          <div className="text-xs font-mono text-slate-300">
            Atq Mág +{sheet.focus?.attackBonus || 0} • CD +{sheet.focus?.cdBonus || 0} • Conc. +
            {sheet.focus?.concBonus || 0} • {sheet.focus?.weight || 0} kg
          </div>
          {(sheet.focus?.mods?.length > 0 || sheet.focus?.material) && (
            <div className="flex flex-wrap gap-1 pt-1">
              {sheet.focus.material && <span className="bc-badge-gold">{sheet.focus.material}</span>}
              {(sheet.focus.mods || []).map((m, i) => (
                <span key={i} className="bc-badge-emerald">{m}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Armas */}
      <div className="bc-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
            <Swords className="w-4 h-4" /> Arsenal de Armas ({calc.equipment.weapons.length})
          </h4>
          <button type="button" onClick={() => setShopOpen(true)} className="bc-btn-ghost text-xs py-1">
            + Comprar / Forjar Arma
          </button>
        </div>

        {calc.equipment.weapons.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhuma arma no inventário.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {calc.equipment.weapons.map((w, idx) => (
              <div
                key={w.id || idx}
                className="bg-clover-surface border border-clover-border rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm text-white flex items-center gap-1.5 flex-wrap">
                    <span>{w.name}</span>
                    {w.material && <span className="bc-badge-gold text-[10px]">{w.material}</span>}
                    {(w.mods || []).map((m, mi) => (
                      <span key={mi} className="bc-badge-emerald text-[10px]">{m}</span>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {w.attr} • {w.weight} kg • {w.props}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRollD20(`${w.name} (Ataque)`, w.attackBonus)}
                    className="bc-btn-ghost text-xs py-1 px-2 font-mono"
                  >
                    <Dices className="w-3 h-3" /> {w.attackFormula}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRollDice(`${w.name} (Dano)`, w.damageFormula)}
                    className="bc-btn-gold text-xs py-1 px-2 font-mono"
                  >
                    {w.damageFormula}
                  </button>
                  <button
                    type="button"
                    title="Remover arma"
                    onClick={() => {
                      const next = (sheet.weapons || []).filter((_, i) => i !== idx);
                      onChangeField('weapons', next);
                    }}
                    className="bc-btn-ghost p-1.5 hover:border-clover-crimson hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Alquimia & Mochila */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bc-card p-4 space-y-3">
          <h4 className="font-display text-sm font-bold text-clover-emeraldLight uppercase flex items-center gap-1.5">
            <FlaskConical className="w-4 h-4" /> Alquimia de Campo
          </h4>
          {(sheet.alchemy || []).length === 0 ? (
            <p className="text-xs text-slate-500">
              Nenhum frasco alquímico. Compre Bálsamos, Essências de Mana ou Bombas na Loja.
            </p>
          ) : (
            <div className="space-y-2">
              {(sheet.alchemy || []).map((al, idx) => (
                <div
                  key={al.id || idx}
                  className="bg-clover-surface border border-clover-border rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">
                      {al.name} <span className="font-mono text-clover-goldLight">×{al.qty}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">{al.effect}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseAlchemy(idx)}
                    className="bc-btn-emerald text-xs py-1 px-2.5 shrink-0"
                  >
                    Usar (-1)
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bc-card p-4 space-y-3">
          <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
            <Package className="w-4 h-4" /> Mochila & Suprimentos
          </h4>

          <div className="flex gap-2">
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Adicionar item livre (ex.: Relíquia, Carta)..."
              className="bc-input flex-1 text-xs py-1.5"
            />
            <input
              type="number"
              step="0.5"
              min={0}
              value={newItemWeight}
              onChange={(e) => setNewItemWeight(e.target.value)}
              title="Peso em kg"
              className="bc-input w-20 text-xs py-1.5 font-mono text-center"
            />
            <button type="button" onClick={handleAddCustomSupply} className="bc-btn-ghost text-xs py-1.5">
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {(sheet.inventory || []).length === 0 ? (
            <p className="text-xs text-slate-500">Mochila vazia.</p>
          ) : (
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {(sheet.inventory || []).map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="bg-clover-surface border border-clover-border rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{item.name}</span>
                    <span className="text-slate-400 font-mono ml-2">
                      ×{item.qty} ({Number((item.qty * item.unitWeight).toFixed(2))} kg)
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...sheet.inventory];
                        next[idx] = { ...item, qty: item.qty + 1 };
                        onChangeField('inventory', next);
                      }}
                      className="bc-btn-ghost px-2 py-0.5 text-xs"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...sheet.inventory];
                        if (item.qty <= 1) next.splice(idx, 1);
                        else next[idx] = { ...item, qty: item.qty - 1 };
                        onChangeField('inventory', next);
                      }}
                      className="bc-btn-ghost px-2 py-0.5 text-xs hover:text-red-400"
                    >
                      -
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {shopOpen && (
        <YulShopModal
          sheet={sheet}
          calc={calc}
          onPurchase={handlePurchase}
          onForgeItem={handleForgeItem}
          onClose={() => setShopOpen(false)}
        />
      )}
    </div>
  );
}
