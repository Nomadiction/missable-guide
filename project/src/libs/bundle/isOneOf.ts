// The bundle keeps its vocabulary as text, so a newer bundle can carry a value this build cannot name.
export function isOneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}
