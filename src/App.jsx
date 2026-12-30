import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudOff,
  Flame,
  LogIn,
  LogOut,
  Map,
  Play,
  ScrollText,
  Shield,
  Sparkles,
  Star,
  Swords,
  AlertTriangle,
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
  SYSTEM_INFO,
} from './data/rulesBase';
import { PCM_GRADES } from './data/pcmCatalog';

const COVER_STORAGE_KEY = 'bc_portal_entered_v2';

function CloverEmblem({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cloverGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F0C75E" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="46" stroke="url(#cloverGold)" strokeWidth="2.5" strokeOpacity="0.5" />
      <path
        d="M50 48 C38 30, 38 14, 50 14 C62 14, 62 30, 50 48 Z"
        fill="url(#cloverGold)"
      />
      <path
        d="M52 50 C70 38, 86 38, 86 50 C86 62, 70 62, 52 50 Z"
        fill="url(#cloverGold)"
      />
      <path
        d="M48 50 C30 38, 14 38, 14 50 C14 62, 30 62, 48 50 Z"
        fill="url(#cloverGold)"
      />
      <path
        d="M50 52 C47 68, 45 80, 50 88 C55 80, 53 68, 50 52 Z"
        fill="#D4AF37"
      />
    </svg>
  );
}

function PlayCoverScreen({ onEnter }) {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-clover-obsidian flex flex-col items-center justify-center px-6 select-none">
      {/* Atmosfera Clover Clássico (Obsidiana + Dourado + Esmeralda) */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.16),transparent_42%),radial-gradient(circle_at_80%_75%,rgba(212,175,55,0.18),transparent_45%)]" />
      <div className="pointer-events-none absolute inset-0 border-[12px] border-clover-surface/70" />

      <div className="relative z-10 max-w-2xl text-center flex flex-col items-center gap-6">
        <div className="p-4 rounded-2xl bg-clover-card/80 border border-clover-gold/40 shadow-gold-glow">
          <CloverEmblem className="w-20 h-20" />
        </div>

        <div className="space-y-3">
          <span className="bc-badge-emerald uppercase tracking-[0.22em]">
            Sistema Oficial • Versão {SYSTEM_INFO.version}
          </span>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-clover-goldLight via-clover-gold to-clover-goldDark">
            {SYSTEM_INFO.name}
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Portal de Grimórios, Fichas Automáticas com Motor PCM, Hub de Esquadrões e Tabuleiro Tático VTT.
          </p>
        </div>

        <button
          type="button"
          onClick={onEnter}
          className="bc-btn-gold px-10 py-4 text-base tracking-[0.2em] uppercase shadow-gold-glow rounded-xl mt-2"
        >
          <Play className="w-5 h-5 fill-current" />
          PLAY
        </button>

        <p className="text-xs text-slate-500 mt-2">
          “Nas três folhas do trevo residem a Fé, a Esperança e o Amor.”
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(COVER_STORAGE_KEY) === '1');
  const [activeTab, setActiveTab] = useState('inicio');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');

  // Estado interativo de validação do motor sheetCalculator.js na Etapa 1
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
    await signOut(auth);
  };

  if (!entered) {
    return <PlayCoverScreen onEnter={handleEnterPortal} />;
  }

  const navItems = [
    { id: 'inicio', label: 'Início', icon: Sparkles },
    { id: 'fichas', label: 'Fichas', icon: ScrollText, badge: '0' },
    { id: 'mesas', label: 'Mesas & VTT', icon: Map },
    { id: 'sistema', label: 'O Sistema', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-clover-obsidian text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-clover-surface/95 backdrop-blur border-b border-clover-border">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <CloverEmblem className="w-9 h-9 shrink-0" />
            <div className="leading-tight truncate">
              <div className="font-display font-bold text-sm sm:text-base text-clover-goldLight truncate">
                {SYSTEM_INFO.name}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span>v{SYSTEM_INFO.version}</span>
                <span>•</span>
                {isFirebaseConfigured ? (
                  <span className="inline-flex items-center gap-1 text-clover-emeraldLight">
                    <Cloud className="w-3 h-3" /> Nuvem pronta
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <CloudOff className="w-3 h-3" /> Sem chaves .env
                  </span>
                )}
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-clover-gold/15 text-clover-goldLight border border-clover-gold/40'
                      : 'text-slate-300 hover:bg-clover-elevated hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                  {item.badge !== undefined && (
                    <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-clover-elevated text-slate-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {authLoading ? (
              <span className="text-xs text-slate-400">A ligar...</span>
            ) : user ? (
              <div className="flex items-center gap-2.5 bg-clover-card border border-clover-border rounded-full pl-1.5 pr-3 py-1">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Perfil'}
                    className="w-7 h-7 rounded-full border border-clover-gold/60 object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-clover-gold/20 text-clover-goldLight flex items-center justify-center text-xs font-bold">
                    {(user.displayName || 'C')[0]}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-medium text-slate-200 max-w-[120px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Terminar sessão"
                  className="text-slate-400 hover:text-clover-crimson transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={handleGoogleLogin} className="bc-btn-gold text-xs sm:text-sm">
                <LogIn className="w-4 h-4" />
                Entrar com Google
              </button>
            )}
          </div>
        </div>

        {/* Navegação móvel */}
        <div className="md:hidden flex items-center justify-around border-t border-clover-border px-2 py-1.5 bg-clover-surface">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-md text-[11px] ${
                  active ? 'text-clover-goldLight font-semibold' : 'text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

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
            {/* Banner de Boas-Vindas & Estado do Deploy */}
            <section className="bc-card p-6 bg-gradient-to-br from-clover-card via-clover-surface to-clover-card border-clover-gold/30">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <span className="bc-badge-gold">Etapa 1 Online • Base & Motor v2.1</span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    Portal BLACK CLOVER RPG S no ar!
                  </h2>
                  <p className="text-slate-300 text-sm max-w-2xl">
                    A fundação do portal (Tema Clover Clássico, Firebase Auth, Firestore Rules anti-trapaça e Motor de Cálculo de 22 modificadores) está ativa. Confirme o Login Google acima para avançarmos para a Etapa 2 (Wizard de 6 Passos e Fichas na Nuvem).
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 shrink-0">
                  <div className="bg-clover-surface border border-clover-border rounded-lg p-3">
                    <div className="text-[11px] uppercase text-slate-400">Firebase Config</div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                      {isFirebaseConfigured ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-clover-emeraldLight" />
                          <span className="text-clover-emeraldLight">Conectado</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4 text-amber-400" />
                          <span className="text-amber-400">Pendente</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="bg-clover-surface border border-clover-border rounded-lg p-3">
                    <div className="text-[11px] uppercase text-slate-400">Sessão Google</div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                      {user ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-clover-goldLight" />
                          <span className="text-clover-goldLight">Autenticado</span>
                        </>
                      ) : (
                        <span className="text-slate-400">Visitante</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Simulador Rápido do Motor Matemático v2.1 */}
            <section className="bc-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-clover-goldLight flex items-center gap-2">
                    <Flame className="w-5 h-5 text-clover-emeraldLight" />
                    Teste Rápido do Motor Oficial (sheetCalculator.js)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Altere os parâmetros abaixo para ver os cálculos oficiais da Ficha 2.0 reagindo em tempo real.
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
                  <label className="block text-xs text-slate-400 mb-1">Futuro (Classe Social)</label>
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
                  <label className="block text-xs text-slate-400 mb-1">Tipo de Grimório</label>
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
                  <div className="text-[11px] uppercase text-slate-400">
                    CD ({demoCalc.castingAttrKey})
                  </div>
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

        {activeTab === 'fichas' && (
          <section className="bc-card p-8 text-center space-y-3">
            <ScrollText className="w-10 h-10 text-clover-gold mx-auto" />
            <h2 className="font-display text-xl font-bold text-white">
              Fichas Automáticas & Wizard de 6 Passos
            </h2>
            <p className="text-sm text-slate-400 max-w-lg mx-auto">
              Esta aba será ativada na <strong className="text-clover-goldLight">Etapa 2</strong> assim que confirmarmos que o site abriu e o Login Google funcionou na Vercel.
            </p>
          </section>
        )}

        {activeTab === 'mesas' && (
          <section className="bc-card p-8 text-center space-y-3">
            <Swords className="w-10 h-10 text-clover-emeraldLight mx-auto" />
            <h2 className="font-display text-xl font-bold text-white">
              Hub de Mesas da Guilda & Tabuleiro Tático VTT
            </h2>
            <p className="text-sm text-slate-400 max-w-lg mx-auto">
              Códigos <code className="text-clover-goldLight">BC-XXXXXX</code>, Controle de Missões com Delta/Rollback (XP, Yul e Estrelas) e VTT com Caderno de NPCs chegam nas <strong className="text-clover-goldLight">Etapas 4 e 5</strong>.
            </p>
          </section>
        )}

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
