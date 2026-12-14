import type { Model } from 'mongoose';
import {
  MAX_BULK_ITEMS,
  isRecurringSeriesId,
  isStrictObjectId,
} from '../validators/primitives.js';
import { sanitizeFinancialEntry } from '../validators/finance.js';
import { bumpSyncVersion, type SyncDomain } from '../syncBump.js';
import { stripLeanMeta, type ServiceResponse } from './helpers.js';

export interface FinancialEntryCrudConfig {
  model: Model<any>;
  entryType: 'expense' | 'income';
  syncDomain: SyncDomain;
  extraFilter?: Record<string, unknown>;
  invalidIdError: string;
  notFoundError: string;
  alreadyDeletedMessage: string;
  deletedMessage: string;
  beforeList?: (userId: string) => Promise<unknown>;
  skipImportItem?: (obj: Record<string, unknown>) => boolean;
}

export function createFinancialEntryServices(config: FinancialEntryCrudConfig) {
  const {
    model,
    entryType,
    syncDomain,
    extraFilter = {},
    invalidIdError,
    notFoundError,
    alreadyDeletedMessage,
    deletedMessage,
    beforeList,
    skipImportItem,
  } = config;

  async function list(userId: string): Promise<ServiceResponse> {
    if (beforeList) {
      await beforeList(userId);
    }
    // Substitui comprovantes base64 (até 2MB cada) por sentinel '__deferred__' na listagem
    // para evitar payloads gigantes e estouro do limite de 4,5MB da Vercel; URLs/textos curtos seguem intactos.
    const docs = await model.aggregate([
      { $match: { userId, ...extraFilter } },
      { $sort: { date: -1 } },
      {
        $set: {
          attachment: {
            $cond: [
              { $eq: [{ $substrCP: [{ $ifNull: ['$attachment', ''] }, 0, 11] }, 'data:image/'] },
              '__deferred__',
              '$attachment',
            ],
          },
        },
      },
    ]);

    const mapped = docs.map((doc) => ({
      ...stripLeanMeta(doc as unknown as Record<string, unknown>),
      type: entryType,
    }));
    return { status: 200, body: mapped };
  }

  async function getAttachment(userId: string, id: string): Promise<ServiceResponse> {
    if (!isStrictObjectId(id)) {
      return { status: 400, body: { error: invalidIdError } };
    }
    const doc = await model
      .findOne({ _id: id, userId, ...extraFilter })
      .select('attachment')
      .lean<{ attachment?: string }>();
    if (!doc) {
      return { status: 404, body: { error: notFoundError } };
    }
    return { status: 200, body: { id, attachment: doc.attachment || '' } };
  }

  async function create(
    userId: string,
    body: Record<string, unknown>
  ): Promise<ServiceResponse> {
    const sanitized = sanitizeFinancialEntry(body, entryType);
    if (sanitized.error) return { status: 400, body: { error: sanitized.error } };

    const newDoc = new model({ ...sanitized.data, userId });
    const savedDoc = await newDoc.save();
    await bumpSyncVersion(userId, syncDomain);
    return { status: 201, body: savedDoc.toJSON() };
  }

  async function update(
    userId: string,
    id: string,
    body: Record<string, unknown>
  ): Promise<ServiceResponse> {
    if (!isStrictObjectId(id)) {
      return { status: 400, body: { error: invalidIdError } };
    }

    const sanitized = sanitizeFinancialEntry(body, entryType, { partial: true });
    if (sanitized.error) return { status: 400, body: { error: sanitized.error } };

    const updatedDoc = await model.findOneAndUpdate(
      { _id: id, userId, ...extraFilter },
      { $set: sanitized.data },
      { returnDocument: 'after', runValidators: true }
    );
    if (!updatedDoc) {
      return { status: 404, body: { error: notFoundError } };
    }
    await bumpSyncVersion(userId, syncDomain);
    return { status: 200, body: updatedDoc.toJSON() };
  }

  async function remove(userId: string, id: string): Promise<ServiceResponse> {
    if (!isStrictObjectId(id)) {
      return { status: 400, body: { error: invalidIdError } };
    }

    const docToDelete = await model
      .findOneAndDelete({ _id: id, userId, ...extraFilter })
      .select('recurrence')
      .lean<{ recurrence?: string }>();
    if (!docToDelete) {
      return { status: 200, body: { message: alreadyDeletedMessage } };
    }

    const rec = docToDelete.recurrence;
    if (isRecurringSeriesId(rec)) {
      const cascadeTasks: Array<Promise<unknown>> = [
        model.deleteMany({ recurrence: rec, userId, ...extraFilter }),
      ];
      if (isStrictObjectId(rec)) {
        cascadeTasks.push(model.deleteOne({ _id: rec, userId, ...extraFilter }));
      }
      await Promise.all(cascadeTasks);
    } else {
      await model.deleteMany({ recurrence: id, userId, ...extraFilter });
    }

    await bumpSyncVersion(userId, syncDomain);
    return { status: 200, body: { message: deletedMessage } };
  }

  async function bulkImport(userId: string, body: unknown): Promise<ServiceResponse> {
    const rawItems = Array.isArray(body)
      ? body
      : Array.isArray((body as Record<string, unknown>)?.items)
        ? ((body as Record<string, unknown>).items as unknown[])
        : [];

    if (rawItems.length > MAX_BULK_ITEMS) {
      return {
        status: 400,
        body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por importação excedido.` },
      };
    }

    const validDocs: Record<string, unknown>[] = [];
    for (const item of rawItems) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (skipImportItem?.(obj)) continue;
      const sanitized = sanitizeFinancialEntry(obj, entryType);
      if (!sanitized.error && sanitized.data) {
        validDocs.push({ ...sanitized.data, userId });
      }
    }

    if (validDocs.length > 0) {
      await model.insertMany(validDocs, { ordered: false });
      await bumpSyncVersion(userId, syncDomain);
    }
    return { status: 201, body: { importedCount: validDocs.length } };
  }

  async function bulkUpdate(
    userId: string,
    body: Record<string, unknown>
  ): Promise<ServiceResponse> {
    const ids = Array.isArray(body.ids) ? (body.ids as string[]) : [];
    if (ids.length > MAX_BULK_ITEMS) {
      return {
        status: 400,
        body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por atualização em lote excedido.` },
      };
    }
    const validIds = ids.filter((id) => isStrictObjectId(id));
    const sanitized = sanitizeFinancialEntry(
      (body.updates as Record<string, unknown>) || {},
      entryType,
      { partial: true }
    );
    if (sanitized.error) return { status: 400, body: { error: sanitized.error } };
    if (validIds.length === 0) return { status: 200, body: { modifiedCount: 0 } };

    const result = await model.updateMany(
      { _id: { $in: validIds }, userId, ...extraFilter },
      { $set: sanitized.data }
    );
    if (result.modifiedCount > 0) {
      await bumpSyncVersion(userId, syncDomain);
    }
    return { status: 200, body: { modifiedCount: result.modifiedCount } };
  }

  async function bulkDelete(
    userId: string,
    body: Record<string, unknown>
  ): Promise<ServiceResponse> {
    const ids = Array.isArray(body.ids) ? (body.ids as string[]) : [];
    if (ids.length > MAX_BULK_ITEMS) {
      return {
        status: 400,
        body: { error: `Limite máximo de ${MAX_BULK_ITEMS} itens por exclusão em lote excedido.` },
      };
    }
    const validIds = ids.filter((id) => isStrictObjectId(id));
    if (validIds.length === 0) return { status: 200, body: { deletedCount: 0 } };

    const docs = await model
      .find({
        _id: { $in: validIds },
        userId,
        ...extraFilter,
      })
      .select('_id recurrence')
      .lean<Array<{ _id: { toString(): string }; recurrence?: unknown }>>();

    const seriesIds = new Set<string>();
    docs.forEach((doc) => {
      const rec = doc.recurrence;
      seriesIds.add(isRecurringSeriesId(rec) ? rec : doc._id.toString());
    });

    const seriesObjectIds = Array.from(seriesIds).filter((id) => isStrictObjectId(id));
    const resDel = await model.deleteMany({
      userId,
      ...extraFilter,
      $or: [
        { _id: { $in: [...validIds, ...seriesObjectIds] } },
        { recurrence: { $in: Array.from(seriesIds) } },
      ],
    });
    if (resDel.deletedCount > 0) {
      await bumpSyncVersion(userId, syncDomain);
    }
    return { status: 200, body: { deletedCount: resDel.deletedCount } };
  }

  return { list, getAttachment, create, update, remove, bulkImport, bulkUpdate, bulkDelete };
}
