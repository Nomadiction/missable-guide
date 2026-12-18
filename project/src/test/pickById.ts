// A fixture record by id. A missing id fails the test at once instead of passing undefined along.
export function pickById<T extends { id: string }>(records: T[], id: string): T {
  const record = records.find((candidate) => candidate.id === id);
  if (!record) {
    throw new Error(`The fixture has no record "${id}".`);
  }
  return record;
}
