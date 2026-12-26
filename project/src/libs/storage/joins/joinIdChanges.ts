// A list of ids changed on two devices: the other device's list with what was added and removed here since both lists
// were the same.
export function joinIdChanges(base: string[], own: string[], other: string[]): string[] {
  const kept = other.filter((id) => own.includes(id) || !base.includes(id));
  return [...kept, ...own.filter((id) => !base.includes(id) && !other.includes(id))];
}
