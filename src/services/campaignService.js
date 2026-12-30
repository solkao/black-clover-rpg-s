import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, paths } from '../lib/firebase';
import { createDefaultCampaign } from '../lib/sheetDefaults';

function getTimeMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (typeof ts === 'number') return ts;
  return 0;
}

export function isUserCampaignGm(campaign, user) {
  if (!campaign || !user?.uid) return false;
  return campaign.gmId === user.uid;
}

export function isUserCampaignCoGm(campaign, user) {
  if (!campaign || !user?.uid) return false;
  const emailLower = (user.email || '').toLowerCase();
  const inIds = Array.isArray(campaign.coGmIds) && campaign.coGmIds.includes(user.uid);
  const inEmails =
    emailLower !== '' &&
    Array.isArray(campaign.coGmEmails) &&
    campaign.coGmEmails.includes(emailLower);
  return inIds || inEmails;
}

export function isUserCampaignStaff(campaign, user) {
  return isUserCampaignGm(campaign, user) || isUserCampaignCoGm(campaign, user);
}

/**
 * Listener único para todas as campanhas do usuário (Mestre, Co-Mestre ou Jogador).
 * Usa where('memberIds', 'array-contains', userId) compatível com allow list das Rules.
 */
export function subscribeUserCampaigns(userId, onData, onError) {
  if (!isFirebaseConfigured || !db || !userId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, paths.campaigns()),
    where('memberIds', 'array-contains', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((snap) => ({
        id: snap.id,
        ...snap.data(),
      }));
      list.sort((a, b) => getTimeMs(b.updatedAt) - getTimeMs(a.updatedAt));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Cria campanha inicializando rigorosamente memberIds, coGmIds, coGmEmails e memberProfiles.
 */
export async function createCampaign(user, { title, description = '', bannerUrl = '', mode = 'standard', optionalRules = {} }) {
  if (!isFirebaseConfigured || !db || !user?.uid) {
    throw new Error('Faça login com Google para criar uma mesa.');
  }

  const payload = createDefaultCampaign({
    gmId: user.uid,
    gmProfile: user,
    title: title.trim() || 'Nova Campanha de Clover',
    description: description.trim(),
    mode,
    optionalRules,
  });

  // Guardrail: nunca salvar Base64 pesado no documento raiz da campanha
  payload.bannerUrl = bannerUrl && !bannerUrl.startsWith('data:') ? bannerUrl.trim() : '';
  payload.createdAt = serverTimestamp();
  payload.updatedAt = serverTimestamp();

  const ref = await addDoc(collection(db, paths.campaigns()), payload);
  return ref.id;
}

/**
 * Entra em uma mesa usando código de Jogador (BC-XXXXXX) ou Co-Mestre (BC-XXXXXX-GM...).
 * Usa limit(1) conforme exigido pela regra allow list das Firestore Security Rules.
 */
export async function joinCampaignByCode(user, rawCode) {
  if (!isFirebaseConfigured || !db || !user?.uid) {
    throw new Error('Faça login com Google para entrar em uma mesa.');
  }
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) throw new Error('Digite um código de convite válido (ex.: BC-XXXXXX).');

  const colRef = collection(db, paths.campaigns());

  // 1) Tenta código de Jogador
  let snap = await getDocs(query(colRef, where('joinCode', '==', code), limit(1)));
  let role = 'player';

  // 2) Se não achou, tenta código de Co-Mestre
  if (snap.empty) {
    snap = await getDocs(query(colRef, where('coGmCode', '==', code), limit(1)));
    role = 'co_gm';
  }

  if (snap.empty) {
    throw new Error('Nenhuma mesa encontrada com este código. Verifique se digitou corretamente.');
  }

  const campaignDoc = snap.docs[0];
  const cData = campaignDoc.data();
  const isAlreadyGm = cData.gmId === user.uid;

  const profileObj = {
    name: user.displayName || user.email || 'Cavaleiro',
    email: (user.email || '').toLowerCase(),
    photoURL: user.photoURL || '',
    role: isAlreadyGm ? 'gm' : role,
  };

  const updatePayload = {
    memberIds: arrayUnion(user.uid),
    [`memberProfiles.${user.uid}`]: profileObj,
    updatedAt: serverTimestamp(),
  };

  if (role === 'co_gm' && !isAlreadyGm) {
    updatePayload.coGmIds = arrayUnion(user.uid);
  }

  await updateDoc(doc(db, paths.campaigns(), campaignDoc.id), updatePayload);
  return { campaignId: campaignDoc.id, title: cData.title, role: isAlreadyGm ? 'gm' : role };
}

/**
 * Atualização de metadados da campanha pelo Mestre/Co-Mestre.
 */
export async function updateCampaignMetadata(campaignId, patch) {
  if (!isFirebaseConfigured || !db || !campaignId) return;
  const safe = { ...patch };
  if (typeof safe.bannerUrl === 'string' && safe.bannerUrl.startsWith('data:')) {
    delete safe.bannerUrl;
  }
  if (Array.isArray(safe.coGmEmails)) {
    safe.coGmEmails = [...new Set(safe.coGmEmails.map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
  }
  delete safe.id;
  delete safe.gmId;
  delete safe.createdAt;

  await updateDoc(doc(db, paths.campaigns(), campaignId), {
    ...safe,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Sair de uma mesa (jogadores e co-mestres).
 */
export async function leaveCampaign(campaignId, userId) {
  if (!isFirebaseConfigured || !db || !campaignId || !userId) return;
  await updateDoc(doc(db, paths.campaigns(), campaignId), {
    memberIds: arrayRemove(userId),
    coGmIds: arrayRemove(userId),
    [`memberProfiles.${userId}`]: deleteField(),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Excluir mesa (exclusivo do criador gmId).
 */
export async function deleteCampaign(campaignId) {
  if (!isFirebaseConfigured || !db || !campaignId) return;
  await deleteDoc(doc(db, paths.campaigns(), campaignId));
}

// ============================================================================
// FICHAS DA CAMPANHA (artifacts/{appId}/campaigns/{campaignId}/sheets)
// ============================================================================

export function subscribeCampaignSheets(campaignId, onData, onError) {
  if (!isFirebaseConfigured || !db || !campaignId) {
    onData([]);
    return () => {};
  }
  const colRef = collection(db, paths.campaignSheets(campaignId));
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((s) => ({ id: s.id, ...s.data() }));
      list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Cria ficha vinculada à campanha.
 * Jogadores comuns sempre iniciam com xp=0, starsGold=0, starsBlack=0 e missionsLog=[]
 * para cumprir integralmente as Firestore Rules anti-trapaça.
 */
export async function createCampaignSheet(campaignId, user, sheetData, { isGmOrCoGm = false } = {}) {
  if (!isFirebaseConfigured || !db || !campaignId || !user?.uid) {
    throw new Error('Sessão ou campanha inválida.');
  }
  const { id, createdAt, updatedAt, ...clean } = sheetData;
  const payload = {
    ...clean,
    ownerId: clean.ownerId && isGmOrCoGm ? clean.ownerId : user.uid,
    ownerName: clean.ownerName || user.displayName || user.email || '',
    campaignId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (!isGmOrCoGm) {
    payload.ownerId = user.uid;
    payload.level = 1;
    payload.xp = 0;
    payload.starsGold = 0;
    payload.starsBlack = 0;
    payload.missionsLog = [];
  }

  const ref = await addDoc(collection(db, paths.campaignSheets(campaignId)), payload);
  return ref.id;
}

export async function updateCampaignSheet(campaignId, sheetId, patch) {
  if (!isFirebaseConfigured || !db || !campaignId || !sheetId) return;
  const { id, createdAt, ownerId, ...safePatch } = patch;
  await updateDoc(doc(db, paths.campaignSheets(campaignId), sheetId), {
    ...safePatch,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCampaignSheet(campaignId, sheetId) {
  if (!isFirebaseConfigured || !db || !campaignId || !sheetId) return;
  await deleteDoc(doc(db, paths.campaignSheets(campaignId), sheetId));
}

// ============================================================================
// SUBCOLEÇÃO ROLLS (Missões + Rolagens de Dados + VTT na Etapa 5)
// Listener único por campanha para evitar duplicação de leituras!
// ============================================================================

export function subscribeCampaignRolls(campaignId, onData, onError) {
  if (!isFirebaseConfigured || !db || !campaignId) {
    onData([]);
    return () => {};
  }
  const colRef = collection(db, paths.campaignRolls(campaignId));
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((s) => ({ id: s.id, ...s.data() }));
      list.sort((a, b) => getTimeMs(b.createdAt) - getTimeMs(a.createdAt));
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function emitCampaignRoll(campaignId, user, characterName, rollResult) {
  if (!isFirebaseConfigured || !db || !campaignId || !user?.uid) return;
  await addDoc(collection(db, paths.campaignRolls(campaignId)), {
    type: 'dice_roll',
    authorId: user.uid,
    authorName: user.displayName || user.email || 'Jogador',
    characterName: characterName || user.displayName || 'Cavaleiro',
    label: rollResult.label,
    kind: rollResult.kind,
    mode: rollResult.mode || 'normal',
    rolls: rollResult.rolls || [],
    bonus: rollResult.bonus || 0,
    total: rollResult.total || 0,
    isCrit: Boolean(rollResult.isCrit),
    isFumble: Boolean(rollResult.isFumble),
    createdAt: serverTimestamp(),
  });
}
