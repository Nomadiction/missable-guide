import type { Fact, TopicSection } from '../../../libs/bundle/bundleTypes';

export interface FactGroup {
  // Null on a short topic, whose facts stand without headings.
  section: TopicSection | null;
  facts: Fact[];
}

// The given facts under the sections they belong to, in section order, without a section the filters left empty.
export function groupFactsBySection(facts: Fact[], sections: TopicSection[]): FactGroup[] {
  const factsById = new Map(facts.map((fact) => [fact.id, fact]));
  const groups: FactGroup[] =
    sections.length === 0
      ? [{ section: null, facts }]
      : sections.map((section) => ({ section, facts: section.facts.flatMap((id) => factsById.get(id) ?? []) }));
  return groups.filter((group) => group.facts.length > 0);
}
