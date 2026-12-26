// One collection counted on two devices. The same find may be counted on both, so two rises give the larger number,
// while a number lowered here is lowered by as much there.
export function joinCount(base: number, own: number, other: number): number {
  return own > base ? Math.max(own, other) : Math.max(0, other - (base - own));
}
