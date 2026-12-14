import {
  FuturePurchaseModel,
  NoteModel,
  SavingsGoalModel,
} from '../models/workspace.js';
import { decryptField, encryptField } from '../crypto.js';
import { isStrictObjectId } from '../validators/primitives.js';
import {
  sanitizeFuturePurchasePayload,
  sanitizeNotePayload,
  sanitizeSavingsGoalPayload,
} from '../validators/workspace.js';
import { bumpSyncVersion } from '../syncBump.js';
import { stripLeanMeta, type ServiceResponse } from './helpers.js';

// ============================================================
// WORKSPACE SERVICES (Notes, Future Purchases, Savings Goals)
// ============================================================

export async function listNotesService(userId: string): Promise<ServiceResponse> {
  const notes = await NoteModel.find({ userId }).sort({ pinned: -1, updatedAt: -1 }).lean();
  return {
    status: 200,
    body: notes.map((n) => {
      const cleaned = stripLeanMeta(n as unknown as Record<string, unknown>);
      if (typeof cleaned.content === 'string') {
        cleaned.content = decryptField(cleaned.content) ?? '';
      }
      return cleaned;
    }),
  };
}

export async function createNoteService(userId: string, body: Record<string, unknown>): Promise<ServiceResponse> {
  const sanitized = sanitizeNotePayload(body, { partial: false });
  const payload = {
    ...sanitized,
    ...(typeof sanitized.content === 'string' ? { content: encryptField(sanitized.content) } : {}),
  };
  const saved = await new NoteModel({ userId, ...payload }).save();
  await bumpSyncVersion(userId, 'notes');
  return { status: 201, body: saved.toJSON() };
}

export async function updateNoteService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de nota inválido' } };
  const updateData = sanitizeNotePayload(body, { partial: true });
  if (typeof updateData.content === 'string') {
    updateData.content = encryptField(updateData.content);
  }
  const updated = await NoteModel.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateData },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) return { status: 404, body: { error: 'Nota não encontrada' } };
  await bumpSyncVersion(userId, 'notes');
  return { status: 200, body: updated.toJSON() };
}

export async function deleteNoteService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de nota inválido' } };
  await Promise.all([
    NoteModel.deleteOne({ _id: id, userId }),
    bumpSyncVersion(userId, 'notes'),
  ]);
  return { status: 200, body: { message: 'Nota excluída com sucesso' } };
}

export async function listFuturePurchasesService(userId: string): Promise<ServiceResponse> {
  const items = await FuturePurchaseModel.find({ userId }).sort({ targetDate: 1, createdAt: -1 }).lean();
  return { status: 200, body: items.map((i) => stripLeanMeta(i as unknown as Record<string, unknown>)) };
}

export async function createFuturePurchaseService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const { data: sanitized, error: validationErr } = sanitizeFuturePurchasePayload(body, { partial: false });
  if (validationErr || !sanitized) {
    return { status: 400, body: { error: validationErr || 'Dados inválidos' } };
  }
  const saved = await new FuturePurchaseModel({ userId, ...sanitized }).save();
  await bumpSyncVersion(userId, 'futurePurchases');
  return { status: 201, body: saved.toJSON() };
}

export async function updateFuturePurchaseService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID inválido' } };
  const { data: updateData, error: validationErr } = sanitizeFuturePurchasePayload(body, { partial: true });
  if (validationErr || !updateData) {
    return { status: 400, body: { error: validationErr || 'Dados inválidos' } };
  }
  const updated = await FuturePurchaseModel.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateData },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) return { status: 404, body: { error: 'Item não encontrado' } };
  await bumpSyncVersion(userId, 'futurePurchases');
  return { status: 200, body: updated.toJSON() };
}

export async function deleteFuturePurchaseService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID inválido' } };
  await Promise.all([
    FuturePurchaseModel.deleteOne({ _id: id, userId }),
    bumpSyncVersion(userId, 'futurePurchases'),
  ]);
  return { status: 200, body: { message: 'Compra planejada excluída com sucesso' } };
}

export async function listSavingsGoalsService(userId: string): Promise<ServiceResponse> {
  const goals = await SavingsGoalModel.find({ userId }).sort({ createdAt: -1 }).lean();
  return { status: 200, body: goals.map((g) => stripLeanMeta(g as unknown as Record<string, unknown>)) };
}

export async function createSavingsGoalService(
  userId: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  const sanitized = sanitizeSavingsGoalPayload(body, { partial: false });
  const saved = await new SavingsGoalModel({ userId, ...sanitized }).save();
  await bumpSyncVersion(userId, 'savingsGoals');
  return { status: 201, body: saved.toJSON() };
}

export async function updateSavingsGoalService(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de meta inválido' } };
  const updateData = sanitizeSavingsGoalPayload(body, { partial: true });
  const updated = await SavingsGoalModel.findOneAndUpdate(
    { _id: id, userId },
    { $set: updateData },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) return { status: 404, body: { error: 'Meta de economia não encontrada' } };
  await bumpSyncVersion(userId, 'savingsGoals');
  return { status: 200, body: updated.toJSON() };
}

export async function deleteSavingsGoalService(userId: string, id: string): Promise<ServiceResponse> {
  if (!isStrictObjectId(id)) return { status: 400, body: { error: 'ID de meta inválido' } };
  await Promise.all([
    SavingsGoalModel.deleteOne({ _id: id, userId }),
    bumpSyncVersion(userId, 'savingsGoals'),
  ]);
  return { status: 200, body: { message: 'Meta de economia excluída com sucesso' } };
}
