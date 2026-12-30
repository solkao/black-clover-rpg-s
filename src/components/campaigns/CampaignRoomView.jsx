import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Check,
  Coins,
  Copy,
  Crown,
  Dices,
  Edit3,
  Eye,
  Import,
  Lock,
  Map,
  Plus,
  Save,
  ScrollText,
  Settings,
  Shield,
  Star,
  Swords,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SQUADS, SYSTEM_INFO } from '../../data/rulesBase';
import { calculateSheet, formatSigned } from '../../engine/sheetCalculator';
import { exportSheetToJson } from '../../services/sheetService';
import {
  createCampaignSheet,
  deleteCampaignSheet,
  emitCampaignRoll,
  isUserCampaignGm,
  isUserCampaignStaff,
  subscribeCampaignRolls,
  subscribeCampaignSheets,
  updateCampaignMetadata,
  updateCampaignSheet,
} from '../../services/campaignService';
import {
  deliverNewMission,
  rollbackAndDeleteMission,
  updateMissionWithDelta,
} from '../../services/missionService';
import { rollD20Test, rollDiceExpression } from '../../lib/diceRoller';
import SheetWizard from '../wizard/SheetWizard';
import SheetFullView from '../sheets/SheetFullView';
import MissionControlModal from './MissionControlModal';

const ROOM_TABS = [
  { id: 'sheets', label: 'Fichas da Mesa', icon: ScrollText },
  { id: 'missions', label: 'Controle de Missões', icon: Award },
  { id: 'guild', label: 'Esquadrões & Config', icon: Users },
  { id: 'vtt', label: 'Log de Dados & VTT', icon: Map },
];

