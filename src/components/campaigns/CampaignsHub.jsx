import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  KeyRound,
  LogIn,
  LogOut,
  Map,
  Plus,
  Shield,
  Swords,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createCampaign,
  deleteCampaign,
  isUserCampaignGm,
  isUserCampaignStaff,
  joinCampaignByCode,
  leaveCampaign,
} from '../../services/campaignService';

export default function CampaignsHub({
  user,
  campaigns,
  loading,
  error,
  onLogin,
  onOpenCampaign,
}) {
  const [filterTab, setFilterTab] = useState('todas'); // todas | mestre | jogador
  const [createOpen, setCreateOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState({ type: '', text: '' });
  const [copiedId, setCopiedId] = useState('');

  // Form criar mesa
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newBannerUrl, setNewBannerUrl] = useState('');
  const [newMode, setNewMode] = useState('guild'); // standard | guild
  const [optRules, setOptRules] = useState({
    allowAntimagia: false,
    allowRareGrimoires: false,
    allowDefects: true,
    allowFutureRoll1d100: false,
  });
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      const staff = isUserCampaignStaff(c, user);
      if (filterTab === 'mestre') return staff;
      if (filterTab === 'jogador') return !staff;
      return true;
    });
  }, [campaigns, filterTab, user]);

  const notify = (type, text) => {
    setActionFeedback({ type, text });
    setTimeout(() => setActionFeedback({ type: '', text: '' }), 4500);
  };

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      notify('error', `Copie manualmente o código: ${text}`);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setJoinLoading(true);
    try {
      const res = await joinCampaignByCode(user, joinCodeInput);
      setJoinCodeInput('');
      notify(
        'ok',
        `Você entrou na mesa "${res.title}" como ${
          res.role === 'co_gm' ? 'Co-Mestre' : res.role === 'gm' ? 'Mestre' : 'Jogador'
        }!`
      );
      onOpenCampaign(res.campaignId, 'sheets');
    } catch (err) {
      notify('error', err?.message || 'Não foi possível entrar na mesa.');
    } finally {
      setJoinLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const newId = await createCampaign(user, {
        title: newTitle,
        description: newDesc,
        bannerUrl: newBannerUrl,
        mode: newMode,
        optionalRules: optRules,
      });
      setCreateOpen(false);
      setNewTitle('');
      setNewDesc('');
      setNewBannerUrl('');
      onOpenCampaign(newId, 'sheets');
    } catch (err) {
      notify('error', err?.message || 'Erro ao criar campanha.');
    } finally {
      setCreating(false);
    }
  };

  if (!user) {
    return (
      <section className="bc-card p-10 text-center space-y-4 border-clover-gold/30">
        <Swords className="w-12 h-12 text-clover-emeraldLight mx-auto" />
        <h2 className="font-display text-2xl font-bold text-white">
          Hub de Mesas & Guilda de Cavaleiros Mágicos
        </h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Faça login com Google para criar mesas como Mestre, convidar jogadores com códigos{' '}
          <code className="text-clover-goldLight">BC-XXXXXX</code> e gerir missões com XP, Yul e Estrelas.
        </p>
        <button type="button" onClick={onLogin} className="bc-btn-gold mx-auto">
          <LogIn className="w-4 h-4" /> Entrar com Google
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Entrada por Código */}
      <div className="bc-card p-5 border-clover-gold/30 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="bc-badge-emerald">Hub da Guilda • Códigos BC-XXXXXX</span>
            <h2 className="font-display text-2xl font-bold text-white mt-1">
              Mesas & Campanhas ({campaigns.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form onSubmit={handleJoin} className="flex items-center gap-2">
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Código BC-XXXXXX"
                  className="bc-input pl-8 py-2 text-xs font-mono uppercase w-44 sm:w-52"
                />
              </div>
              <button
                type="submit"
                disabled={joinLoading || !joinCodeInput.trim()}
                className="bc-btn-emerald text-xs py-2"
              >
                {joinLoading ? 'A entrar...' : 'Entrar'}
              </button>
            </form>

            <button type="button" onClick={() => setCreateOpen(true)} className="bc-btn-gold text-xs py-2">
              <Plus className="w-4 h-4" /> Criar Nova Mesa
            </button>
          </div>
        </div>

        {/* Filtros: Todas / Sou Mestre / Sou Jogador */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-clover-border pt-3">
          {[
            { id: 'todas', label: `Todas (${campaigns.length})` },
            {
              id: 'mestre',
              label: `Sou Mestre (${campaigns.filter((c) => isUserCampaignStaff(c, user)).length})`,
            },
            {
              id: 'jogador',
              label: `Sou Jogador (${campaigns.filter((c) => !isUserCampaignStaff(c, user)).length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                filterTab === t.id
                  ? 'bg-clover-gold text-clover-obsidian'
                  : 'bg-clover-surface border border-clover-border text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {(error || actionFeedback.text) && (
        <div
          className={`bc-card p-3.5 text-xs flex items-center gap-2 ${
            error || actionFeedback.type === 'error'
              ? 'border-clover-crimson/60 bg-clover-crimson/10 text-red-200'
              : 'border-clover-emerald/50 bg-clover-emerald/10 text-clover-emeraldLight'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error || actionFeedback.text}</span>
        </div>
      )}

      {/* Grid de Cards de Campanha */}
      {loading ? (
        <div className="bc-card p-10 text-center text-sm text-slate-400">
          Carregando suas mesas da guilda...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bc-card p-10 text-center space-y-3">
          <Swords className="w-10 h-10 text-slate-500 mx-auto" />
          <div className="font-display text-lg font-bold text-slate-200">
            Nenhuma mesa encontrada neste filtro
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Crie sua primeira mesa como Mestre ou cole um código <code className="text-clover-goldLight">BC-XXXXXX</code> recebido de um amigo para entrar como Jogador ou Co-Mestre.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((c) => {
            const isGm = isUserCampaignGm(c, user);
            const isStaff = isUserCampaignStaff(c, user);
            const memberCount = (c.memberIds || []).length;
            const profiles = c.memberProfiles || {};
            const gmName = profiles[c.gmId]?.name || 'Mestre';
            const coGmNames = (c.coGmIds || [])
              .map((cid) => profiles[cid]?.name)
              .filter(Boolean);

            return (
              <div
                key={c.id}
                className="bc-card overflow-hidden flex flex-col justify-between hover:border-clover-gold/50 transition"
              >
                <div>
                  {/* Banner */}
                  <div
                    className="h-28 relative bg-gradient-to-br from-clover-surface via-clover-elevated to-clover-obsidian border-b border-clover-border overflow-hidden"
                    style={
                      c.bannerUrl
                        ? {
                            backgroundImage: `linear-gradient(to top, rgba(9,11,14,0.9), rgba(9,11,14,0.25)), url(${c.bannerUrl})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                          }
                        : undefined
                    }
                  >
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span
                        className={
                          c.mode === 'guild' ? 'bc-badge-gold' : 'bc-badge-emerald'
                        }
                      >
                        {c.mode === 'guild' ? 'Guilda Oficial' : 'Livro Base v2.1'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/70 text-slate-200 border border-clover-border">
                        {isGm ? 'Mestre' : isStaff ? 'Co-Mestre' : 'Jogador'}
                      </span>
                    </div>
                  </div>

                  {/* Corpo do Card */}
                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-display font-bold text-lg text-white truncate">
                        {c.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-0.5 min-h-[32px]">
                        {c.description || 'Campanha oficial de BLACK CLOVER RPG S.'}
                      </p>
                    </div>

                    <div className="text-[11px] text-slate-300 space-y-1 bg-clover-surface border border-clover-border rounded-lg p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-clover-goldLight">
                          <Crown className="w-3.5 h-3.5" /> {gmName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-400 font-mono">
                          <Users className="w-3.5 h-3.5" /> {memberCount}
                        </span>
                      </div>
                      {coGmNames.length > 0 && (
                        <div className="text-[10px] text-clover-emeraldLight truncate">
                          Co-Mestres: {coGmNames.join(', ')}
                        </div>
                      )}
                    </div>

                    {/* Códigos copiáveis */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(`${c.id}-p`, c.joinCode)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-clover-surface border border-clover-border hover:border-clover-gold text-[11px] font-mono text-slate-200"
                        title="Copiar código para Jogadores"
                      >
                        {copiedId === `${c.id}-p` ? (
                          <Check className="w-3 h-3 text-clover-emeraldLight" />
                        ) : (
                          <Copy className="w-3 h-3 text-clover-goldLight" />
                        )}
                        {c.joinCode}
                      </button>

                      {isStaff && c.coGmCode && (
                        <button
                          type="button"
                          onClick={() => handleCopy(`${c.id}-gm`, c.coGmCode)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-clover-gold/10 border border-clover-gold/30 hover:border-clover-gold text-[11px] font-mono text-clover-goldLight"
                          title="Copiar código secreto de Co-Mestre"
                        >
                          {copiedId === `${c.id}-gm` ? (
                            <Check className="w-3 h-3 text-clover-emeraldLight" />
                          ) : (
                            <Shield className="w-3 h-3" />
                          )}
                          Co-GM
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Ações Rápidas */}
                <div className="px-4 pb-4 pt-2 flex items-center gap-2 border-t border-clover-border/60">
                  <button
                    type="button"
                    onClick={() => onOpenCampaign(c.id, 'sheets')}
                    className="bc-btn-gold text-xs py-1.5 flex-1"
                  >
                    Abrir Mesa
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCampaign(c.id, 'vtt')}
                    className="bc-btn-ghost text-xs py-1.5"
                    title="Ir direto para o Log & Tabuleiro VTT"
                  >
                    <Map className="w-3.5 h-3.5 text-clover-emeraldLight" /> VTT
                  </button>
                  {isGm ? (
                    <button
                      type="button"
                      title="Excluir mesa permanentemente"
                      onClick={async () => {
                        if (!window.confirm(`Excluir permanentemente a mesa "${c.title}"?`)) return;
                        try {
                          await deleteCampaign(c.id);
                          notify('ok', 'Mesa excluída.');
                        } catch (err) {
                          notify('error', err?.message || 'Erro ao excluir mesa.');
                        }
                      }}
                      className="bc-btn-ghost p-1.5 hover:border-clover-crimson hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      title="Sair desta mesa"
                      onClick={async () => {
                        if (!window.confirm(`Sair da mesa "${c.title}"?`)) return;
                        try {
                          await leaveCampaign(c.id, user.uid);
                          notify('ok', 'Você saiu da mesa.');
                        } catch (err) {
                          notify(
                            'error',
                            err?.message ||
                              'Atualize o firestore.rules no Console do Firebase para habilitar saída de jogador.'
                          );
                        }
                      }}
                      className="bc-btn-ghost p-1.5 hover:border-clover-crimson hover:text-red-400"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Criar Nova Mesa */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateSubmit}
            className="bc-card w-full max-w-xl border-clover-gold/50 overflow-hidden"
          >
            <div className="bg-clover-surface border-b border-clover-border px-5 py-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-clover-goldLight">
                Criar Nova Mesa de BLACK CLOVER RPG S
              </h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="bc-btn-ghost p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Título da Campanha *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex.: Os Sem-Estrela — Esquadrão Clover"
                  className="bc-input w-full"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Descrição / Sinopse</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Breve gancho da campanha, dia das sessões ou regras da casa..."
                  className="bc-input w-full"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Modo da Mesa</label>
                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value)}
                    className="bc-input w-full"
                  >
                    <option value="guild">Guilda Oficial de Esquadrões (Placar de Estrelas)</option>
                    <option value="standard">Campanha Padrão (Livro Base v2.1)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Banner URL Externa (opcional)
                  </label>
                  <input
                    type="url"
                    value={newBannerUrl}
                    onChange={(e) => setNewBannerUrl(e.target.value)}
                    placeholder="https://... (imagem leve)"
                    className="bc-input w-full"
                  />
                </div>
              </div>

              <div className="bg-clover-surface border border-clover-border rounded-xl p-3.5 space-y-2">
                <div className="font-bold uppercase text-clover-goldLight text-[11px]">
                  Regras Opcionais Autorizadas nesta Mesa (herdadas pelo Wizard)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRules.allowRareGrimoires}
                      onChange={(e) =>
                        setOptRules((p) => ({ ...p, allowRareGrimoires: e.target.checked }))
                      }
                      className="accent-clover-gold"
                    />
                    Grimórios Raros (4/5 Folhas, Duplo)
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRules.allowAntimagia}
                      onChange={(e) =>
                        setOptRules((p) => ({ ...p, allowAntimagia: e.target.checked }))
                      }
                      className="accent-clover-crimson"
                    />
                    Caminho da Antimagia
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRules.allowDefects}
                      onChange={(e) =>
                        setOptRules((p) => ({ ...p, allowDefects: e.target.checked }))
                      }
                      className="accent-clover-emerald"
                    />
                    Defeitos na Criação
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optRules.allowFutureRoll1d100}
                      onChange={(e) =>
                        setOptRules((p) => ({ ...p, allowFutureRoll1d100: e.target.checked }))
                      }
                      className="accent-clover-gold"
                    />
                    Futuro por Rolagem (1d100)
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-clover-surface border-t border-clover-border px-5 py-3.5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="bc-btn-ghost text-xs"
              >
                Cancelar
              </button>
              <button type="submit" disabled={creating} className="bc-btn-gold text-xs px-5">
                {creating ? 'A criar mesa...' : 'Criar Mesa e Gerar Códigos BC'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
