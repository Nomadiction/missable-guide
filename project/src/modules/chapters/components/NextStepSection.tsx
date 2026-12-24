import { useId } from 'react';

import type { Mission } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LinkCard } from '../../../libs/kit/LinkCard';
import { Section } from '../../../libs/kit/Section';
import { buildPath } from '../../../libs/routing/buildPath';
import type { NextStep } from '../helpers/selectNextStep';
import { ChapterOverCard } from './ChapterOverCard';

export interface NextStepSectionProps {
  next: NextStep;
  // The name a mission may be called by before the player reaches it.
  nameMission: (mission: Mission) => string;
}

// The one thing to do now, over everything else the chapter holds.
export function NextStepSection({ next, nameMission }: NextStepSectionProps) {
  const strings = useStrings();
  const titleId = useId();
  if (next.kind === 'chapter-over') {
    return <ChapterOverCard nextNumber={next.nextNumber} />;
  }
  if (next.kind === 'mission') {
    return (
      <Section title={strings.nextTitle}>
        <LinkCard
          tone="accent"
          title={nameMission(next.mission)}
          titleId={titleId}
          to={buildPath('mission', { missionId: next.mission.id })}
          text={strings.nextMissionReason[next.reason]}
          meta={strings.nextOpenMission}
        />
      </Section>
    );
  }
  const { guide, step, position, doneCount } = next;
  return (
    <Section title={doneCount > 0 ? strings.continueTitle : strings.nextTitle}>
      <LinkCard
        tone="accent"
        title={guide.title}
        titleId={titleId}
        to={buildPath('guide', { guideId: guide.id })}
        text={strings.nextGuideStep(position, step.text)}
        meta={
          doneCount > 0
            ? strings.guideStepsDone(doneCount, guide.steps.length)
            : strings.guideStepCount(guide.steps.length)
        }
        share={doneCount / guide.steps.length}
      />
    </Section>
  );
}
