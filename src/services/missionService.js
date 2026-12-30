import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, paths } from '../lib/firebase';

const ZERO_REWARD = { xp: 0, yul: 0, starsGold: 0, starsBlack: 0 };

const toNonNeg = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
};

/**
 * Regra oficial de efeito efetivo por Status (idêntica à Ficha 2.0):
 * - Concluída: entrega XP + Yul + Estrelas Douradas + Estrelas Negras
 * - Falhou: aplica apenas Estrelas Negras (penalidade/advertência)
 * - Em andamento: registra no Diário sem aplicar recompensas ainda (0)
 */
export function computeEffectiveReward({ status, xp, yul, starsGold, starsBlack }) {
  if (status === 'Concluída') {
    return {
      xp: toNonNeg(xp),
      yul: toNonNeg(yul),
      starsGold: toNonNeg(starsGold),
      starsBlack: toNonNeg(starsBlack),
    };
  }
  if (status === 'Falhou') {
    return {
      xp: 0,
      yul: 0,
      starsGold: 0,
      starsBlack: toNonNeg(starsBlack),
    };
  }
  return { ...ZERO_REWARD };
}

function buildDiaryEntry(missionId, payload) {
  return {
    missionId,
    date: payload.date || new Date().toLocaleDateString('pt-BR'),
    title: payload.title.trim(),
    rank: payload.rank || 'Rank D',
    status: payload.status || 'Concluída',
    xp: toNonNeg(payload.xp),
    yul: toNonNeg(payload.yul),
    starsGold: toNonNeg(payload.starsGold),
    starsBlack: toNonNeg(payload.starsBlack),
    notes: (payload.notes || '').trim(),
  };
}

/**
 * 1) ENTREGA DE NOVA MISSÃO (Batch atômico: cria doc GM-only + atualiza cada ficha participante)
 */
