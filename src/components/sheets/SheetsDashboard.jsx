import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  Eye,
  LogIn,
  Plus,
  ScrollText,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { calculateSheet } from '../../engine/sheetCalculator';
import { SYSTEM_INFO } from '../../data/rulesBase';

export default function SheetsDashboard({
  user,
  sheets,
  loading,
  error,
  onLogin,
  onStartWizard,
  onOpenSheet,
  onDuplicateSheet,
  onDeleteSheet,
  onExportSheet,
  onImportSheetFile,
}) {
  const [search, setSearch] = useState('');
  const [importError, setImportError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const fileInputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sheets;
    return sheets.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.magicAffinityPrimary || '').toLowerCase().includes(q)
    );
  }, [sheets, search]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    try {
      const text = await file.text();
      await onImportSheetFile(text);
    } catch (err) {
      setImportError(err?.message || 'Erro ao importar arquivo JSON.');
    }
  };

  if (!user) {
    return (
      <section className="bc-card p-10 text-center space-y-4 border-clover-gold/30">
        <ScrollText className="w-12 h-12 text-clover-gold mx-auto" />
        <h2 className="font-display text-2xl font-bold text-white">
          Acesse seu Grimório na Nuvem
        </h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Faça login com sua conta Google para criar fichas pelo Wizard de 6 Passos, sincronizar automaticamente no Firestore e exportar backups em JSON.
        </p>
        <button type="button" onClick={onLogin} className="bc-btn-gold mx-auto">
          <LogIn className="w-4 h-4" /> Entrar com Google
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra de Ações */}
      <div className="bc-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-clover-gold/30">
        <div>
          <span className="bc-badge-gold">Grimório Pessoal • Firestore Real-Time</span>
          <h2 className="font-display text-2xl font-bold text-white mt-1">
            Minhas Fichas ({sheets.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bc-btn-ghost text-xs sm:text-sm"
          >
            <Upload className="w-4 h-4" /> Importar JSON
          </button>
          <button type="button" onClick={onStartWizard} className="bc-btn-gold text-xs sm:text-sm">
            <Plus className="w-4 h-4" /> Nova Ficha (Wizard)
          </button>
        </div>
      </div>

      {(error || importError) && (
        <div className="bc-card border-clover-crimson/60 bg-clover-crimson/10 p-4 text-sm text-red-200 flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-clover-crimson shrink-0" />
          <span>{error || importError}</span>
        </div>
      )}

      {/* Busca */}
      {sheets.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar ficha por nome ou afinidade mágica..."
            className="bc-input w-full pl-9"
          />
        </div>
      )}

      {/* Listagem */}
      {loading ? (
        <div className="bc-card p-10 text-center text-sm text-slate-400">
          Carregando suas fichas da nuvem...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bc-card p-10 text-center space-y-3">
          <ScrollText className="w-10 h-10 text-slate-500 mx-auto" />
          <div className="font-display text-lg font-bold text-slate-200">
            {sheets.length === 0 ? 'Nenhuma ficha criada ainda' : 'Nenhuma ficha encontrada nessa busca'}
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Use o Wizard Guiado de 6 Passos para montar seu primeiro Cavaleiro Mágico com todos os cálculos oficiais do Livro v2.1.
          </p>
          {sheets.length === 0 && (
            <button type="button" onClick={onStartWizard} className="bc-btn-emerald mx-auto mt-2">
              <Plus className="w-4 h-4" /> Criar Minha Primeira Ficha
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sheet) => {
            const calc = calculateSheet(sheet);
            const isDeleting = deletingId === sheet.id;
            return (
              <div
                key={sheet.id}
                className="bc-card p-5 flex flex-col justify-between gap-4 hover:border-clover-gold/50 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: calc.squad.color }}
                        />
                        <h3 className="font-display font-bold text-lg text-white truncate">
                          {sheet.name}
                        </h3>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 truncate">
                        {calc.style.name} • {calc.future.name} • {calc.ancestry.name}
                      </div>
                    </div>
                    <span className="bc-badge-gold shrink-0">Nv {calc.level}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-clover-surface border border-clover-border text-slate-300">
                      {calc.squad.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        calc.antimagia
                          ? 'bg-clover-crimson/15 border-clover-crimson/40 text-red-300'
                          : 'bg-clover-emerald/15 border-clover-emerald/30 text-clover-emeraldLight'
                      }`}
                    >
                      {calc.antimagia
                        ? 'Antimagia'
                        : sheet.magicAffinityPrimary || calc.grimoire.name}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center bg-clover-surface border border-clover-border rounded-lg p-2.5">
                    <div>
                      <div className="text-[10px] text-slate-400">PV</div>
                      <div className="font-mono font-bold text-sm text-red-400">
                        {sheet.pvCurrent ?? calc.resources.pvMax}/{calc.resources.pvMax}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">{calc.resources.resourceLabel}</div>
                      <div className="font-mono font-bold text-sm text-clover-emeraldLight">
                        {(calc.antimagia ? sheet.pviCurrent : sheet.pmCurrent) ?? calc.resources.resourceMax}/
                        {calc.resources.resourceMax}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">DEF</div>
                      <div className="font-mono font-bold text-sm text-white">
                        {calc.combat.defensePassive}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">PCM</div>
                      <div className="font-mono font-bold text-sm text-clover-goldLight">
                        {calc.grimoireStats.pcmBankTotal}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-clover-border">
                  <button
                    type="button"
                    onClick={() => onOpenSheet(sheet)}
                    className="bc-btn-gold text-xs py-1.5 flex-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Abrir Ficha
                  </button>
                  <button
                    type="button"
                    title="Exportar JSON"
                    onClick={() => onExportSheet(sheet)}
                    className="bc-btn-ghost p-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Duplicar ficha"
                    onClick={() => onDuplicateSheet(sheet)}
                    className="bc-btn-ghost p-2"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Excluir ficha"
                    disabled={isDeleting}
                    onClick={async () => {
                      if (!window.confirm(`Excluir permanentemente a ficha "${sheet.name}"?`)) return;
                      setDeletingId(sheet.id);
                      try {
                        await onDeleteSheet(sheet.id);
                      } finally {
                        setDeletingId(null);
                      }
                    }}
                    className="bc-btn-ghost p-2 hover:border-clover-crimson hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
