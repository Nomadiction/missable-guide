import type { Fact, Trophy } from '../../../libs/bundle/bundleTypes';

// The fact that tells how to earn this one trophy. A fact about several trophies at once would name the others too.
export function findOwnFact(trophy: Trophy, trophies: Trophy[], facts: Fact[]): Fact | undefined {
  const ownId = trophy.facts.find((id) => !trophies.some((other) => other !== trophy && other.facts.includes(id)));
  return facts.find((fact) => fact.id === ownId);
}
