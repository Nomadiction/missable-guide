type Numbers = Record<string, number>;

// Numbers by id changed on two devices: the other device's numbers, with each one changed here joined to its own. An
// id that comes to 0 is left out, since nothing is marked under it.
export function joinNumberChanges(
  base: Numbers,
  own: Numbers,
  other: Numbers,
  joinOne: (base: number, own: number, other: number) => number,
): Numbers {
  const joined = { ...other };
  for (const id of new Set([...Object.keys(base), ...Object.keys(own)])) {
    const [before, now] = [base[id] ?? 0, own[id] ?? 0];
    if (before !== now) {
      joined[id] = joinOne(before, now, other[id] ?? 0);
    }
  }
  return Object.fromEntries(Object.entries(joined).filter(([, number]) => number > 0));
}
