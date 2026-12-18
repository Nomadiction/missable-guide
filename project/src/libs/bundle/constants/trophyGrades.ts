// Grades of scripts/trophy_reference.py, from the rarest. The trophies screen shows them in this order.
export const TROPHY_GRADES = ['platinum', 'gold', 'silver', 'bronze'] as const;

export type TrophyGrade = (typeof TROPHY_GRADES)[number];
