import { type FormEvent, useState } from 'react';

import { BundleView } from '../../../libs/bundle/BundleView';
import type { BundleLanguage } from '../../../libs/bundle/bundleTypes';
import { detectLanguage } from '../../../libs/i18n/detectLanguage';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { HintText } from '../../../libs/kit/HintText';
import { ScreenHeroText } from '../../../libs/kit/ScreenHero';
import { ScreenTitle } from '../../../libs/kit/ScreenTitle';
import { type PagerStep, StepPager } from '../../../libs/kit/StepPager';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { STEP_ART } from '../constants/stepArt';
import { useSettingsAnswers } from '../hooks/useSettingsAnswers';
import { LanguageQuestion } from './LanguageQuestion';
import './onboarding.css';
import { SaveAnswersButton } from './SaveAnswersButton';
import { SaveAnswersStatus } from './SaveAnswersStatus';
import { SpoilerQuestion } from './SpoilerQuestion';
import { StoryQuestion } from './StoryQuestion';

const STORY_SKELETON_LINES = 2;

export interface OnboardingStepsProps {
  initial: AppSettings;
  onLanguageChange: (language: BundleLanguage) => void;
  onSubmit: (settings: AppSettings) => Promise<void>;
}

// The first launch: one question a screen, each under a frame of its own and with the button in the same place, so
// three taps of one finger are enough for a player who keeps the answers offered. A finger may turn the screens too.
export function OnboardingSteps({ initial, onLanguageChange, onSubmit }: OnboardingStepsProps) {
  const strings = useStrings();
  const { answers, saveState, updateAnswers, saveAnswers } = useSettingsAnswers({
    initial,
    onLanguageChange,
    onSubmit,
  });
  const [stepIndex, setStepIndex] = useState(0);
  const questions = [
    {
      id: 'language',
      title: strings.welcomeTitle,
      question: (
        <>
          <LanguageQuestion value={answers.language} onChange={(language) => updateAnswers({ language })} />
          {/* Under the switch, since its lines differ from language to language and would move the switch. */}
          <HintText>{strings.welcomeIntro}</HintText>
        </>
      ),
    },
    {
      id: 'story',
      title: strings.chapterQuestion,
      question: (
        <>
          <HintText>{strings.chapterQuestionHint}</HintText>
          <div className="onboarding-story">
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
          </div>
        </>
      ),
    },
    {
      id: 'spoilers',
      title: strings.spoilersQuestion,
      question: (
        <SpoilerQuestion
          value={answers.spoilerMode}
          onChange={(spoilerMode) => updateAnswers({ spoilerMode })}
          isLegendHidden
        />
      ),
    },
  ];
  const steps: PagerStep[] = questions.map((step, index) => ({
    ...step,
    title: index === stepIndex ? <ScreenTitle text={step.title} /> : <ScreenHeroText text={step.title} />,
    imageUrl: STEP_ART[step.id],
    eyebrow: strings.stepOf(index + 1, questions.length),
  }));
  const isLastStep = stepIndex === steps.length - 1;
  const submitStep = (event: FormEvent) => {
    event.preventDefault();
    if (isLastStep) {
      void saveAnswers();
    } else {
      setStepIndex(stepIndex + 1);
    }
  };
  return (
    <StepPager
      steps={steps}
      stepIndex={stepIndex}
      onSwipe={setStepIndex}
      onSubmit={submitStep}
      status={<SaveAnswersStatus saveState={saveState} />}
      actions={
        <>
          {stepIndex > 0 && (
            <Button variant="secondary" onClick={() => setStepIndex(stepIndex - 1)}>
              {strings.stepBack}
            </Button>
          )}
          <SaveAnswersButton label={isLastStep ? strings.start : strings.stepNext} saveState={saveState} />
        </>
      }
    />
  );
}
