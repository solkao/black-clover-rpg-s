import React, { useRef, useState } from 'react';
import { BookMarked, Image as ImageIcon, Lock, ScrollText, Upload, User } from 'lucide-react';
import { SYSTEM_INFO } from '../../../data/rulesBase';
import { compressImageFile } from '../../../lib/imageCompressor';

export default function TabProfileMissions({ sheet, calc, onChangeField }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef(null);

  const profile = sheet.profile || {};
  const missions = Array.isArray(sheet.missionsLog) ? sheet.missionsLog : [];

  const updateProfile = (key, value) => {
    onChangeField('profile', { ...profile, [key]: value });
  };

  const handlePortraitUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 384,
        maxHeight: 384,
        quality: 0.78,
      });
      updateProfile('portraitUrl', compressed);
    } catch (err) {
      setUploadError(err?.message || 'Não foi possível comprimir a imagem.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Perfil & Retrato */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bc-card p-4 space-y-3 flex flex-col items-center">
          <div className="w-full aspect-square max-w-[240px] rounded-2xl bg-clover-surface border border-clover-gold/30 overflow-hidden flex items-center justify-center">
            {profile.portraitUrl ? (
              <img
                src={profile.portraitUrl}
                alt={sheet.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-16 h-16 text-slate-600" />
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handlePortraitUpload}
            className="hidden"
          />

          <div className="w-full space-y-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="bc-btn-ghost w-full text-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'A comprimir WebP...' : 'Enviar Foto (Auto-Compressão)'}
            </button>
            <div className="relative">
              <ImageIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={profile.portraitUrl?.startsWith('data:') ? '' : profile.portraitUrl || ''}
                onChange={(e) => updateProfile('portraitUrl', e.target.value)}
                placeholder="Ou cole URL externa leve da imagem..."
                className="bc-input w-full pl-8 text-xs py-1.5"
              />
            </div>
            {uploadError && <p className="text-[11px] text-red-400">{uploadError}</p>}
          </div>
        </div>

        <div className="lg:col-span-8 bc-card p-4 space-y-4">
          <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
            <BookMarked className="w-4 h-4" /> Aparência, Personalidade & História
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              { key: 'age', label: 'Idade', placeholder: 'Ex.: 16 anos' },
              { key: 'gender', label: 'Sexo / Gênero', placeholder: '...' },
              { key: 'heightWeight', label: 'Altura / Peso', placeholder: 'Ex.: 1,72m / 64kg' },
              { key: 'hair', label: 'Cabelo', placeholder: '...' },
              { key: 'eyes', label: 'Olhos', placeholder: '...' },
              { key: 'skinMarks', label: 'Pele / Marcas', placeholder: 'Cicatrizes, runas...' },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-[11px] text-slate-400 mb-1">{f.label}</label>
                <input
                  type="text"
                  value={profile[f.key] || ''}
                  onChange={(e) => updateProfile(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  className="bc-input w-full py-1.5 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Personalidade, Objetivos & Vínculos</label>
              <textarea
                rows={4}
                value={profile.personality || ''}
                onChange={(e) => updateProfile('personality', e.target.value)}
                placeholder="Sonho de se tornar Rei Mago, rivais no esquadrão, promessas..."
                className="bc-input w-full text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Aliados, Rivais & NPCs Importantes</label>
              <textarea
                rows={4}
                value={profile.alliesRivals || ''}
                onChange={(e) => updateProfile('alliesRivals', e.target.value)}
                placeholder="Capitão do esquadrão, colegas, inimigos jurados..."
                className="bc-input w-full text-xs"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-[11px] text-slate-400 mb-1">História & Lore do Personagem</label>
            <textarea
              rows={4}
              value={profile.backstory || ''}
              onChange={(e) => updateProfile('backstory', e.target.value)}
              placeholder="A infância na região de origem, a Cerimônia do Grimório e o Exame de Admissão..."
              className="bc-input w-full text-xs"
            />
          </div>
        </div>
      </div>

      {/* Diário de Missões & Sessões (100% Somente Leitura para Jogadores — Anti-Trapaça) */}
      <div className="bc-card p-4 space-y-3 border-clover-gold/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-sm font-bold text-clover-goldLight uppercase flex items-center gap-1.5">
              <ScrollText className="w-4 h-4" /> Diário Oficial de Missões & Sessões
            </h4>
            <p className="text-[11px] text-slate-400">
              Preenchido automaticamente pelo Mestre / Co-Mestre via Controle de Missões (com cálculo de Delta e Rollback).
            </p>
          </div>
          <span className="bc-badge-gold">
            <Lock className="w-3 h-3" /> Somente Leitura (Anti-Trapaça)
          </span>
        </div>

        {missions.length === 0 ? (
          <div className="bg-clover-surface border border-clover-border rounded-xl p-6 text-center text-xs text-slate-400">
            Nenhuma missão registrada ainda. Quando você participar de sessões em uma Mesa da Guilda, cada missão entregue pelo Mestre aparecerá aqui automaticamente.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-clover-border">
                <tr>
                  <th className="py-2 pr-2">Data</th>
                  <th className="py-2 pr-2">Missão / Contrato</th>
                  <th className="py-2 pr-2">Rank</th>
                  <th className="py-2 pr-2">Status</th>
                  <th className="py-2 pr-2 text-right">XP</th>
                  <th className="py-2 pr-2 text-right">Yul</th>
                  <th className="py-2 pr-2 text-center">★ Dour.</th>
                  <th className="py-2 text-center">★ Negr.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-clover-border/50">
                {missions.map((m, idx) => (
                  <tr key={m.missionId || idx}>
                    <td className="py-2 pr-2 font-mono text-slate-400">{m.date || '—'}</td>
                    <td className="py-2 pr-2">
                      <div className="font-semibold text-white">{m.title}</div>
                      {m.notes && <div className="text-[10px] text-slate-400">{m.notes}</div>}
                    </td>
                    <td className="py-2 pr-2 font-mono text-clover-goldLight">{m.rank}</td>
                    <td className="py-2 pr-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          m.status === 'Concluída'
                            ? 'bg-clover-emerald/15 text-clover-emeraldLight'
                            : m.status === 'Falhou'
                            ? 'bg-clover-crimson/20 text-red-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-2 pr-2 text-right font-mono">{m.xp || 0}</td>
                    <td className="py-2 pr-2 text-right font-mono text-clover-goldLight">
                      {m.yul || 0} {SYSTEM_INFO.currencySymbol}
                    </td>
                    <td className="py-2 pr-2 text-center font-mono text-clover-goldLight">
                      {m.starsGold || 0}
                    </td>
                    <td className="py-2 text-center font-mono text-red-400">{m.starsBlack || 0}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-clover-gold/30 font-mono font-bold text-slate-200">
                <tr>
                  <td colSpan={4} className="py-2 text-right pr-3 text-slate-400">
                    Totais do Diário:
                  </td>
                  <td className="py-2 pr-2 text-right">{calc.guild.missionTotals.xpFromMissions}</td>
                  <td className="py-2 pr-2 text-right text-clover-goldLight">
                    {calc.guild.missionTotals.yulFromMissions} {SYSTEM_INFO.currencySymbol}
                  </td>
                  <td className="py-2 pr-2 text-center text-clover-goldLight">
                    {calc.guild.missionTotals.starsGoldFromMissions}
                  </td>
                  <td className="py-2 text-center text-red-400">
                    {calc.guild.missionTotals.starsBlackFromMissions}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
