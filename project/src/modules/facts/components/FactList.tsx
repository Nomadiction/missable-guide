import { Fragment } from 'react';

import type { Fact } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Notice } from '../../../libs/kit/Notice';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { EndingSpoiler } from './EndingSpoiler';
import { FactCard } from './FactCard';

export interface FactListProps {
  facts: Fact[];
  settings: AppSettings;
  patchTitles: Map<string, string>;
  sourcesFile: string;
}

// A fact hidden by spoilers keeps its place as a stub, so the player knows there is more without reading it.
export function FactList({ facts, settings, patchTitles, sourcesFile }: FactListProps) {
  const strings = useStrings();
  const visibilities = facts.map((fact) => classifyFactVisibility(fact, settings));
  const endingIndexes = visibilities.flatMap((visibility, index) => (visibility === 'ending' ? [index] : []));
  return facts.map((fact, index) => {
    const card = (
      <FactCard fact={fact} patchTitle={patchTitles.get(fact.patch) ?? fact.patch} sourcesFile={sourcesFile} />
    );
    const visibility = visibilities[index];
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
