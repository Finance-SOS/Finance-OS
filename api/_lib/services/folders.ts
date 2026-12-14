import { FolderModel, IncomeModel, TransactionModel } from '../models/finance.js';
import { sanitizeHexColor } from '../validators/primitives.js';
import { sanitizeFolderName } from '../validators/finance.js';
import { bumpSyncVersion } from '../syncBump.js';
import type { ServiceResponse } from './helpers.js';

// ============================================================
// FOLDERS SERVICES (race-free rename + color preservation)
// ============================================================

export async function listFoldersService(userId: string): Promise<ServiceResponse> {
  const [storedFolders, txGroups, incGroups] = await Promise.all([
    FolderModel.find({ userId }).sort({ name: 1 }).lean(),
    TransactionModel.distinct('group', { userId, group: { $nin: [null, ''] } }),
    IncomeModel.distinct('group', { userId, group: { $nin: [null, ''] } }),
  ]);

  const map = new Map<string, { id?: string; name: string; color: string }>();
  storedFolders.forEach((f) => {
    if (f.name?.trim()) {
      map.set(f.name.trim(), { id: f._id?.toString(), name: f.name.trim(), color: f.color || '#6366f1' });
    }
  });
  [...txGroups, ...incGroups].forEach((g) => {
    const clean = typeof g === 'string' ? g.trim() : '';
    if (clean && !map.has(clean)) {
      map.set(clean, { name: clean, color: '#6366f1' });
    }
  });

  return { status: 200, body: Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)) };
}

export async function createFolderService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const name = sanitizeFolderName(body.name);
  if (!name) return { status: 400, body: { error: 'Nome da pasta inválido' } };

  const color = sanitizeHexColor(body.color, '#6366f1');
  const folder = await FolderModel.findOneAndUpdate(
    { userId, name },
    { $set: { userId, name, color } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
  await bumpSyncVersion(userId, 'folders');
  return { status: 201, body: folder.toJSON() };
}

export async function renameFolderService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const oldName = sanitizeFolderName(body.oldName);
  const newName = sanitizeFolderName(body.newName);
  if (!oldName || !newName) {
    return { status: 400, body: { error: 'Informe o nome atual e o novo nome da pasta' } };
  }

  const incomingColor = typeof body.color === 'string' && body.color.trim()
    ? sanitizeHexColor(body.color, '#6366f1')
    : undefined;

  if (oldName === newName) {
    // Apenas atualização de cor ou no-op — nunca deletar o próprio registro!
    const existing = await FolderModel.findOne({ userId, name: oldName }).lean();
    const resolvedColor = incomingColor || existing?.color || '#6366f1';
    const updated = await FolderModel.findOneAndUpdate(
      { userId, name: oldName },
      { $set: { userId, name: oldName, color: resolvedColor } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    await bumpSyncVersion(userId, 'folders');
    return { status: 200, body: { oldName, newName, folder: updated.toJSON(), message: 'Pasta atualizada com sucesso' } };
  }

  // Lê a cor atual antes de remover o registro antigo para preservá-la
  const previousFolder = await FolderModel.findOne({ userId, name: oldName }).select('color').lean();
  const preservedColor = incomingColor || previousFolder?.color || '#6366f1';

  await FolderModel.findOneAndUpdate(
    { userId, name: newName },
    { $set: { userId, name: newName, color: preservedColor } },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  await Promise.all([
    FolderModel.deleteOne({ userId, name: oldName }),
    TransactionModel.updateMany({ userId, group: oldName }, { $set: { group: newName } }),
    IncomeModel.updateMany({ userId, group: oldName }, { $set: { group: newName } }),
    bumpSyncVersion(userId, 'folders', 'transactions', 'incomes'),
  ]);

  return { status: 200, body: { oldName, newName, message: 'Pasta renomeada com sucesso' } };
}

export async function deleteFolderService(userId: string, rawName: string): Promise<ServiceResponse> {
  const name = sanitizeFolderName(rawName);
  if (!name) return { status: 400, body: { error: 'Nome da pasta obrigatório' } };

  await Promise.all([
    FolderModel.deleteMany({ userId, name }),
    TransactionModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
    IncomeModel.updateMany({ userId, group: name }, { $set: { group: '' } }),
    bumpSyncVersion(userId, 'folders', 'transactions', 'incomes'),
  ]);
  return { status: 200, body: { message: 'Pasta excluída e desvinculada com sucesso' } };
}
