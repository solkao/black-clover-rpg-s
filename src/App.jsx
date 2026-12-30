import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Map,
  Plus,
  ScrollText,
  Shield,
  Sparkles,
  Star,
} from 'lucide-react';
import { auth, googleProvider, isFirebaseConfigured } from './lib/firebase';
import { createDefaultSheet } from './lib/sheetDefaults';
import { calculateSheet } from './engine/sheetCalculator';
import {
  COMBAT_STYLES,
  FUTURES,
  GRIMOIRE_TYPES,
  LEVELS_TABLE,
  SQUADS,
} from './data/rulesBase';
import { PCM_GRADES } from './data/pcmCatalog';
import {
  createPersonalSheet,
  deletePersonalSheet,
  duplicatePersonalSheet,
  exportSheetToJson,
  parseImportedSheetJson,
  subscribePersonalSheets,
  updatePersonalSheet,
} from './services/sheetService';
import { subscribeUserCampaigns } from './services/campaignService';
import PlayCoverScreen from './components/layout/PlayCoverScreen';
import TopNavbar from './components/layout/TopNavbar';
import SheetsDashboard from './components/sheets/SheetsDashboard';
import SheetFullView from './components/sheets/SheetFullView';
import SheetWizard from './components/wizard/SheetWizard';
import CampaignsHub from './components/campaigns/CampaignsHub';
import CampaignRoomView from './components/campaigns/CampaignRoomView';

const COVER_STORAGE_KEY = 'bc_portal_entered_v2';

