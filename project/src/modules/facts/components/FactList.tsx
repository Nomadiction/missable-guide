import { Fragment } from 'react';

import type { Fact, Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Notice } from '../../../libs/kit/Notice';
import { RevealNotice } from '../../../libs/kit/RevealNotice';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { mapGuidesByFact } from '../helpers/mapGuidesByFact';
import { opensByTap } from '../helpers/opensByTap';
import { FactCard } from './FactCard';

export interface FactListProps {
  facts: Fact[];
  settings: AppSettings;
  patchTitles: Map<string, string>;
  sourcesFile: string;
  // Lets the player tick facts off, for a list of things to do in time. An ending opened by a tap gets no tick.
  hasTicks?: boolean;
  // Lets a fact about something to do lead to its steps.
  guides?: Guide[];
  // How many closed facts stand on the screen above this list, so the numbers of their buttons go on.
  closedBefore?: number;
}

// A fact hidden by spoilers keeps its place as a stub, so the player knows there is more without reading it. An ending
// and a fact that names a hidden trophy open by a tap, numbered together so every button has its own name.
export function FactList({
  facts,
  settings,
  patchTitles,
  sourcesFile,
  hasTicks = false,
  guides = [],
  closedBefore = 0,
}: FactListProps) {
  const strings = useStrings();
  const guideIds = mapGuidesByFact(guides, settings);
  const closedIds = facts.filter((fact) => opensByTap(fact, settings)).map((fact) => fact.id);
  return facts.map((fact) => {
    const visibility = classifyFactVisibility(fact, settings);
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
    return closedIds.includes(fact.id) ? (
      <RevealNotice
        key={fact.id}
        text={visibility === 'ending' ? strings.lockedEnding : strings.hiddenTrophyFact}
        buttonLabel={strings.revealEnding}
        number={closedBefore + closedIds.indexOf(fact.id) + 1}
      >
        {card}
      </RevealNotice>
    ) : (
      <Fragment key={fact.id}>{card}</Fragment>
    );
  });
}
