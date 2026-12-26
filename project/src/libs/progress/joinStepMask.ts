// The steps of one guide ticked on two devices: the other device's, plus those ticked here and less those cleared here.
export function joinStepMask(base: number, own: number, other: number): number {
  const ticked = own & ~base;
  const cleared = base & ~own;
  return (other | ticked) & ~cleared;
}
