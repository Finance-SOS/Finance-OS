export interface ServiceResponse<T = unknown> {
  status: number;
  body: T;
}

export function stripLeanMeta<T extends Record<string, unknown>>(
  doc: T
): Omit<T, '_id' | '__v'> & { id: string } {
  const { _id, __v, ...rest } = doc;
  return {
    ...rest,
    id: String(rest.id || _id || ''),
  } as Omit<T, '_id' | '__v'> & { id: string };
}
