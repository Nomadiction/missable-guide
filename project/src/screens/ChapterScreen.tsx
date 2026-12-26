import { useParams } from 'react-router';

import type { MainFile, Mission } from '../libs/bundle/bundleTypes';
import type { Strings } from '../libs/i18n/constants/strings';
import type { PlayerChapter } from '../libs/settings/settingsTypes';
import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { HeroStat } from '../libs/kit/HeroStat';
import { HintText } from '../libs/kit/HintText';
import { LinkRow } from '../libs/kit/LinkRow';
import { Notice } from '../libs/kit/Notice';
import { RowList } from '../libs/kit/RowList';
import { ScreenHero, ScreenHeroText } from '../libs/kit/ScreenHero';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { TipCarousel } from '../libs/kit/TipCarousel';
import { combineStatus } from '../libs/progress/combineStatus';
import { ProgressReadNotice } from '../libs/progress/ProgressReadNotice';
import { useProgress } from '../libs/progress/useProgress';
import { CardList } from '../libs/kit/CardList';
import { LinkCard } from '../libs/kit/LinkCard';
import { buildPath } from '../libs/routing/buildPath';
import { BEFORE_STORY } from '../libs/bundle/constants/chapters';
import { useMovedIds } from '../libs/replacements/useMovedIds';
import { STORY_DONE } from '../libs/settings/constants/storyDone';
import { readStoryChapter } from '../libs/settings/readStoryChapter';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { ChapterSwitch } from '../modules/chapters/components/ChapterSwitch';
import { MoveToChapterButton } from '../modules/chapters/components/MoveToChapterButton';
import { NextStepSection } from '../modules/chapters/components/NextStepSection';
import { CHAPTER_ART } from '../modules/chapters/constants/chapterArt';
import { POSTGAME_TOPIC_IDS, PREGAME_TOPIC_GROUP } from '../modules/chapters/constants/chapterBlocks';
import { countGoneItems } from '../modules/chapters/helpers/countGoneItems';
import { isChapterBehind } from '../modules/chapters/helpers/isChapterBehind';
import { leaveOutNextStep } from '../modules/chapters/helpers/leaveOutNextStep';
import { selectNextStep } from '../modules/chapters/helpers/selectNextStep';
import { selectChapterView } from '../modules/chapters/helpers/selectChapterView';
import type { ChapterView } from '../modules/chapters/helpers/selectChapterView';
import { SOLE_SPOILER_NUMBER } from '../modules/facts/constants/soleSpoiler';
import { EndingSpoiler } from '../modules/facts/components/EndingSpoiler';
import { FactList } from '../modules/facts/components/FactList';
import { GuideList } from '../modules/guides/components/GuideList';
import { MissionDigest } from '../modules/missions/components/MissionDigest';
import { MissionList } from '../modules/missions/components/MissionList';
import { nameMission } from '../modules/missions/helpers/nameMission';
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
  useMovedIds(bundle.manifest.replacements);
  const isHome = chapterNumber === undefined;
  const number = isHome ? readStoryChapter(settings.chapter) : readChapterNumber(chapterNumber);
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
          <p>{strings.lockedChapterHint}</p>
          <MoveToChapterButton chapter={number}>{strings.alreadyInChapter(number)}</MoveToChapterButton>
        </Notice>
      </>
    );
  }
  const chapterFrame = CHAPTER_ART[view.chapter.id];
  if (view.visibility === 'ending') {
    // An ending chapter opens by a tap in every mode, and only then says its name and shows its frame.
    return (
      <>
        <ScreenTitle text={strings.chapter(number)} />
        {chapterSwitch}
        {/* The key closes the spoiler again when the chapter switch leads to another ending chapter. */}
        <EndingSpoiler key={number} number={SOLE_SPOILER_NUMBER}>
          {chapterFrame ? (
            <ScreenHero imageUrl={chapterFrame}>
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
      <ScreenHero imageUrl={chapterFrame}>
        {/* The key makes a new chapter a new title, which takes the focus the pressed button leaves behind. */}
        <ScreenTitle key={number} text={view.chapter.title} />
        <GoneStat view={view} />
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
  // It waits for the marks, since a guess made before them would change under the finger.
  const isAsked =
    view.chapter.number === readStoryChapter(settings.chapter) &&
    combineStatus(progress.statuses, ['missions', 'facts', 'steps']) === 'ready';
  const next = isAsked ? selectNextStep(view, bundle.data.chapters, progress) : null;
  const nameChapterMission = (mission: Mission) => nameMission(mission, settings, strings);
  return (
    <>
      <ProgressReadNotice records={['missions', 'facts', 'steps']} />
      {/* Only in the player's own chapter: elsewhere they look back or ahead, and nothing there is next. */}
      {next && <NextStepSection next={next} nameMission={nameChapterMission} />}
      <GoneSection view={next ? leaveOutNextStep(view, next) : view} bundle={bundle} />
      {view.tips.length > 0 && (
        <Section title={strings.chapterFirstTitle}>
          <TipCarousel label={strings.chapterFirstTitle} items={view.tips} />
        </Section>
      )}
      {view.topics.length > 0 && (
        <Section title={strings.chapterTopicsTitle}>
          <ReferenceTopicList label={strings.chapterTopicsTitle} topics={view.topics} settings={settings} />
        </Section>
      )}
      <Section title={strings.chapterMissionsTitle}>
        <MissionDigest
          isRead={progress.statuses.missions === 'ready'}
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

// How much of what ends with the chapter is still to do, right under the chapter's name.
function GoneStat({ view }: { view: ChapterView }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const progress = useProgress();
  const count = countGoneItems(view, settings, progress);
  if (combineStatus(progress.statuses, ['missions', 'facts']) !== 'ready' || count.total === 0) {
    return null;
  }
  const until = view.pointOfNoReturn;
  const left = count.total - count.done;
  // What is done inside the closing missions has no deadline before them and is not missed after the first.
  const goneCount = left - count.ahead;
  const isBehind = isChapterBehind(view, settings, progress);
  return (
    <HeroStat
      share={count.done / count.total}
      value={
        isBehind && goneCount > 0 ? strings.chapterGoneMissed(goneCount) : strings.chapterGoneLeft(left, count.total)
      }
      note={
        until && goneCount > 0 && !isBehind
          ? strings.chapterGoneUntil(nameMission(until, settings, strings))
          : undefined
      }
    />
  );
}

// What is lost once the chapter ends, to tick off before going on: first the guides, then what has no steps yet.
function GoneSection({ view, bundle }: { view: ChapterView; bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const progress = useProgress();
  const missions = view.pointOfNoReturn ? [...view.missable, view.pointOfNoReturn] : view.missable;
  if (missions.length === 0 && view.missableFacts.length === 0 && view.guides.length === 0) {
    return null;
  }
  const title = isChapterBehind(view, settings, progress) ? strings.chapterGoneBehindTitle : strings.chapterGoneTitle;
  return (
    <Section title={title}>
      <div className="kit-stack">
        {view.guides.length > 0 && (
          <GuideList
            label={strings.guidesTitle}
            guides={view.guides}
            missions={bundle.data.missions}
            settings={settings}
          />
        )}
        <FactList
          facts={view.missableFacts}
          settings={settings}
          patchTitles={mapPatchTitles(bundle.data.patches)}
          sourcesFile={bundle.manifest.sources}
          hasTicks
        />
        {missions.length > 0 && (
          <MissionList
            label={title}
            missions={missions}
            settings={settings}
            pointOfNoReturn={view.pointOfNoReturn}
            doneMissionIds={progress.doneMissions}
            hasTicks
          />
        )}
      </div>
    </Section>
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
      {stage === 'after' && (
        <CardList label={strings.planTitle}>
          <LinkCard
            title={strings.planTitle}
            titleId="plan-card"
            to={buildPath('plan')}
            text={strings.planCardText}
            meta={strings.planCardMeta}
            tone="accent"
          />
        </CardList>
      )}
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
