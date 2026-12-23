import { Fragment } from 'react';

import type { Fact, Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Notice } from '../../../libs/kit/Notice';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { mapGuidesByFact } from '../helpers/mapGuidesByFact';
import { EndingSpoiler } from './EndingSpoiler';
import { FactCard } from './FactCard';

export interface FactListProps {
  facts: Fact[];
  settings: AppSettings;
  patchTitles: Map<string, string>;
  sourcesFile: string;
  // Lets the player tick facts off, for a list of things to do in time. A fact opened as a spoiler gets no tick.
  hasTicks?: boolean;
  // Lets a fact about something to do lead to its steps.
  guides?: Guide[];
}

// A fact hidden by spoilers keeps its place as a stub, so the player knows there is more without reading it.
export function FactList({ facts, settings, patchTitles, sourcesFile, hasTicks = false, guides = [] }: FactListProps) {
  const strings = useStrings();
  const guideIds = mapGuidesByFact(guides, settings);
  const visibilities = facts.map((fact) => classifyFactVisibility(fact, settings));
  const endingIndexes = visibilities.flatMap((visibility, index) => (visibility === 'ending' ? [index] : []));
  return facts.map((fact, index) => {
    const visibility = visibilities[index];
    const card = (
      <FactCard
        fact={fact}
        patchTitle={patchTitles.get(fact.patch) ?? fact.patch}
        sourcesFile={sourcesFile}
        hasTick={hasTicks && visibility === 'shown'}
        guideId={guideIds.get(fact.id)}
      />
    );
    if (visibility === 'until-chapter') {
      return (
        <Notice key={fact.id}>
          <p>{strings.lockedUntilChapter(fact.chapter_min)}</p>
        </Notice>
      );
    }
    return visibility === 'ending' ? (
      <EndingSpoiler key={fact.id} number={endingIndexes.indexOf(index) + 1}>
        {card}
      </EndingSpoiler>
    ) : (
      <Fragment key={fact.id}>{card}</Fragment>
    );
  });
}
