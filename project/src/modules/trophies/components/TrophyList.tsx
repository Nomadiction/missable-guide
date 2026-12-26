import type { Fact, Guide, Mission, Topic, Trophy } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Card } from '../../../libs/kit/Card';
import { CardList } from '../../../libs/kit/CardList';
import { RevealNotice } from '../../../libs/kit/RevealNotice';
import { Section } from '../../../libs/kit/Section';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { findOwnFact } from '../helpers/findOwnFact';
import { groupTrophiesByGrade } from '../helpers/groupTrophiesByGrade';
import { TrophyCard } from './TrophyCard';

export interface TrophyListProps {
  trophies: Trophy[];
  missions: Mission[];
  topics: Topic[];
  facts: Fact[];
  guides: Guide[];
  settings: AppSettings;
}

// A later chapter's trophy keeps its place without its name. A trophy the game hides, or an ending one, waits behind
// a tap, numbered in the order shown so every button has its own name.
export function TrophyList({ trophies, missions, topics, facts, guides, settings }: TrophyListProps) {
  const strings = useStrings();
  const shown = (record: Mission | Topic | Fact | Guide) => classifyFactVisibility(record, settings) === 'shown';
  const groups = groupTrophiesByGrade(trophies);
  const closedIds = groups
    .flatMap((group) => group.trophies)
    .filter((trophy) => classifyFactVisibility(trophy, settings) !== 'until-chapter')
    .filter((trophy) => trophy.hidden || classifyFactVisibility(trophy, settings) === 'ending')
    .map((trophy) => trophy.id);
  const renderCard = (trophy: Trophy) => {
    // A topic title can spoil as much as its facts, so a closed topic is not linked.
    const topic = topics.find((candidate) => candidate.facts.includes(trophy.facts[0] ?? ''));
    const ownFact = findOwnFact(trophy, trophies, facts);
    const guide = ownFact && guides.find(({ covers }) => covers.facts.includes(ownFact.id));
    return (
      <TrophyCard
        key={trophy.id}
        trophy={trophy}
        howTo={ownFact && shown(ownFact) ? ownFact.text : undefined}
        guide={guide && shown(guide) ? guide : undefined}
        missions={missions.filter((mission) => trophy.missions?.includes(mission.id) && shown(mission))}
        topic={topic && shown(topic) ? topic : undefined}
      />
    );
  };
  return groups.map((group) => (
    <Section key={group.grade} title={strings.trophyGrades[group.grade]}>
      <CardList label={strings.trophyGrades[group.grade]}>
        {group.trophies.map((trophy) => {
          if (classifyFactVisibility(trophy, settings) === 'until-chapter') {
            return (
              <Card key={trophy.id}>
                <p>{strings.lockedTrophy(trophy.chapter_min)}</p>
              </Card>
            );
          }
          if (closedIds.includes(trophy.id)) {
            return (
              <RevealNotice
                key={trophy.id}
                text={trophy.hidden ? strings.hiddenTrophy : strings.lockedEnding}
                buttonLabel={strings.revealTrophy}
                number={closedIds.indexOf(trophy.id) + 1}
              >
                {renderCard(trophy)}
              </RevealNotice>
            );
          }
          return renderCard(trophy);
        })}
      </CardList>
    </Section>
  ));
}
