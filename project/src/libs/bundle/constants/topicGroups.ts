// The groups of TopicGroup in scripts/fact_dataset.py, in the same order. The bundle lists them, the interface names them.
export const TOPIC_GROUPS = [
  'story',
  'money',
  'completion',
  'activities',
  'vehicles',
  'combat',
  'systems',
  'world',
  'controls',
] as const;

export type TopicGroup = (typeof TOPIC_GROUPS)[number];
