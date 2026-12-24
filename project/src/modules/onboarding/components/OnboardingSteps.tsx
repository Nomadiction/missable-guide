import { type FormEvent, useLayoutEffect, useRef, useState } from 'react';

import { BundleView } from '../../../libs/bundle/BundleView';
import type { BundleLanguage } from '../../../libs/bundle/bundleTypes';
import { detectLanguage } from '../../../libs/i18n/detectLanguage';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { enterScreen, type ScreenSide } from '../../../libs/kit/enterScreen';
import { HintText } from '../../../libs/kit/HintText';
import { type HeroPicture, ScreenHero } from '../../../libs/kit/ScreenHero';
import { ScreenTitle } from '../../../libs/kit/ScreenTitle';
import { StepBars } from '../../../libs/kit/StepBars';
import { StepPanel } from '../../../libs/kit/StepPanel';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { useSettingsAnswers } from '../hooks/useSettingsAnswers';
import { LanguageQuestion } from './LanguageQuestion';
import { SaveAnswersButton } from './SaveAnswersButton';
import { SaveAnswersStatus } from './SaveAnswersStatus';
import { SpoilerQuestion } from './SpoilerQuestion';
import { StoryQuestion } from './StoryQuestion';

// As many lines as the chapter plates take, so the buttons under them do not jump.
const STORY_SKELETON_LINES = 2;
const STEPS = ['language', 'story', 'spoilers'] as const;

type OnboardingStep = (typeof STEPS)[number];

export interface OnboardingStepsProps {
  initial: AppSettings;
  pictures: Record<OnboardingStep, HeroPicture | undefined>;
  onLanguageChange: (language: BundleLanguage) => void;
  onSubmit: (settings: AppSettings) => Promise<void>;
}

// The first launch: one question a screen, each under a frame of its own and with the button in the same place, so
// three taps of one finger are enough for a player who keeps the answers offered.
export function OnboardingSteps({ initial, pictures, onLanguageChange, onSubmit }: OnboardingStepsProps) {
  const strings = useStrings();
  const { answers, saveState, updateAnswers, saveAnswers } = useSettingsAnswers({
    initial,
    onLanguageChange,
    onSubmit,
  });
  const [stepIndex, setStepIndex] = useState(0);
  const step = STEPS[stepIndex] ?? 'language';
  const isLastStep = stepIndex === STEPS.length - 1;
  const { questionRef, moveToStep } = useStepEntrance(stepIndex, setStepIndex);
  const titles: Record<OnboardingStep, string> = {
    language: strings.welcomeTitle,
    story: strings.chapterQuestion,
    spoilers: strings.spoilersQuestion,
  };
  const submitStep = (event: FormEvent) => {
    event.preventDefault();
    if (isLastStep) {
      void saveAnswers();
    } else {
      moveToStep(stepIndex + 1);
    }
  };
  return (
    <>
      <ScreenHero
        key={step}
        picture={pictures[step]}
        eyebrow={strings.stepOf(stepIndex + 1, STEPS.length)}
        size="fill"
        overlay={<StepBars count={STEPS.length} done={stepIndex + 1} />}
      >
        <ScreenTitle text={titles[step]} />
      </ScreenHero>
      <StepPanel
        onSubmit={submitStep}
        ref={questionRef}
        actions={
          <>
            {stepIndex > 0 && (
              <Button variant="secondary" onClick={() => moveToStep(stepIndex - 1)}>
                {strings.stepBack}
              </Button>
            )}
            <SaveAnswersButton label={isLastStep ? strings.start : strings.stepNext} saveState={saveState} />
          </>
        }
      >
        {step === 'language' && (
          <>
            <HintText>{strings.welcomeIntro}</HintText>
            <LanguageQuestion value={answers.language} onChange={(language) => updateAnswers({ language })} />
          </>
        )}
        {step === 'story' && (
          <>
            <HintText>{strings.chapterQuestionHint}</HintText>
            {/* Only the chapter numbers are read here, the same in every language, so a guide in the picked language
                that does not load cannot take the question away. */}
            <BundleView language={detectLanguage()} skeletonLines={STORY_SKELETON_LINES}>
              {({ data }) => (
                <StoryQuestion
                  chapterNumbers={data.chapters.map((chapter) => chapter.number)}
                  value={answers.chapter}
                  onChange={(chapter) => updateAnswers({ chapter })}
                  isLegendHidden
                />
              )}
            </BundleView>
          </>
        )}
        {step === 'spoilers' && (
          <SpoilerQuestion
            value={answers.spoilerMode}
            onChange={(spoilerMode) => updateAnswers({ spoilerMode })}
            isLegendHidden
          />
        )}
        <SaveAnswersStatus saveState={saveState} />
      </StepPanel>
    </>
  );
}

// The next question slides in from the right and the one gone back to from the left, as the screens of the app do.
function useStepEntrance(stepIndex: number, setStepIndex: (stepIndex: number) => void) {
  const questionRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<ScreenSide | null>(null);
  useLayoutEffect(() => {
    if (sideRef.current) {
      enterScreen(questionRef.current, sideRef.current);
    }
  }, [stepIndex]);
  const moveToStep = (nextIndex: number) => {
    sideRef.current = nextIndex > stepIndex ? 'right' : 'left';
    setStepIndex(nextIndex);
  };
  return { questionRef, moveToStep };
}
