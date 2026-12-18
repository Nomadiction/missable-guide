import { useParams } from 'react-router';

import type { MainFile } from '../libs/bundle/bundleTypes';
import type { Strings } from '../libs/i18n/constants/strings';
import type { PlayerChapter } from '../libs/settings/settingsTypes';
import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { AccentBlock } from '../libs/kit/AccentBlock';
import { BulletList } from '../libs/kit/BulletList';
import { ErrorState } from '../libs/kit/ErrorState';
import { HintText } from '../libs/kit/HintText';
import { LinkRow } from '../libs/kit/LinkRow';
import { Notice } from '../libs/kit/Notice';
import { RowList } from '../libs/kit/RowList';
import { ScreenHero, ScreenHeroText, toRockstarFrame } from '../libs/kit/ScreenHero';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useProgress } from '../libs/progress/useProgress';
import { buildPath } from '../libs/routing/buildPath';
import { BEFORE_STORY } from '../libs/bundle/constants/chapters';
import { STORY_DONE } from '../libs/settings/constants/storyDone';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { ChapterSwitch } from '../modules/chapters/components/ChapterSwitch';
import { CHAPTER_ART } from '../modules/chapters/constants/chapterArt';
import { POSTGAME_TOPIC_IDS, PREGAME_TOPIC_GROUP } from '../modules/chapters/constants/chapterBlocks';
import { selectChapterView } from '../modules/chapters/helpers/selectChapterView';
import { selectHomeChapter } from '../modules/chapters/helpers/selectHomeChapter';
import type { ChapterView } from '../modules/chapters/helpers/selectChapterView';
import { SOLE_SPOILER_NUMBER } from '../modules/facts/constants/soleSpoiler';
import { EndingSpoiler } from '../modules/facts/components/EndingSpoiler';
import { FactList } from '../modules/facts/components/FactList';
import { MissionList } from '../modules/missions/components/MissionList';
import { ReferenceTopicList } from '../modules/reference/components/ReferenceTopicList';
import { NotFoundScreen } from './NotFoundScreen';

const TITLES: Record<StoryStage, (strings: Strings) => string> = {
  before: (strings) => strings.pregameTitle,
  after: (strings) => strings.postgameTitle,
  inside: (strings) => strings.chaptersTitle,
};

// Only digits without a leading zero name a chapter, so every chapter has one address.
const CHAPTER_NUMBER_PATTERN = /^[1-9]\d*$/;

// The home screen: what the player's chapter asks of them now, by urgency. `#/chapter/N` opens any chapter.
export function ChapterScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <ChapterContent bundle={bundle} />}</BundleView>;
}

function ChapterContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { chapterNumber } = useParams();
  useMovedMarks(bundle.manifest.replacements);
  const isHome = chapterNumber === undefined;
  const number = isHome ? selectHomeChapter(settings.chapter) : readChapterNumber(chapterNumber);
  const view = number === null ? null : selectChapterView(bundle.data, number, settings);
  if (!view || number === null) {
    // Home without a chapter to show (before or after the story, or a newer bundle dropped the chapter) lists them all.
    return isHome ? <ChapterIndex data={bundle.data} stage={readStoryStage(settings.chapter)} /> : <NotFoundScreen />;
  }
  const chapterSwitch = (
    <ChapterSwitch current={number} numbers={bundle.data.chapters.map((chapter) => chapter.number)} />
  );
  if (view.visibility === 'until-chapter') {
    return (
      <>
        <ScreenTitle text={strings.chapter(number)} />
        {chapterSwitch}
        <Notice>
          <p>{strings.lockedUntilChapter(view.chapter.chapter_min)}</p>
        </Notice>
      </>
    );
  }
  const chapterPicture = toRockstarFrame(CHAPTER_ART[view.chapter.id], strings.rockstarFrameCredit);
  if (view.visibility === 'ending') {
    // An ending chapter opens by a tap in every mode, and only then says its name and shows its frame.
    return (
      <>
        <ScreenTitle text={strings.chapter(number)} />
        {chapterSwitch}
        {/* The key closes the spoiler again when the chapter switch leads to another ending chapter. */}
        <EndingSpoiler key={number} number={SOLE_SPOILER_NUMBER}>
          {chapterPicture ? (
            <ScreenHero picture={chapterPicture}>
              <ScreenHeroText text={view.chapter.title} />
            </ScreenHero>
          ) : (
            <HintText>{view.chapter.title}</HintText>
          )}
          <ChapterBody view={view} bundle={bundle} />
        </EndingSpoiler>
      </>
    );
  }
  return (
    <>
      <ScreenHero picture={chapterPicture}>
        <ScreenTitle text={view.chapter.title} />
      </ScreenHero>
      {chapterSwitch}
      <ChapterBody view={view} bundle={bundle} />
    </>
  );
}

