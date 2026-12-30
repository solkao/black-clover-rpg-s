import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, paths } from '../lib/firebase';
import { createDefaultSheet } from '../lib/sheetDefaults';

function getTimeMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  if (typeof ts === 'number') return ts;
  return 0;
}

/**
 * Listener em tempo real para fichas pessoais do usuário.
 * Ordenação feita no cliente para evitar dependência de índices compostos no Firestore.
 * Sempre retorna a função unsubscribe para limpeza no unmount.
 */
export function subscribePersonalSheets(userId, onData, onError) {
  if (!isFirebaseConfigured || !db || !userId) {
    onData([]);
    return () => {};
  }

  const colRef = collection(db, paths.personalSheets(userId));
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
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
 * Cria uma nova ficha pessoal no Firestore sob artifacts/{appId}/users/{userId}/sheets
 */
export async function createPersonalSheet(userId, sheetData) {
  if (!isFirebaseConfigured || !db || !userId) {
    throw new Error('Firebase não configurado ou usuário não autenticado.');
  }
  const { id, createdAt, updatedAt, ...cleanData } = sheetData;
  const colRef = collection(db, paths.personalSheets(userId));
  const payload = {
    ...cleanData,
    ownerId: userId,
    campaignId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const docRef = await addDoc(colRef, payload);
  return docRef.id;
}

/**
 * Atualização granular de campos da ficha pessoal (usar com debounce em edições contínuas).
 */
export async function updatePersonalSheet(userId, sheetId, patch) {
  if (!isFirebaseConfigured || !db || !userId || !sheetId) return;
  const { id, createdAt, ownerId, ...safePatch } = patch;
  const docRef = doc(db, paths.personalSheets(userId), sheetId);
  await updateDoc(docRef, {
    ...safePatch,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Duplica uma ficha pessoal existente.
 */
export async function duplicatePersonalSheet(userId, sheet) {
  const { id, createdAt, updatedAt, ...rest } = sheet;
  return createPersonalSheet(userId, {
    ...rest,
    name: `${rest.name || 'Cavaleiro Mágico'} (Cópia)`,
  });
}

/**
 * Exclui uma ficha pessoal do Firestore.
 */
export async function deletePersonalSheet(userId, sheetId) {
  if (!isFirebaseConfigured || !db || !userId || !sheetId) return;
  const docRef = doc(db, paths.personalSheets(userId), sheetId);
  await deleteDoc(docRef);
}

/**
 * Exporta a ficha em JSON para contingência offline e portabilidade.
 */
export function exportSheetToJson(sheet) {
  const { id, createdAt, updatedAt, ...portable } = sheet;
  const exportPayload = {
    format: 'black-clover-rpg-s-sheet',
    schemaVersion: portable.schemaVersion || '2.1',
    exportedAt: new Date().toISOString(),
    sheet: portable,
  };
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const slug = (portable.name || 'ficha')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bc-ficha-${slug || 'personagem'}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Valida e normaliza um JSON importado sobre o schema padrão da Ficha 2.1.
 */
export function parseImportedSheetJson(rawText, { ownerId, ownerName = '' }) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Arquivo JSON inválido ou corrompido.');
  }

  const source = parsed?.sheet && typeof parsed.sheet === 'object' ? parsed.sheet : parsed;
  if (!source || typeof source !== 'object' || !source.name) {
    throw new Error('O JSON não parece ser uma ficha válida de BLACK CLOVER RPG S.');
  }

  const defaults = createDefaultSheet({ ownerId, ownerName, campaignId: null });
  const merged = {
    ...defaults,
    ...source,
    ownerId,
    ownerName: ownerName || source.ownerName || '',
    campaignId: null,
    attributes: {
      ...defaults.attributes,
      ...(source.attributes || {}),
    },
    skills: {
      ...defaults.skills,
      ...(source.skills || {}),
    },
    armor: {
      ...defaults.armor,
      ...(source.armor || {}),
    },
    shield: {
      ...defaults.shield,
      ...(source.shield || {}),
    },
    focus: {
      ...defaults.focus,
      ...(source.focus || {}),
    },
    profile: {
      ...defaults.profile,
      ...(source.profile || {}),
    },
    spells: Array.isArray(source.spells) ? source.spells : [],
    weapons: Array.isArray(source.weapons) ? source.weapons : [],
    alchemy: Array.isArray(source.alchemy) ? source.alchemy : [],
    inventory: Array.isArray(source.inventory) ? source.inventory : [],
    abilityIds: Array.isArray(source.abilityIds) ? source.abilityIds : [],
    defectIds: Array.isArray(source.defectIds) ? source.defectIds : [],
    missionsLog: Array.isArray(source.missionsLog) ? source.missionsLog : [],
  };

  delete merged.id;
  delete merged.createdAt;
  delete merged.updatedAt;
  return merged;
}