export default function App() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(COVER_STORAGE_KEY) === '1');
  const [activeTab, setActiveTab] = useState('inicio');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');

  // Fichas Pessoais
  const [personalSheets, setPersonalSheets] = useState([]);
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const [sheetsError, setSheetsError] = useState('');
  const [syncStatus, setSyncStatus] = useState('idle');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [selectedSheetId, setSelectedSheetId] = useState(null);

  // Campanhas / Mesas da Guilda
  const [campaigns, setCampaigns] = useState([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campaignsError, setCampaignsError] = useState('');
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [selectedCampaignTab, setSelectedCampaignTab] = useState('sheets');

  // Simulador rápido da aba Início
  const [demoConfig, setDemoConfig] = useState({
    level: 1,
    styleId: 'combatente',
    futureId: 'plebeu',
    grimoireTypeId: 'trevo_3',
    antimagia: false,
  });

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return undefined;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Listener único de Fichas Pessoais
  useEffect(() => {
    if (!user?.uid || !isFirebaseConfigured) {
      setPersonalSheets([]);
      setSheetsLoading(false);
      setSyncStatus('idle');
      return undefined;
    }
    setSheetsLoading(true);
    setSheetsError('');
    setSyncStatus('syncing');

    const unsubscribe = subscribePersonalSheets(
      user.uid,
      (list) => {
        setPersonalSheets(list);
        setSheetsLoading(false);
        setSyncStatus('synced');
      },
      (err) => {
        setSheetsError(err?.message || 'Erro ao sincronizar fichas pessoais.');
        setSheetsLoading(false);
        setSyncStatus('error');
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Listener único de Campanhas do usuário
  useEffect(() => {
    if (!user?.uid || !isFirebaseConfigured) {
      setCampaigns([]);
      setCampaignsLoading(false);
      return undefined;
    }
    setCampaignsLoading(true);
    setCampaignsError('');

    const unsubscribe = subscribeUserCampaigns(
      user.uid,
      (list) => {
        setCampaigns(list);
        setCampaignsLoading(false);
      },
      (err) => {
        setCampaignsError(err?.message || 'Erro ao carregar mesas da guilda.');
        setCampaignsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  const selectedSheet = useMemo(
    () => personalSheets.find((s) => s.id === selectedSheetId) || null,
    [personalSheets, selectedSheetId]
  );

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  const demoCalc = useMemo(() => {
    const base = createDefaultSheet({ ownerId: 'demo' });
    base.level = demoConfig.level;
    base.styleId = demoConfig.styleId;
    base.futureId = demoConfig.antimagia ? 'esquecido' : demoConfig.futureId;
    base.grimoireTypeId = demoConfig.antimagia ? 'trevo_5' : demoConfig.grimoireTypeId;
    base.ancestryId = demoConfig.antimagia ? 'antimagia' : 'humano';
    base.antimagia = demoConfig.antimagia;
    base.attributes.FOR.base = 14;
    base.attributes.DES.base = 13;
    base.attributes.CON.base = 14;
    base.attributes.INT.base = 15;
    return calculateSheet(base);
  }, [demoConfig]);

  const handleEnterPortal = () => {
    sessionStorage.setItem(COVER_STORAGE_KEY, '1');
    setEntered(true);
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError('As variáveis VITE_FIREBASE_* ainda não estão configuradas na Vercel.');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domínio não autorizado no Firebase Authentication. Adicione "${window.location.hostname}" em Authentication → Settings → Domínios autorizados.`
        );
      } else if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(err?.message || 'Erro ao autenticar com Google.');
      }
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    setWizardOpen(false);
    setSelectedSheetId(null);
    setSelectedCampaignId(null);
    await signOut(auth);
  };

  const handleCreateSheetComplete = async (sheetData) => {
    if (!user?.uid) throw new Error('Faça login com Google para salvar sua ficha.');
    setSyncStatus('syncing');
    const newId = await createPersonalSheet(user.uid, sheetData);
    setWizardOpen(false);
    setActiveTab('fichas');
    setSelectedSheetId(newId);
    setSyncStatus('synced');
  };

  const handlePatchSheet = useCallback(
    async (sheetId, patch) => {
      if (!user?.uid) return;
      setSyncStatus('syncing');
      try {
        await updatePersonalSheet(user.uid, sheetId, patch);
        setSyncStatus('synced');
      } catch (err) {
        setSheetsError(err?.message || 'Falha ao salvar alteração.');
        setSyncStatus('error');
      }
    },
    [user?.uid]
  );

  const handleImportSheet = async (rawText) => {
    if (!user?.uid) throw new Error('Faça login para importar fichas.');
    const normalized = parseImportedSheetJson(rawText, {
      ownerId: user.uid,
      ownerName: user.displayName || user.email || '',
    });
    setSyncStatus('syncing');
    await createPersonalSheet(user.uid, normalized);
    setSyncStatus('synced');
  };

  const handleOpenCampaign = (campaignId, roomTab = 'sheets') => {
    setSelectedCampaignId(campaignId);
    setSelectedCampaignTab(roomTab);
    setActiveTab('mesas');
  };

  if (!entered) {
    return <PlayCoverScreen onEnter={handleEnterPortal} />;
  }

  return (
    <div className="min-h-screen bg-clover-obsidian text-slate-100 flex flex-col">
      <TopNavbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'fichas') {
            setWizardOpen(false);
            setSelectedSheetId(null);
          }
          if (tab !== 'mesas') {
            setSelectedCampaignId(null);
          }
        }}
        sheetsCount={personalSheets.length}
        campaignsCount={campaigns.length}
        isFirebaseConfigured={isFirebaseConfigured}
        syncStatus={syncStatus}
        user={user}
        authLoading={authLoading}
        onLogin={handleGoogleLogin}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-6">
        {authError && (
          <div className="bc-card border-clover-crimson/60 bg-clover-crimson/10 p-4 flex items-start gap-3 text-sm text-red-200">
            <AlertTriangle className="w-5 h-5 text-clover-crimson shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-red-100">Atenção na Autenticação</div>
              <p className="mt-0.5">{authError}</p>
            </div>
          </div>
        )}

        {activeTab === 'inicio' && (
          <div className="space-y-6">
            <section className="bc-card p-6 bg-gradient-to-br from-clover-card via-clover-surface to-clover-card border-clover-gold/30">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2.5">
                  <span className="bc-badge-gold">
                    Etapa 4 Ativa • Hub de Mesas, Guilda & Controle de Missões (Delta/Rollback)
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    Portal BLACK CLOVER RPG S
                  </h2>
                  <p className="text-slate-300 text-sm max-w-2xl">
                    Crie mesas da Guilda com códigos <code className="text-clover-goldLight">BC-XXXXXX</code>, gerencie fichas com trava anti-trapaça, entregue XP/Yul/Estrelas em tempo real com Delta e Rollback e acompanhe o Placar de Esquadrões.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('mesas');
                        setSelectedCampaignId(null);
                      }}
                      className="bc-btn-gold"
                    >
                      <Map className="w-4 h-4" /> Abrir Mesas & Guilda ({campaigns.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('fichas');
                        setSelectedSheetId(null);
                        if (user) setWizardOpen(true);
                      }}
                      className="bc-btn-emerald"
                    >
                      <Plus className="w-4 h-4" /> Nova Ficha (Wizard)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('fichas');
                        setWizardOpen(false);
                        setSelectedSheetId(null);
                      }}
                      className="bc-btn-ghost"
                    >
                      <ScrollText className="w-4 h-4" /> Minhas Fichas ({personalSheets.length})
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 shrink-0">
                  <div className="bg-clover-surface border border-clover-border rounded-lg p-3">
                    <div className="text-[10px] uppercase text-slate-400">Firebase</div>
                    <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-clover-emeraldLight">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Online
                    </div>
                  </div>
                  <div className="bg-clover-surface border border-clover-border rounded-lg p-3">
                    <div className="text-[10px] uppercase text-slate-400">Fichas</div>
                    <div className="mt-1 text-lg font-mono font-bold text-clover-goldLight">
                      {personalSheets.length}
                    </div>
                  </div>
                  <div className="bg-clover-surface border border-clover-border rounded-lg p-3">
                    <div className="text-[10px] uppercase text-slate-400">Mesas</div>
                    <div className="mt-1 text-lg font-mono font-bold text-clover-emeraldLight">
                      {campaigns.length}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="bc-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-clover-goldLight flex items-center gap-2">
                    <Flame className="w-5 h-5 text-clover-emeraldLight" />
                    Simulador Rápido do Motor v2.1
                  </h3>
                  <p className="text-xs text-slate-400">
                    Teste o escalonamento de PV, PM/PVi, Banco PCM e Defesa por nível.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer bg-clover-surface border border-clover-border px-3 py-1.5 rounded-lg">
                  <input
                    type="checkbox"
                    checked={demoConfig.antimagia}
                    onChange={(e) => setDemoConfig((p) => ({ ...p, antimagia: e.target.checked }))}
                    className="accent-clover-crimson"
                  />
                  Modo Antimagia (PVi + FOR)
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nível (1–10)</label>
                  <select
                    value={demoConfig.level}
                    onChange={(e) => setDemoConfig((p) => ({ ...p, level: Number(e.target.value) }))}
                    className="bc-input w-full"
                  >
                    {LEVELS_TABLE.map((lv) => (
                      <option key={lv.level} value={lv.level}>
                        Nível {lv.level} (BP +{lv.bp} • {lv.milestone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Estilo de Combate</label>
                  <select
                    value={demoConfig.styleId}
                    onChange={(e) => setDemoConfig((p) => ({ ...p, styleId: e.target.value }))}
                    className="bc-input w-full"
                  >
                    {COMBAT_STYLES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.hitDie})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Futuro</label>
                  <select
                    value={demoConfig.antimagia ? 'esquecido' : demoConfig.futureId}
                    disabled={demoConfig.antimagia}
                    onChange={(e) => setDemoConfig((p) => ({ ...p, futureId: e.target.value }))}
                    className="bc-input w-full"
                  >
                    {FUTURES.map((ft) => (
                      <option key={ft.id} value={ft.id}>
                        {ft.name} ({ft.initialPcm} PCM base)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Grimório</label>
                  <select
                    value={demoConfig.antimagia ? 'trevo_5' : demoConfig.grimoireTypeId}
                    disabled={demoConfig.antimagia}
                    onChange={(e) => setDemoConfig((p) => ({ ...p, grimoireTypeId: e.target.value }))}
                    className="bc-input w-full"
                  >
                    {GRIMOIRE_TYPES.map((gr) => (
                      <option key={gr.id} value={gr.id}>
                        {gr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 text-center">
                  <div className="text-[11px] uppercase text-slate-400">PV Máximo</div>
                  <div className="text-xl font-bold text-red-400 font-mono">{demoCalc.resources.pvMax}</div>
                </div>
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 text-center">
                  <div className="text-[11px] uppercase text-slate-400">
                    {demoCalc.resources.resourceLabel} Máximo
                  </div>
                  <div className="text-xl font-bold text-clover-emeraldLight font-mono">
                    {demoCalc.resources.resourceMax}
                  </div>
                </div>
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 text-center">
                  <div className="text-[11px] uppercase text-slate-400">Banco PCM</div>
                  <div className="text-xl font-bold text-clover-goldLight font-mono">
                    {demoCalc.grimoireStats.pcmBankTotal}
                  </div>
                </div>
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 text-center">
                  <div className="text-[11px] uppercase text-slate-400">Defesa / Esquiva</div>
                  <div className="text-xl font-bold text-slate-100 font-mono">
                    {demoCalc.combat.defensePassive} / {demoCalc.combat.dodgeTotal}
                  </div>
                </div>
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 text-center">
                  <div className="text-[11px] uppercase text-slate-400">CD ({demoCalc.castingAttrKey})</div>
                  <div className="text-xl font-bold text-indigo-300 font-mono">{demoCalc.combat.magicCd}</div>
                </div>
                <div className="bg-clover-surface border border-clover-border rounded-lg p-3 text-center">
                  <div className="text-[11px] uppercase text-slate-400">Disparo (0 PM)</div>
                  <div className="text-base font-bold text-slate-200 font-mono mt-1">
                    {demoCalc.grimoireStats.basicShot.available
                      ? demoCalc.grimoireStats.basicShot.damageFormula
                      : 'Antimagia'}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'fichas' &&
          (wizardOpen && user ? (
            <SheetWizard
              user={user}
              onCancel={() => setWizardOpen(false)}
              onComplete={handleCreateSheetComplete}
            />
          ) : selectedSheet ? (
            <SheetFullView
              sheet={selectedSheet}
              isCampaignSheet={false}
              isGm={false}
              onBack={() => setSelectedSheetId(null)}
              onPatchSheet={handlePatchSheet}
              onExportSheet={exportSheetToJson}
            />
          ) : (
            <SheetsDashboard
              user={user}
              sheets={personalSheets}
              loading={sheetsLoading}
              error={sheetsError}
              onLogin={handleGoogleLogin}
              onStartWizard={() => setWizardOpen(true)}
              onOpenSheet={(sheet) => setSelectedSheetId(sheet.id)}
              onDuplicateSheet={(sheet) => duplicatePersonalSheet(user.uid, sheet)}
              onDeleteSheet={(id) => deletePersonalSheet(user.uid, id)}
              onExportSheet={exportSheetToJson}
              onImportSheetFile={handleImportSheet}
            />
          ))}

        {activeTab === 'mesas' &&
          (selectedCampaign && user ? (
            <CampaignRoomView
              campaign={selectedCampaign}
              user={user}
              personalSheets={personalSheets}
              initialTab={selectedCampaignTab}
              onBack={() => setSelectedCampaignId(null)}
            />
          ) : (
            <CampaignsHub
              user={user}
              campaigns={campaigns}
              loading={campaignsLoading}
              error={campaignsError}
              onLogin={handleGoogleLogin}
              onOpenCampaign={handleOpenCampaign}
            />
          ))}

        {activeTab === 'sistema' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bc-card p-5 space-y-3">
              <h3 className="font-display text-lg font-bold text-clover-goldLight flex items-center gap-2">
                <Shield className="w-5 h-5" /> Progressão Oficial (Nível 1 ao 10)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-400 border-b border-clover-border">
                    <tr>
                      <th className="py-2 pr-2">Nível</th>
                      <th className="py-2 pr-2">XP</th>
                      <th className="py-2 pr-2">BP</th>
                      <th className="py-2 pr-2">PCM Acum.</th>
                      <th className="py-2">Marco</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-clover-border/50">
                    {LEVELS_TABLE.map((row) => (
                      <tr key={row.level}>
                        <td className="py-1.5 font-semibold text-clover-goldLight">{row.level}º</td>
                        <td className="py-1.5 font-mono">{row.xpRequired.toLocaleString('pt-BR')}</td>
                        <td className="py-1.5 font-mono text-clover-emeraldLight">+{row.bp}</td>
                        <td className="py-1.5 font-mono">+{row.pcmAccumulated}</td>
                        <td className="py-1.5 text-slate-300">{row.milestone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="space-y-6">
              <section className="bc-card p-5 space-y-3">
                <h3 className="font-display text-lg font-bold text-clover-emeraldLight flex items-center gap-2">
                  <Sparkles className="w-5 h-5" /> Faixas de Grau PCM
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  {PCM_GRADES.map((g) => (
                    <div key={g.grade} className="bg-clover-surface border border-clover-border rounded-lg p-3 space-y-1">
                      <div className="font-bold text-clover-goldLight">{g.label}</div>
                      <div className="text-slate-300">Nv {g.minLevel}+</div>
                      <div className="font-mono text-clover-emeraldLight">
                        {g.pcmMin}–{g.pcmMax} PCM
                      </div>
                      <div className="text-slate-400">
                        {g.basePm} PM • {g.diceCap}d máx.
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bc-card p-5 space-y-3">
                <h3 className="font-display text-lg font-bold text-clover-goldLight flex items-center gap-2">
                  <Star className="w-5 h-5" /> Os Nove Esquadrões de Clover
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SQUADS.filter((s) => s.id !== 'sem_esquadrao').map((sq) => (
                    <div
                      key={sq.id}
                      className="bg-clover-surface border border-clover-border rounded-lg p-2.5 flex items-start gap-2.5"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full mt-1 shrink-0"
                        style={{ backgroundColor: sq.color }}
                      />
                      <div>
                        <div className="text-xs font-semibold text-white">{sq.name}</div>
                        <div className="text-[11px] text-slate-400 leading-snug">{sq.trait}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