function ChapterBody({ view, bundle }: { view: ChapterView; bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const progress = useProgress();
  const urgent = view.pointOfNoReturn ? [view.pointOfNoReturn, ...view.missable] : view.missable;
  return (
    <>
      {(urgent.length > 0 || view.missableFacts.length > 0) && (
        <Section title={strings.chapterGoneTitle}>
          <AccentBlock>
            {urgent.length > 0 && (
              <MissionList
                label={strings.chapterGoneTitle}
                missions={urgent}
                settings={settings}
                pointOfNoReturn={view.pointOfNoReturn}
                doneMissionIds={progress.doneMissions}
              />
            )}
            <FactList
              facts={view.missableFacts}
              settings={settings}
              patchTitles={mapPatchTitles(bundle.data.patches)}
              sourcesFile={bundle.manifest.sources}
            />
          </AccentBlock>
        </Section>
      )}
      {view.tips.length > 0 && (
        <Section title={strings.chapterFirstTitle}>
          <BulletList label={strings.chapterFirstTitle} items={view.tips} />
        </Section>
      )}
      {view.topics.length > 0 && (
        <Section title={strings.chapterTopicsTitle}>
          <ReferenceTopicList label={strings.chapterTopicsTitle} topics={view.topics} settings={settings} />
        </Section>
      )}
      <Section title={strings.chapterMissionsTitle}>
        {progress.status === 'failed' && (
          <ErrorState message={strings.progressReadFailed} retryLabel={strings.retry} onRetry={progress.retry} />
        )}
        {progress.status === 'ready' && view.missions.length > 0 && (
          <HintText>
            {strings.missionsDoneOf(
              view.missions.filter((mission) => progress.doneMissions.has(mission.id)).length,
              view.missions.length,
            )}
          </HintText>
        )}
        <MissionList
          label={strings.chapterMissionsTitle}
          missions={view.missions}
          settings={settings}
          pointOfNoReturn={view.pointOfNoReturn}
          doneMissionIds={progress.doneMissions}
        />
      </Section>
    </>
  );
}

type StoryStage = 'before' | 'after' | 'inside';

function readStoryStage(chapter: PlayerChapter): StoryStage {
  if (chapter === BEFORE_STORY) {
    return 'before';
  }
  return chapter === STORY_DONE ? 'after' : 'inside';
}

function readChapterNumber(text: string): number | null {
  return CHAPTER_NUMBER_PATTERN.test(text) ? Number(text) : null;
}

// Every chapter, named only when its title spoils nothing.
function ChapterIndex({ data, stage }: { data: MainFile; stage: StoryStage }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const postgameTopics = POSTGAME_TOPIC_IDS.flatMap((id) => data.topics.find((topic) => topic.id === id) ?? []);
  const pregameTopics = data.topics.filter((topic) => topic.group === PREGAME_TOPIC_GROUP);
  return (
    <>
      <ScreenTitle text={TITLES[stage](strings)} />
      {stage === 'before' && (
        <>
          <HintText>{strings.pregameHint}</HintText>
          <RowList label={strings.pregameTitle}>
            <LinkRow to={buildPath('controls')} title={strings.controlsTitle} icon="controls" />
            <LinkRow to={buildPath('gameSettings')} title={strings.gameSettingsTitle} icon="gameSettings" />
          </RowList>
          {pregameTopics.length > 0 && (
            <Section title={strings.pregameTopicsTitle}>
              <ReferenceTopicList label={strings.pregameTopicsTitle} topics={pregameTopics} settings={settings} />
            </Section>
          )}
        </>
      )}
      {stage === 'after' && <HintText>{strings.postgameHint}</HintText>}
      {stage === 'after' && postgameTopics.length > 0 && (
        <ReferenceTopicList label={strings.postgameTitle} topics={postgameTopics} settings={settings} />
      )}
      <Section title={strings.chaptersTitle}>
        <RowList label={strings.chaptersTitle}>
          {data.chapters.map((chapter) => (
            <LinkRow
              key={chapter.id}
              to={buildPath('chapter', { chapterNumber: String(chapter.number) })}
              title={
                classifyFactVisibility(chapter, settings) === 'shown' ? chapter.title : strings.chapter(chapter.number)
              }
            />
          ))}
        </RowList>
      </Section>
    </>
  );
}