export async function deliverNewMission(campaignId, user, payload, allCampaignSheets) {
  if (!isFirebaseConfigured || !db || !campaignId || !user?.uid) {
    throw new Error('Firebase não configurado ou usuário não autenticado.');
  }

  const participantIds = [...new Set(payload.participantSheetIds || [])];
  if (participantIds.length === 0) {
    throw new Error('Selecione ao menos 1 ficha participante para registrar a missão.');
  }

  const batch = writeBatch(db);
  const missionRef = doc(collection(db, paths.campaignRolls(campaignId)));
  const missionId = missionRef.id;
  const effective = computeEffectiveReward(payload);
  const diaryEntry = buildDiaryEntry(missionId, payload);
  const appliedEffects = {};

  participantIds.forEach((sheetId) => {
    const sheet = allCampaignSheets.find((s) => s.id === sheetId);
    if (!sheet) return;

    appliedEffects[sheetId] = { ...effective };

    const nextXp = Math.max(0, Number(sheet.xp || 0) + effective.xp);
    const nextYul = Math.max(0, Number((Number(sheet.yul || 0) + effective.yul).toFixed(2)));
    const nextGold = Math.max(0, Number(sheet.starsGold || 0) + effective.starsGold);
    const nextBlack = Math.max(0, Number(sheet.starsBlack || 0) + effective.starsBlack);
    const prevLog = Array.isArray(sheet.missionsLog) ? sheet.missionsLog : [];
    const nextLog = [...prevLog.filter((m) => m.missionId !== missionId), diaryEntry];

    const sheetRef = doc(db, paths.campaignSheets(campaignId), sheetId);
    batch.update(sheetRef, {
      xp: nextXp,
      yul: nextYul,
      starsGold: nextGold,
      starsBlack: nextBlack,
      missionsLog: nextLog,
      updatedAt: serverTimestamp(),
    });
  });

  batch.set(missionRef, {
    type: 'campaign_mission',
    authorId: user.uid,
    authorName: user.displayName || user.email || 'Mestre',
    title: diaryEntry.title,
    date: diaryEntry.date,
    rank: diaryEntry.rank,
    status: diaryEntry.status,
    xp: diaryEntry.xp,
    yul: diaryEntry.yul,
    starsGold: diaryEntry.starsGold,
    starsBlack: diaryEntry.starsBlack,
    notes: diaryEntry.notes,
    participantSheetIds: participantIds,
    appliedEffects,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
  return missionId;
}

/**
 * 2) EDIÇÃO COM CÁLCULO DE DELTA (+/-) E ROLLBACK PARCIAL (se jogador for removido)
 */
export async function updateMissionWithDelta(campaignId, existingMission, updatedPayload, allCampaignSheets) {
  if (!isFirebaseConfigured || !db || !campaignId || !existingMission?.id) {
    throw new Error('Missão inválida para edição.');
  }

  const missionId = existingMission.id;
  const oldIds = existingMission.participantSheetIds || [];
  const newIds = [...new Set(updatedPayload.participantSheetIds || [])];
  if (newIds.length === 0) {
    throw new Error('Mantenha ao menos 1 participante ou use "Excluir Missão" para estornar totalmente.');
  }

  const affectedSheetIds = [...new Set([...oldIds, ...newIds])];
  const oldFallbackEffect = computeEffectiveReward(existingMission);
  const nextEffect = computeEffectiveReward(updatedPayload);
  const diaryEntry = buildDiaryEntry(missionId, updatedPayload);
  const nextAppliedEffects = {};

  const batch = writeBatch(db);

  affectedSheetIds.forEach((sheetId) => {
    const sheet = allCampaignSheets.find((s) => s.id === sheetId);
    const wasParticipant = oldIds.includes(sheetId);
    const isNowParticipant = newIds.includes(sheetId);

    const prevApplied = existingMission.appliedEffects?.[sheetId]
      ? existingMission.appliedEffects[sheetId]
      : wasParticipant
      ? oldFallbackEffect
      : ZERO_REWARD;

    const targetApplied = isNowParticipant ? nextEffect : ZERO_REWARD;
    if (isNowParticipant) {
      nextAppliedEffects[sheetId] = { ...targetApplied };
    }

    if (!sheet) return;

    const dXp = targetApplied.xp - (prevApplied.xp || 0);
    const dYul = targetApplied.yul - (prevApplied.yul || 0);
    const dGold = targetApplied.starsGold - (prevApplied.starsGold || 0);
    const dBlack = targetApplied.starsBlack - (prevApplied.starsBlack || 0);

    const nextXp = Math.max(0, Number(sheet.xp || 0) + dXp);
    const nextYul = Math.max(0, Number((Number(sheet.yul || 0) + dYul).toFixed(2)));
    const nextGold = Math.max(0, Number(sheet.starsGold || 0) + dGold);
    const nextBlack = Math.max(0, Number(sheet.starsBlack || 0) + dBlack);

    const prevLog = Array.isArray(sheet.missionsLog) ? sheet.missionsLog : [];
    let nextLog;
    if (!isNowParticipant) {
      nextLog = prevLog.filter((m) => m.missionId !== missionId);
    } else if (prevLog.some((m) => m.missionId === missionId)) {
      nextLog = prevLog.map((m) => (m.missionId === missionId ? diaryEntry : m));
    } else {
      nextLog = [...prevLog, diaryEntry];
    }

    const sheetRef = doc(db, paths.campaignSheets(campaignId), sheetId);
    batch.update(sheetRef, {
      xp: nextXp,
      yul: nextYul,
      starsGold: nextGold,
      starsBlack: nextBlack,
      missionsLog: nextLog,
      updatedAt: serverTimestamp(),
    });
  });

  const missionRef = doc(db, paths.campaignRolls(campaignId), missionId);
  batch.update(missionRef, {
    title: diaryEntry.title,
    date: diaryEntry.date,
    rank: diaryEntry.rank,
    status: diaryEntry.status,
    xp: diaryEntry.xp,
    yul: diaryEntry.yul,
    starsGold: diaryEntry.starsGold,
    starsBlack: diaryEntry.starsBlack,
    notes: diaryEntry.notes,
    participantSheetIds: newIds,
    appliedEffects: nextAppliedEffects,
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
}

/**
 * 3) ROLLBACK AUTOMÁTICO COMPLETO AO EXCLUIR MISSÃO
 */
export async function rollbackAndDeleteMission(campaignId, existingMission, allCampaignSheets) {
  if (!isFirebaseConfigured || !db || !campaignId || !existingMission?.id) return;

  const missionId = existingMission.id;
  const oldIds = existingMission.participantSheetIds || [];
  const oldFallbackEffect = computeEffectiveReward(existingMission);
  const batch = writeBatch(db);

  oldIds.forEach((sheetId) => {
    const sheet = allCampaignSheets.find((s) => s.id === sheetId);
    if (!sheet) return;

    const prevApplied = existingMission.appliedEffects?.[sheetId] || oldFallbackEffect;
    const nextXp = Math.max(0, Number(sheet.xp || 0) - (prevApplied.xp || 0));
    const nextYul = Math.max(0, Number((Number(sheet.yul || 0) - (prevApplied.yul || 0)).toFixed(2)));
    const nextGold = Math.max(0, Number(sheet.starsGold || 0) - (prevApplied.starsGold || 0));
    const nextBlack = Math.max(0, Number(sheet.starsBlack || 0) - (prevApplied.starsBlack || 0));
    const prevLog = Array.isArray(sheet.missionsLog) ? sheet.missionsLog : [];
    const nextLog = prevLog.filter((m) => m.missionId !== missionId);

    const sheetRef = doc(db, paths.campaignSheets(campaignId), sheetId);
    batch.update(sheetRef, {
      xp: nextXp,
      yul: nextYul,
      starsGold: nextGold,
      starsBlack: nextBlack,
      missionsLog: nextLog,
      updatedAt: serverTimestamp(),
    });
  });

  batch.delete(doc(db, paths.campaignRolls(campaignId), missionId));
  await batch.commit();
}
