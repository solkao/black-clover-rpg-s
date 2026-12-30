import React from 'react';
import { Play } from 'lucide-react';
import CloverEmblem from './CloverEmblem';
import { SYSTEM_INFO } from '../../data/rulesBase';

export default function PlayCoverScreen({ onEnter }) {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-clover-obsidian flex flex-col items-center justify-center px-6 select-none">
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
