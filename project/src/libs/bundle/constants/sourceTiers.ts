// Tiers in the order of trust, as in docs/research/01-source-inventory.md. Tier E (forums, videos) gives signals
// only and never reaches the bundle.
export const SOURCE_TIERS = ['A', 'B', 'C', 'D'] as const;
export type SourceTier = (typeof SOURCE_TIERS)[number];