export default function CampaignRoomView({
  campaign,
  user,
  personalSheets = [],
  initialTab = 'sheets',
  onBack,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [campaignSheets, setCampaignSheets] = useState([]);
  const [campaignRolls, setCampaignRolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roomError, setRoomError] = useState('');
  const [notice, setNotice] = useState('');

  // Sub-estados de Ficha / Wizard / Importação
  const [wizardOpen, setWizardOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedSheetId, setSelectedSheetId] = useState(null);

  // Sub-estados de Missões
  const [missionModalOpen, setMissionModalOpen] = useState(false);
  const [editingMission, setEditingMission] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  // Sub-estados de Config da Mesa (GM/Co-GM)
  const [cfgTitle, setCfgTitle] = useState(campaign.title || '');
  const [cfgDesc, setCfgDesc] = useState(campaign.description || '');
  const [cfgBanner, setCfgBanner] = useState(campaign.bannerUrl || '');
  const [cfgMode, setCfgMode] = useState(campaign.mode || 'guild');
  const [cfgRules, setCfgRules] = useState(campaign.optionalRules || {});
  const [cfgCoGmEmailInput, setCfgCoGmEmailInput] = useState('');
  const [cfgCoGmEmails, setCfgCoGmEmails] = useState(campaign.coGmEmails || []);
  const [cfgSaving, setCfgSaving] = useState(false);

  const isGm = isUserCampaignGm(campaign, user);
  const isStaff = isUserCampaignStaff(campaign, user);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, campaign.id]);

  // Sincroniza formulário de config quando o doc da campanha atualiza
  useEffect(() => {
    setCfgTitle(campaign.title || '');
    setCfgDesc(campaign.description || '');
    setCfgBanner(campaign.bannerUrl || '');
    setCfgMode(campaign.mode || 'guild');
    setCfgRules(campaign.optionalRules || {});
    setCfgCoGmEmails(campaign.coGmEmails || []);
  }, [campaign]);

  // Listeners únicos por campanha com unsubscribe garantido no unmount
  useEffect(() => {
    if (!campaign?.id) return undefined;
    setLoading(true);
    setRoomError('');

    const unsubSheets = subscribeCampaignSheets(
      campaign.id,
      (list) => {
        setCampaignSheets(list);
        setLoading(false);
      },
      (err) => {
        setRoomError(err?.message || 'Erro ao sincronizar fichas da mesa.');
        setLoading(false);
      }
    );

    const unsubRolls = subscribeCampaignRolls(
      campaign.id,
      (list) => {
        setCampaignRolls(list);
      },
      (err) => {
        setRoomError(err?.message || 'Erro ao sincronizar missões e rolagens.');
      }
    );

    return () => {
      unsubSheets();
      unsubRolls();
    };
  }, [campaign?.id]);

  const missions = useMemo(
    () => campaignRolls.filter((r) => r.type === 'campaign_mission'),
    [campaignRolls]
  );

  const diceLogs = useMemo(
    () => campaignRolls.filter((r) => r.type === 'dice_roll').slice(0, 40),
    [campaignRolls]
  );

  const openSheet = useMemo(
    () => campaignSheets.find((s) => s.id === selectedSheetId) || null,
    [campaignSheets, selectedSheetId]
  );

  // Placar automático de Estrelas por Esquadrão (baseado nas fichas da mesa)
  const squadScoreboard = useMemo(() => {
    const map = {};
    campaignSheets.forEach((sh) => {
      const sqId = sh.squadId || 'sem_esquadrao';
      if (!map[sqId]) {
        const def = SQUADS.find((s) => s.id === sqId) || SQUADS[SQUADS.length - 1];
        map[sqId] = {
          id: sqId,
          name: def.name,
          color: def.color,
          gold: 0,
          black: 0,
          balance: 0,
          members: 0,
        };
      }
      const g = Number(sh.starsGold || 0);
      const b = Number(sh.starsBlack || 0);
      map[sqId].gold += g;
      map[sqId].black += b;
      map[sqId].balance += g - b;
      map[sqId].members += 1;
    });
    return Object.values(map).sort((a, b) => b.balance - a.balance || b.gold - a.gold);
  }, [campaignSheets]);

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleCopyCode = async (key, code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      flashNotice(`Código: ${code}`);
    }
  };

  const handleCreateWizardComplete = async (sheetData) => {
    const newId = await createCampaignSheet(campaign.id, user, sheetData, {
      isGmOrCoGm: isStaff,
    });
    setWizardOpen(false);
    setSelectedSheetId(newId);
    flashNotice('Ficha vinculada à mesa com sucesso!');
  };

  const handleImportPersonalSheet = async (personalSheet) => {
    setRoomError('');
    try {
      const newId = await createCampaignSheet(campaign.id, user, personalSheet, {
        isGmOrCoGm: isStaff,
      });
      setImportModalOpen(false);
      setSelectedSheetId(newId);
      flashNotice(
        isStaff
          ? `Ficha "${personalSheet.name}" importada para a mesa.`
          : `Ficha "${personalSheet.name}" vinculada à mesa (Nível 1 / XP e Estrelas zerados pela trava anti-trapaça).`
      );
    } catch (err) {
      setRoomError(err?.message || 'Erro ao vincular ficha pessoal.');
    }
  };

  const handlePatchCampaignSheet = useCallback(
    async (sheetId, patch) => {
      try {
        await updateCampaignSheet(campaign.id, sheetId, patch);
      } catch (err) {
        setRoomError(
          err?.code === 'permission-denied'
            ? 'Alteração bloqueada pela regra anti-trapaça do Firestore.'
            : err?.message || 'Erro ao salvar ficha da mesa.'
        );
      }
    },
    [campaign.id]
  );

  const handleEmitRoll = useCallback(
    async (rollResult) => {
      try {
        await emitCampaignRoll(
          campaign.id,
          user,
          openSheet?.name || user?.displayName || 'Mestre',
          rollResult
        );
      } catch (err) {
        console.error('Erro ao registrar rolagem na mesa:', err);
      }
    },
    [campaign.id, user, openSheet?.name]
  );

  const handleSaveMission = async (payload) => {
    if (editingMission) {
      await updateMissionWithDelta(campaign.id, editingMission, payload, campaignSheets);
      flashNotice(`Missão "${payload.title}" atualizada com cálculo automático de Delta!`);
    } else {
      await deliverNewMission(campaign.id, user, payload, campaignSheets);
      flashNotice(`Missão "${payload.title}" entregue em tempo real nas fichas selecionadas!`);
    }
    setMissionModalOpen(false);
    setEditingMission(null);
  };

  const handleDeleteMission = async (mission) => {
    const count = (mission.participantSheetIds || []).length;
    const confirmed = window.confirm(
      `Excluir a missão "${mission.title}"?

Isso fará ROLLBACK automático estornando exatamente o XP, Yul e Estrelas entregues em ${count} ficha(s) e removendo a entrada do Diário.`
    );
    if (!confirmed) return;
    setRoomError('');
    try {
      await rollbackAndDeleteMission(campaign.id, mission, campaignSheets);
      flashNotice(`Missão "${mission.title}" excluída e recompensas estornadas (Rollback concluído).`);
    } catch (err) {
      setRoomError(err?.message || 'Erro ao executar rollback da missão.');
    }
  };

  const handleSaveCampaignConfig = async (e) => {
    e.preventDefault();
    setCfgSaving(true);
    setRoomError('');
    try {
      await updateCampaignMetadata(campaign.id, {
        title: cfgTitle.trim() || campaign.title,
        description: cfgDesc.trim(),
        bannerUrl: cfgBanner.trim(),
        mode: cfgMode,
        optionalRules: cfgRules,
        coGmEmails: cfgCoGmEmails,
      });
      flashNotice('Configurações da mesa atualizadas.');
    } catch (err) {
      setRoomError(err?.message || 'Erro ao atualizar configurações da mesa.');
    } finally {
      setCfgSaving(false);
    }
  };

  // Se estiver no Wizard dentro da mesa
  if (wizardOpen) {
    return (
      <SheetWizard
        user={user}
        campaignId={campaign.id}
        campaignRules={{
          ...(campaign.optionalRules || {}),
          forceLevel1: !isStaff,
        }}
        onCancel={() => setWizardOpen(false)}
        onComplete={handleCreateWizardComplete}
      />
    );
  }

  // Se estiver visualizando/editando uma Ficha da mesa (com trava anti-trapaça ativa para jogadores!)
  if (openSheet) {
    return (
      <SheetFullView
        sheet={openSheet}
        isCampaignSheet={true}
        isGm={isStaff}
        onBack={() => setSelectedSheetId(null)}
        onPatchSheet={handlePatchCampaignSheet}
        onExportSheet={exportSheetToJson}
        onRollEmit={handleEmitRoll}
      />
    );
  }

  const memberProfiles = campaign.memberProfiles || {};

  return (
    <div className="space-y-5">
      {/* Cabeçalho da Mesa */}
      <div className="bc-card overflow-hidden border-clover-gold/40">
        <div
          className="p-5 bg-gradient-to-r from-clover-surface via-clover-card to-clover-surface"
          style={
            campaign.bannerUrl
              ? {
                  backgroundImage: `linear-gradient(to right, rgba(9,11,14,0.92), rgba(9,11,14,0.72)), url(${campaign.bannerUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
          }
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={onBack}
                className="bc-btn-ghost p-2 mt-0.5 shrink-0"
                title="Voltar ao Hub de Mesas"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={campaign.mode === 'guild' ? 'bc-badge-gold' : 'bc-badge-emerald'}>
                    {campaign.mode === 'guild' ? 'Guilda Oficial' : 'Livro Base v2.1'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-clover-elevated border border-clover-border text-slate-200">
                    {isGm ? 'Mestre (Criador)' : isStaff ? 'Co-Mestre' : 'Jogador'}
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  {campaign.title}
                </h2>
                {campaign.description && (
                  <p className="text-xs text-slate-300 mt-1 max-w-2xl">{campaign.description}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyCode('player', campaign.joinCode)}
                className="bc-btn-ghost text-xs font-mono"
              >
                {copiedKey === 'player' ? (
                  <Check className="w-3.5 h-3.5 text-clover-emeraldLight" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-clover-goldLight" />
                )}
                Jogador: {campaign.joinCode}
              </button>

              {isStaff && campaign.coGmCode && (
                <button
                  type="button"
                  onClick={() => handleCopyCode('cogm', campaign.coGmCode)}
                  className="bc-btn-ghost text-xs font-mono border-clover-gold/40 text-clover-goldLight"
                >
                  {copiedKey === 'cogm' ? (
                    <Check className="w-3.5 h-3.5 text-clover-emeraldLight" />
                  ) : (
                    <Shield className="w-3.5 h-3.5" />
                  )}
                  Co-GM: {campaign.coGmCode}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sub-abas da Mesa */}
        <div className="bg-clover-surface border-t border-clover-border px-4 py-2.5 flex flex-wrap gap-1.5">
          {ROOM_TABS.map((t) => {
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
                    : 'bg-clover-card border border-clover-border text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
                {t.id === 'sheets' && (
                  <span className="font-mono text-[11px] opacity-80">({campaignSheets.length})</span>
                )}
                {t.id === 'missions' && (
                  <span className="font-mono text-[11px] opacity-80">({missions.length})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {roomError && (
        <div className="bc-card border-clover-crimson/60 bg-clover-crimson/10 p-3.5 text-xs text-red-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-clover-crimson shrink-0" />
          <span>{roomError}</span>
        </div>
      )}

      {notice && (
        <div className="bc-card border-clover-emerald/50 bg-clover-emerald/10 p-3.5 text-xs text-clover-emeraldLight flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* ==================== ABA 1: FICHAS DA MESA ==================== */}
      {activeTab === 'sheets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              {isStaff ? (
                <span>
                  Como <strong className="text-clover-goldLight">Mestre/Co-Mestre</strong>, você pode inspecionar e ajustar qualquer ficha da mesa.
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-clover-goldLight" />
                  Proteção anti-trapaça ativa: XP, Nível, Estrelas e Diário são geridos pelo Mestre.
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {personalSheets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="bc-btn-ghost text-xs"
                >
                  <Import className="w-3.5 h-3.5" /> Vincular Ficha Pessoal
                </button>
              )}
              <button type="button" onClick={() => setWizardOpen(true)} className="bc-btn-gold text-xs">
                <Plus className="w-4 h-4" /> Criar Ficha na Mesa (Wizard)
              </button>
            </div>
          </div>

          {loading ? (
            <div className="bc-card p-8 text-center text-sm text-slate-400">
              Carregando fichas da mesa...
            </div>
          ) : campaignSheets.length === 0 ? (
            <div className="bc-card p-10 text-center space-y-3">
              <ScrollText className="w-10 h-10 text-slate-500 mx-auto" />
              <div className="font-display text-lg font-bold text-slate-200">
                Nenhuma ficha vinculada ainda
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Compartilhe o código <code className="text-clover-goldLight">{campaign.joinCode}</code> com os jogadores ou crie sua primeira ficha na mesa agora.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {campaignSheets.map((sh) => {
                const calc = calculateSheet(sh);
                const isMine = sh.ownerId === user?.uid;
                const canOpen = isMine || isStaff;
                return (
                  <div
                    key={sh.id}
                    className={`bc-card p-4 flex flex-col justify-between gap-3 transition ${
                      isMine ? 'border-clover-gold/50' : 'border-clover-border'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: calc.squad.color }}
                            />
                            <h3 className="font-display font-bold text-base text-white truncate">
                              {sh.name}
                            </h3>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {sh.ownerName || 'Jogador'} • {calc.style.name} • {calc.squad.name}
                          </div>
                        </div>
                        <span className="bc-badge-gold shrink-0">Nv {calc.level}</span>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 text-center bg-clover-surface border border-clover-border rounded-lg p-2">
                        <div>
                          <div className="text-[9px] text-slate-400">PV</div>
                          <div className="font-mono font-bold text-xs text-red-400">
                            {sh.pvCurrent ?? calc.resources.pvMax}/{calc.resources.pvMax}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400">{calc.resources.resourceLabel}</div>
                          <div className="font-mono font-bold text-xs text-clover-emeraldLight">
                            {(calc.antimagia ? sh.pviCurrent : sh.pmCurrent) ?? calc.resources.resourceMax}/
                            {calc.resources.resourceMax}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400">Yul</div>
                          <div className="font-mono font-bold text-xs text-clover-goldLight">
                            {sh.yul ?? 0}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400">Estrelas</div>
                          <div className="font-mono font-bold text-xs text-white">
                            ★ {calc.guild.starsBalance}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono">XP: {calc.xpCurrent.toLocaleString('pt-BR')}</span>
                        {calc.canLevelUp && (
                          <span className="text-clover-emeraldLight font-bold">Pronto p/ Nv {calc.level + 1}!</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2.5 border-t border-clover-border">
                      <button
                        type="button"
                        disabled={!canOpen}
                        onClick={() => setSelectedSheetId(sh.id)}
                        className="bc-btn-gold text-xs py-1.5 flex-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {isMine ? 'Abrir Minha Ficha' : isStaff ? 'Inspecionar (GM)' : 'Ficha de Aliado'}
                      </button>
                      {(isMine || isStaff) && (
                        <button
                          type="button"
                          title="Remover ficha da mesa"
                          onClick={async () => {
                            if (!window.confirm(`Excluir a ficha "${sh.name}" desta mesa?`)) return;
                            await deleteCampaignSheet(campaign.id, sh.id);
                          }}
                          className="bc-btn-ghost p-1.5 hover:border-clover-crimson hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== ABA 2: CONTROLE DE MISSÕES (DELTA & ROLLBACK) ==================== */}
      {activeTab === 'missions' && (
        <div className="space-y-4">
          <div className="bc-card p-4 flex flex-wrap items-center justify-between gap-3 border-clover-gold/30">
            <div>
              <h3 className="font-display text-lg font-bold text-clover-goldLight flex items-center gap-2">
                <Award className="w-5 h-5" /> Controle de Missões & Sessões
              </h3>
              <p className="text-xs text-slate-400">
                {isStaff
                  ? 'Entregue XP, Yul e Estrelas em tempo real. Editar aplica apenas o Delta (+/-); excluir executa Rollback automático.'
                  : 'Histórico oficial de missões e recompensas entregues pelo Mestre nesta campanha.'}
              </p>
            </div>

            {isStaff && (
              <button
                type="button"
                onClick={() => {
                  setEditingMission(null);
                  setMissionModalOpen(true);
                }}
                className="bc-btn-gold text-xs"
              >
                <Plus className="w-4 h-4" /> Nova Missão / Entregar Recompensas
              </button>
            )}
          </div>

          {missions.length === 0 ? (
            <div className="bc-card p-10 text-center space-y-2">
              <ScrollText className="w-10 h-10 text-slate-500 mx-auto" />
              <div className="font-display text-base font-bold text-slate-200">
                Nenhuma missão entregue ainda
              </div>
              <p className="text-xs text-slate-400">
                {isStaff
                  ? 'Clique em "Nova Missão" para registrar uma sessão e entregar XP, Yul e Estrelas nas fichas participantes.'
                  : 'Quando o Mestre registrar uma sessão, ela aparecerá aqui e no Diário da sua ficha.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {missions.map((m) => {
                const participants = (m.participantSheetIds || []).map((sid) => {
                  const found = campaignSheets.find((s) => s.id === sid);
                  return found ? found.name : 'Ficha removida';
                });
                return (
                  <div key={m.id} className="bc-card p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bc-badge-gold">{m.rank}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              m.status === 'Concluída'
                                ? 'bg-clover-emerald/15 text-clover-emeraldLight border border-clover-emerald/40'
                                : m.status === 'Falhou'
                                ? 'bg-clover-crimson/20 text-red-300 border border-clover-crimson/40'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {m.status}
                          </span>
                          <span className="text-xs font-mono text-slate-400">{m.date}</span>
                        </div>
                        <h4 className="font-display text-lg font-bold text-white">{m.title}</h4>
                        {m.notes && <p className="text-xs text-slate-300">{m.notes}</p>}
                      </div>

                      {isStaff && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMission(m);
                              setMissionModalOpen(true);
                            }}
                            className="bc-btn-ghost text-xs py-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Editar (Delta)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMission(m)}
                            className="bc-btn-ghost text-xs py-1.5 hover:border-clover-crimson hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Rollback
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 bg-clover-surface border border-clover-border rounded-lg px-3.5 py-2 text-xs font-mono">
                      <span className="text-clover-emeraldLight font-bold">+{m.xp || 0} XP</span>
                      <span className="text-clover-goldLight font-bold inline-flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" /> +{m.yul || 0} {SYSTEM_INFO.currencySymbol}
                      </span>
                      <span className="text-clover-goldLight font-bold inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-current" /> +{m.starsGold || 0} Dour.
                      </span>
                      {(m.starsBlack || 0) > 0 && (
                        <span className="text-red-400 font-bold inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-current" /> +{m.starsBlack} Negr.
                        </span>
                      )}
                      <span className="text-slate-400 font-sans ml-auto">
                        Participantes ({participants.length}):{' '}
                        <strong className="text-slate-200">{participants.join(', ')}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== ABA 3: ESQUADRÕES, MEMBROS & CONFIG ==================== */}
      {activeTab === 'guild' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Placar de Estrelas por Esquadrão */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bc-card p-4 space-y-3 border-clover-gold/30">
              <h3 className="font-display text-base font-bold text-clover-goldLight flex items-center gap-2">
                <Star className="w-4 h-4 fill-current" /> Placar Anual de Estrelas por Esquadrão
              </h3>
              {squadScoreboard.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Assim que os jogadores vincularem fichas, o placar de Estrelas por Esquadrão será somado aqui automaticamente.
                </p>
              ) : (
                <div className="space-y-2">
                  {squadScoreboard.map((sq, idx) => (
                    <div
                      key={sq.id}
                      className="bg-clover-surface border border-clover-border rounded-xl p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono font-bold text-xs text-slate-500 w-5">
                          #{idx + 1}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: sq.color }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-white truncate">{sq.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {sq.members} cavaleiro(s) • ★{sq.gold} Dour. / ★{sq.black} Negr.
                          </div>
                        </div>
                      </div>
                      <div className="font-mono font-extrabold text-lg text-clover-goldLight shrink-0">
                        {sq.balance} ★
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Membros */}
            <div className="bc-card p-4 space-y-3">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-clover-emeraldLight" /> Membros da Mesa (
                {(campaign.memberIds || []).length})
              </h3>
              <div className="space-y-2">
                {(campaign.memberIds || []).map((mid) => {
                  const prof = memberProfiles[mid] || { name: 'Membro', email: '' };
                  const roleLabel =
                    mid === campaign.gmId
                      ? 'Mestre'
                      : (campaign.coGmIds || []).includes(mid)
                      ? 'Co-Mestre'
                      : 'Jogador';
                  return (
                    <div
                      key={mid}
                      className="bg-clover-surface border border-clover-border rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {prof.photoURL ? (
                          <img
                            src={prof.photoURL}
                            alt={prof.name}
                            className="w-7 h-7 rounded-full object-cover border border-clover-border"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-clover-elevated flex items-center justify-center font-bold text-clover-goldLight">
                            {(prof.name || 'M')[0]}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{prof.name}</div>
                          {isStaff && prof.email && (
                            <div className="text-[10px] text-slate-400 truncate">{prof.email}</div>
                          )}
                        </div>
                      </div>
                      <span
                        className={
                          roleLabel === 'Mestre'
                            ? 'bc-badge-gold'
                            : roleLabel === 'Co-Mestre'
                            ? 'bc-badge-emerald'
                            : 'px-2 py-0.5 rounded-full text-[10px] bg-clover-card border border-clover-border text-slate-300'
                        }
                      >
                        {roleLabel === 'Mestre' && <Crown className="w-3 h-3" />}
                        {roleLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Configurações da Mesa (GM / Co-GM) */}
          <div className="lg:col-span-6">
            {isStaff ? (
              <form onSubmit={handleSaveCampaignConfig} className="bc-card p-5 space-y-4 text-xs">
                <h3 className="font-display text-base font-bold text-clover-goldLight flex items-center gap-2">
                  <Settings className="w-4 h-4" /> Configurações da Mesa (Mestre / Co-Mestre)
                </h3>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Título</label>
                  <input
                    type="text"
                    value={cfgTitle}
                    onChange={(e) => setCfgTitle(e.target.value)}
                    className="bc-input w-full"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Descrição</label>
                  <textarea
                    rows={2}
                    value={cfgDesc}
                    onChange={(e) => setCfgDesc(e.target.value)}
                    className="bc-input w-full"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Modo da Mesa</label>
                    <select
                      value={cfgMode}
                      onChange={(e) => setCfgMode(e.target.value)}
                      className="bc-input w-full"
                    >
                      <option value="guild">Guilda Oficial de Esquadrões</option>
                      <option value="standard">Campanha Padrão (Livro v2.1)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Banner URL Externa</label>
                    <input
                      type="url"
                      value={cfgBanner}
                      onChange={(e) => setCfgBanner(e.target.value)}
                      placeholder="https://..."
                      className="bc-input w-full"
                    />
                  </div>
                </div>

                <div className="bg-clover-surface border border-clover-border rounded-xl p-3 space-y-2">
                  <div className="font-bold uppercase text-clover-goldLight text-[11px]">
                    Regras Opcionais da Mesa
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(cfgRules.allowRareGrimoires)}
                        onChange={(e) =>
                          setCfgRules((p) => ({ ...p, allowRareGrimoires: e.target.checked }))
                        }
                        className="accent-clover-gold"
                      />
                      Grimórios Raros
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(cfgRules.allowAntimagia)}
                        onChange={(e) =>
                          setCfgRules((p) => ({ ...p, allowAntimagia: e.target.checked }))
                        }
                        className="accent-clover-crimson"
                      />
                      Caminho da Antimagia
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfgRules.allowDefects !== false}
                        onChange={(e) =>
                          setCfgRules((p) => ({ ...p, allowDefects: e.target.checked }))
                        }
                        className="accent-clover-emerald"
                      />
                      Defeitos na Criação
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(cfgRules.allowFutureRoll1d100)}
                        onChange={(e) =>
                          setCfgRules((p) => ({ ...p, allowFutureRoll1d100: e.target.checked }))
                        }
                        className="accent-clover-gold"
                      />
                      Futuro por 1d100
                    </label>
                  </div>
                </div>

                {/* Co-Mestres por E-mail (sempre lowercase) */}
                <div className="bg-clover-surface border border-clover-border rounded-xl p-3 space-y-2">
                  <div className="font-bold uppercase text-clover-emeraldLight text-[11px]">
                    Co-Mestres Autorizados por E-mail (lowercase)
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={cfgCoGmEmailInput}
                      onChange={(e) => setCfgCoGmEmailInput(e.target.value)}
                      placeholder="email.comestre@gmail.com"
                      className="bc-input flex-1 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const cleaned = cfgCoGmEmailInput.trim().toLowerCase();
                        if (!cleaned) return;
                        if (!cfgCoGmEmails.includes(cleaned)) {
                          setCfgCoGmEmails((p) => [...p, cleaned]);
                        }
                        setCfgCoGmEmailInput('');
                      }}
                      className="bc-btn-ghost py-1.5"
                    >
                      Adicionar
                    </button>
                  </div>
                  {cfgCoGmEmails.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {cfgCoGmEmails.map((em) => (
                        <span
                          key={em}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-clover-card border border-clover-border font-mono text-[11px]"
                        >
                          {em}
                          <button
                            type="button"
                            onClick={() => setCfgCoGmEmails((p) => p.filter((x) => x !== em))}
                            className="text-slate-400 hover:text-red-400"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button type="submit" disabled={cfgSaving} className="bc-btn-gold w-full">
                  <Save className="w-4 h-4" />
                  {cfgSaving ? 'A guardar...' : 'Salvar Configurações da Mesa'}
                </button>
              </form>
            ) : (
              <div className="bc-card p-5 space-y-3 text-xs text-slate-300">
                <h3 className="font-display text-base font-bold text-clover-goldLight">
                  Regras Opcionais Ativas nesta Mesa
                </h3>
                <ul className="space-y-1.5">
                  <li>
                    • Grimórios Raros:{' '}
                    <strong>{campaign.optionalRules?.allowRareGrimoires ? 'Permitido' : 'Apenas 3 Folhas'}</strong>
                  </li>
                  <li>
                    • Caminho da Antimagia:{' '}
                    <strong>{campaign.optionalRules?.allowAntimagia ? 'Permitido' : 'Desativado'}</strong>
                  </li>
                  <li>
                    • Defeitos na Criação:{' '}
                    <strong>{campaign.optionalRules?.allowDefects !== false ? 'Permitido' : 'Desativado'}</strong>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== ABA 4: LOG DE DADOS EM TEMPO REAL & PRÉVIA VTT ==================== */}
      {activeTab === 'vtt' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bc-card p-6 flex flex-col items-center justify-center text-center space-y-3 border-clover-emerald/30 min-h-[320px]">
            <Map className="w-12 h-12 text-clover-emeraldLight" />
            <span className="bc-badge-emerald">Etapa 5 • Em Seguida</span>
            <h3 className="font-display text-xl font-bold text-white">
              Tabuleiro Tático VTT & Caderno de NPCs
            </h3>
            <p className="text-xs text-slate-400 max-w-md">
              O grid sincronizado com zoom/pan, Cenas, Névoa de Guerra (Fog of War) com debounce e o Caderno de NPCs com drag-and-drop e Dossiê sem vazar Notas Secretas chegam na <strong>Etapa 5</strong> — conectados diretamente a este log de dados já ativo ao lado!
            </p>
          </div>

          {/* Log de Dados em Tempo Real da Mesa */}
          <div className="lg:col-span-5 bc-card p-4 flex flex-col gap-3 max-h-[520px]">
            <div className="flex items-center justify-between border-b border-clover-border pb-2.5">
              <h4 className="font-display text-sm font-bold text-clover-goldLight flex items-center gap-1.5">
                <Dices className="w-4 h-4" /> Log de Rolagens da Mesa (Tempo Real)
              </h4>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['1d20', '1d12', '1d10', '1d8', '1d6', '1d4'].map((die) => (
                <button
                  key={die}
                  type="button"
                  onClick={() => {
                    const res =
                      die === '1d20'
                        ? rollD20Test('Rolagem Rápida d20', 0)
                        : rollDiceExpression(`Rolagem ${die}`, die);
                    emitCampaignRoll(campaign.id, user, user?.displayName || 'Mesa', res);
                  }}
                  className="px-2.5 py-1 rounded bg-clover-surface border border-clover-border hover:border-clover-gold font-mono text-xs text-slate-200"
                >
                  {die}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {diceLogs.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-8">
                  Nenhuma rolagem registrada ainda. Role qualquer teste na sua ficha da mesa ou nos botões acima.
                </div>
              ) : (
                diceLogs.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-lg p-2.5 border text-xs flex items-center justify-between gap-2 ${
                      r.isCrit
                        ? 'bg-clover-gold/15 border-clover-gold'
                        : r.isFumble
                        ? 'bg-clover-crimson/15 border-clover-crimson'
                        : 'bg-clover-surface border-clover-border'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-clover-goldLight truncate">
                        {r.characterName || r.authorName}
                      </div>
                      <div className="text-slate-200 truncate">{r.label}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        [{Array.isArray(r.rolls) ? r.rolls.join(', ') : ''}]
                        {r.bonus ? ` ${formatSigned(r.bonus)}` : ''}
                      </div>
                    </div>
                    <div className="text-xl font-mono font-extrabold text-white shrink-0">
                      {r.total}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Vincular Cópia de Ficha Pessoal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bc-card w-full max-w-lg border-clover-gold/50 overflow-hidden">
            <div className="bg-clover-surface border-b border-clover-border px-5 py-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-clover-goldLight">
                Vincular Cópia de Ficha Pessoal
              </h3>
              <button type="button" onClick={() => setImportModalOpen(false)} className="bc-btn-ghost p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {!isStaff && (
                <div className="bg-amber-500/10 border border-amber-500/40 rounded-lg p-3 text-xs text-amber-200">
                  <strong>Trava Anti-Trapaça:</strong> Ao importar sua ficha pessoal como jogador, a cópia entra na mesa no <strong>Nível 1</strong> com <strong>0 XP, 0 Estrelas e Diário limpo</strong>. Se a mesa começa em nível mais alto, o Mestre entrega o XP inicial pelo Controle de Missões.
                </div>
              )}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {personalSheets.map((ps) => (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() => handleImportPersonalSheet(ps)}
                    className="w-full text-left bg-clover-surface border border-clover-border hover:border-clover-gold rounded-xl p-3 flex items-center justify-between gap-2 transition"
                  >
                    <div>
                      <div className="font-bold text-sm text-white">{ps.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Nv {ps.level || 1} • {ps.magicAffinityPrimary || 'Grimório'}
                      </div>
                    </div>
                    <span className="bc-btn-emerald text-xs py-1">Vincular</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Controle de Missões (Mestre/Co-Mestre) */}
      {missionModalOpen && isStaff && (
        <MissionControlModal
          existingMission={editingMission}
          campaignSheets={campaignSheets}
          onSave={handleSaveMission}
          onClose={() => {
            setMissionModalOpen(false);
            setEditingMission(null);
          }}
        />
      )}
    </div>
  );
}
