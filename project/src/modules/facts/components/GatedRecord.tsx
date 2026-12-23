import type { ReactNode } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { Notice } from '../../../libs/kit/Notice';
import { type HeroPicture, ScreenHero } from '../../../libs/kit/ScreenHero';
import { ScreenTitle } from '../../../libs/kit/ScreenTitle';
import { Section } from '../../../libs/kit/Section';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility, type SpoilerFields } from '../../../libs/spoilers/classifyFactVisibility';
import { SOLE_SPOILER_NUMBER } from '../constants/soleSpoiler';
import { EndingSpoiler } from './EndingSpoiler';

export interface GatedRecordProps {
  record: SpoilerFields;
  settings: AppSettings;
  title: string;
  // Said in place of the title while the record is closed, since a title can spoil as much as the record.
  neutralTitle: string;
  // Shown with the title, so a closed record shows neither.
  picture?: HeroPicture | undefined;
  // A line over the title, such as the chapter.
  eyebrow?: string | undefined;
  // Stands right under the title, such as the badges of a guide.
  headline?: ReactNode;
  children: ReactNode;
}

// The screen of one record under the spoiler rule: a later chapter's record is a stub, an ending opens by a tap and
// only then says its name.
export function GatedRecord({
  record,
  settings,
  title,
  neutralTitle,
  picture,
  eyebrow,
  headline,
  children,
}: GatedRecordProps) {
  const strings = useStrings();
  const visibility = classifyFactVisibility(record, settings);
  if (visibility === 'until-chapter') {
    return (
      <>
        <ScreenTitle text={neutralTitle} />
        <Notice>
          <p>{strings.lockedUntilChapter(record.chapter_min)}</p>
        </Notice>
      </>
    );
  }
  if (visibility === 'ending') {
    return (
      <>
        <ScreenTitle text={neutralTitle} />
        <EndingSpoiler number={SOLE_SPOILER_NUMBER}>
          <Section title={title}>
            {headline}
            {children}
          </Section>
        </EndingSpoiler>
      </>
    );
  }
  return (
    <>
      <ScreenHero picture={picture} eyebrow={eyebrow} size="short">
        <ScreenTitle text={title} />
        {headline}
      </ScreenHero>
      {children}
    </>
  );
}
