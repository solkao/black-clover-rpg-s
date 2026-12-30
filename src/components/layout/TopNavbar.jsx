import React from 'react';
import {
  BookOpen,
  Cloud,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  Map,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import CloverEmblem from './CloverEmblem';
import { SYSTEM_INFO } from '../../data/rulesBase';

export default function TopNavbar({
  activeTab,
  onSelectTab,
  sheetsCount = 0,
  campaignsCount = 0,
  isFirebaseConfigured,
  syncStatus = 'idle',
  user,
  authLoading,
  onLogin,
  onLogout,
}) {
  const navItems = [
    { id: 'inicio', label: 'Início', icon: Sparkles },
    { id: 'fichas', label: 'Fichas', icon: ScrollText, badge: sheetsCount },
    { id: 'mesas', label: 'Mesas & VTT', icon: Map, badge: campaignsCount },
    { id: 'sistema', label: 'O Sistema', icon: BookOpen },
  ];

  return (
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
              {!isFirebaseConfigured ? (
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <CloudOff className="w-3 h-3" /> Sem chaves .env
                </span>
              ) : syncStatus === 'syncing' ? (
                <span className="inline-flex items-center gap-1 text-clover-goldLight">
                  <Loader2 className="w-3 h-3 animate-spin" /> A sincronizar...
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-clover-emeraldLight">
                  <Cloud className="w-3 h-3" /> {user ? 'Nuvem sincronizada' : 'Nuvem pronta'}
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
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-clover-gold/15 text-clover-goldLight border border-clover-gold/40'
                    : 'text-slate-300 hover:bg-clover-elevated hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-full font-mono ${
                      active
                        ? 'bg-clover-gold/25 text-clover-goldLight'
                        : 'bg-clover-elevated text-slate-300'
                    }`}
                  >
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
              <span className="hidden sm:inline text-xs font-medium text-slate-200 max-w-[130px] truncate">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onLogout}
                title="Terminar sessão"
                className="text-slate-400 hover:text-clover-crimson transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={onLogin} className="bc-btn-gold text-xs sm:text-sm">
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
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-md text-[11px] ${
                active ? 'text-clover-goldLight font-semibold' : 'text-slate-400'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-3 text-[9px] px-1 rounded-full bg-clover-gold text-clover-obsidian font-bold">
                    {item.badge}
                  </span>
                )}
              </div>
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
