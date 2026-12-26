import { Badge } from '../libs/kit/Badge';
import { BulletList } from '../libs/kit/BulletList';
import { RecordActions } from '../libs/kit/RecordActions';
import { BadgeList } from '../libs/kit/BadgeList';
import { Button } from '../libs/kit/Button';
import { Card } from '../libs/kit/Card';
import { ButtonRow } from '../libs/kit/ButtonRow';
import { DoneToggle } from '../libs/kit/DoneToggle';
import { CountField } from '../libs/kit/CountField';
import { CardList } from '../libs/kit/CardList';
import { CheckboxField } from '../libs/kit/CheckboxField';
import { LegendList } from '../libs/kit/LegendList';
import { ScreenHero, ScreenHeroText } from '../libs/kit/ScreenHero';
import { ChoiceGroup } from '../libs/kit/ChoiceGroup';
import { Disclosure } from '../libs/kit/Disclosure';
import { ErrorState } from '../libs/kit/ErrorState';
import { ExternalLink } from '../libs/telegram/ExternalLink';
import { ExpandableCard } from '../libs/kit/ExpandableCard';
import { FieldList } from '../libs/kit/FieldList';
import { SaveFailure } from '../libs/kit/SaveFailure';
import { EmptyState } from '../libs/kit/EmptyState';
import { HintText } from '../libs/kit/HintText';
import { ICON_PATHS, ICON_TILE_TONES, type IconName, type TileIconName } from '../libs/kit/constants/icons';
import { Icon } from '../libs/kit/Icon';
import { IconButton } from '../libs/kit/IconButton';
import { IconToggle } from '../libs/kit/IconToggle';
import { KeyCap } from '../libs/kit/KeyCap';
import { KeyCombo } from '../libs/kit/KeyCombo';
import { LinkCard } from '../libs/kit/LinkCard';
import { LinkRow } from '../libs/kit/LinkRow';
import { LinkTile } from '../libs/kit/LinkTile';
import { LiveRegion } from '../libs/kit/LiveRegion';
import { MoreLink } from '../libs/kit/MoreLink';
import { Notice } from '../libs/kit/Notice';
import { PopoverButton } from '../libs/kit/PopoverButton';
import { ProgressRing } from '../libs/kit/ProgressRing';
import { RingLine } from '../libs/kit/RingLine';
import { SegmentLinks } from '../libs/kit/SegmentLinks';
import { ToggleRow } from '../libs/kit/ToggleRow';
import { TipCarousel } from '../libs/kit/TipCarousel';
import { HeroStat } from '../libs/kit/HeroStat';
import { PairRow } from '../libs/kit/PairRow';
import { ProgressLine } from '../libs/kit/ProgressLine';
import { RevealNotice } from '../libs/kit/RevealNotice';
import { RowList } from '../libs/kit/RowList';
import { SchemeFigure } from '../libs/kit/SchemeFigure';
import { SchemeSkeleton } from '../libs/kit/SchemeSkeleton';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { SearchField } from '../libs/kit/SearchField';
import { Section } from '../libs/kit/Section';
import { Skeleton } from '../libs/kit/Skeleton';
import { StepPager } from '../libs/kit/StepPager';
import { SwitchField } from '../libs/kit/SwitchField';
import { TextAreaField } from '../libs/kit/TextAreaField';
import { TextButton } from '../libs/kit/TextButton';
import { TextRow } from '../libs/kit/TextRow';
import { TickRow } from '../libs/kit/TickRow';
import { TileGrid } from '../libs/kit/TileGrid';
import { Toast } from '../libs/kit/Toast';
import { TokenSwatch } from '../libs/kit/TokenSwatch';
import { VisuallyHidden } from '../libs/kit/VisuallyHidden';
import { buildPath } from '../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useStrings } from '../libs/i18n/useStrings';

const COLOUR_TOKENS = [
  '--color-page',
  '--color-surface',
  '--color-bar',
  '--color-text',
  '--color-hint',
  '--color-link',
  '--color-accent',
  '--color-accent-text',
  '--color-danger',
  '--color-warning-fill',
  '--color-warning-text',
  '--color-border',
  '--color-separator',
  '--color-accent-soft',
  '--color-fill',
  '--color-pressed',
  '--color-focus',
  '--color-scrim',
  '--color-on-scrim',
  '--color-picture-base',
  '--color-progress-track',
  '--color-map-sea',
  '--color-marker-group',
  '--color-glass',
  '--color-danger-soft',
  '--color-danger-text',
  '--color-on-tile',
  '--color-tile-blue',
  '--color-tile-green',
  '--color-tile-violet',
  '--color-tile-orange',
  '--color-tile-red',
  '--color-tile-teal',
  '--color-tile-gray',
];
const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[];
const TILE_ICON_NAMES = Object.keys(ICON_TILE_TONES) as TileIconName[];
// A stand-in picture for the pictured tile, drawn inline so the reference needs no file.
const SAMPLE_PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 3 2'%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23f4b860'/%3E%3Cstop offset='1' stop-color='%23126e82'/%3E%3C/linearGradient%3E%3Crect width='3' height='2' fill='url(%23g)'/%3E%3C/svg%3E";
// Every other token of tokens.css, so the reference names the whole scale a screen may use.
const SCALE_TOKENS = [
  '--font-body',
  '--font-size-small',
  '--font-size-body',
  '--font-size-card',
  '--font-size-label',
  '--font-size-section',
  '--font-size-title',
  '--font-size-hero',
  '--font-size-tab',
  '--line-height',
  '--line-height-tight',
  '--space-tight',
  '--space-snug',
  '--space-item',
  '--space-section',
  '--space-block',
  '--space-screen',
  '--space-hairline',
  '--target-control',
  '--target-row',
  '--target-list-link',
  '--target-chip',
  '--legend-dot-size',
  '--legend-dot-glyph',
  '--marker-glyph',
  '--progress-bar-height',
  '--icon-size',
  '--icon-tile-size',
  '--icon-tile-glyph',
  '--icon-stroke',
  '--icon-tile-stroke',
  '--map-height',
  '--hero-height',
  '--hero-height-short',
  '--hero-overlap',
  '--tabs-height',
  '--chevron-size',
  '--tick-size',
  '--ring-size',
  '--ring-size-large',
  '--layout-max-width',
  '--border-marker',
  '--shadow-marker',
  '--shadow-float',
  '--radius-control',
  '--radius-card',
  '--radius-float',
  '--radius-badge',
  '--radius-tile',
  '--radius-chip',
  '--motion-press',
  '--motion-quick',
  '--motion-fill',
  '--motion-stagger',
  '--motion-spring',
  '--motion-slide',
  '--motion-screen',
  '--motion-ease',
  '--motion-rise',
  '--motion-press-scale',
  '--layer-raised',
  '--layer-header',
  '--layer-map-overlay',
  '--focus-ring',
];
const NOOP = () => undefined;
// Long enough to see the button wait.
const waitASecond = () => new Promise<void>((resolve) => setTimeout(resolve, 1000));
const EXAMPLE_SCHEME =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 76" font-size="14" text-anchor="middle"><g class="place" data-place="example"><rect x="6" y="6" width="188" height="64" rx="8" fill="none" stroke="currentColor"/><text x="100" y="42" fill="currentColor">Example place</text></g></svg>';

// The living reference: every kit piece and token, with the rule for when to use it. Not linked from the app.
export function KitScreen() {
  const strings = useStrings();
  return (
    <>
      <ScreenTitle text={strings.kitTitle} />
      <Section title="Colour tokens">
        <HintText>Colours come from the Telegram theme. The values here are the browser fallbacks.</HintText>
        <ul className="kit-token-list" aria-label="Colour tokens">
          {COLOUR_TOKENS.map((token) => (
            <TokenSwatch key={token} token={token} />
          ))}
        </ul>
      </Section>
      <Section title="Scale tokens">
        <HintText>Sizes, spacing and layers have no raw values in components: every one is named here.</HintText>
        <ul className="kit-token-list" aria-label="Scale tokens">
          {SCALE_TOKENS.map((token) => (
            <li key={token} className="kit-token">
              <code>{token}</code>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Buttons">
        <HintText>Primary for the one action a screen exists for, secondary for retry and reveal.</HintText>
        <Button onClick={NOOP}>{strings.start}</Button> <Button variant="secondary">{strings.retry}</Button>{' '}
        <Button disabled>{strings.saving}</Button> <Button waiting>{strings.saving}</Button>{' '}
        <Button variant="secondary" pressed onClick={NOOP}>
          {strings.bookmarkToggle}
        </Button>
      </Section>
      <Section title="Icons">
        <HintText>
          Own outline drawings, always next to words that name the control, seen or hidden. Filled marks the on state of
          a toggle.
        </HintText>
        <ul className="kit-token-list" aria-label="Icons">
          {ICON_NAMES.map((name) => (
            <li key={name} className="kit-token">
              <Icon name={name} />
              <code>{name}</code>
            </li>
          ))}
        </ul>
        <IconToggle label={strings.bookmarkToggle} icon="bookmark" pressed={false} onClick={NOOP} />
        <IconToggle label={strings.bookmarkToggle} icon="bookmark" pressed onClick={NOOP} />
        <HintText>
          An icon button floats over a map or stands beside a search field. A dot on it says the panel behind it holds a
          changed setting. A text button acts on this screen where a link would lead away.
        </HintText>
        <IconButton label={strings.filters} icon="filters" onClick={NOOP} />{' '}
        <IconButton label={strings.filters} icon="filters" hasDot onClick={NOOP} />{' '}
        <TextButton icon="place" onClick={NOOP}>
          {strings.guideOpenMap}
        </TextButton>{' '}
        <TextButton onClick={NOOP}>{strings.mapRouteOffMap(3)}</TextButton>
        <HintText>
          A round button with a panel holds what a player needs now and then. The panel opens to the left of the button,
          so the button stands at the right edge.
        </HintText>
        <div style={{ display: 'grid', justifyItems: 'end' }}>
          <PopoverButton icon="about" label={strings.mapLegendTitle}>
            <p>{strings.mapGroupHint}</p>
          </PopoverButton>
        </div>
      </Section>
      <Section title="Rows">
        <HintText>
          A link row opens another screen, the meta on the right is a count, never an action. A text row keeps the place
          of something closed by spoilers and opens nothing.
        </HintText>
        <RowList label="Example rows">
          <LinkRow to={buildPath('kit')} title="Topic" meta={strings.factCount(12)} />
          <LinkRow to={buildPath('kit')} title={strings.endingTopicTitle} />
          <LinkRow to={buildPath('kit')} title="Topic" meta="Topic" hiddenContext="(for the Trust trophy)" />
          <LinkRow to={buildPath('kit')} title="Topic section" subtitle="The topic it belongs to" />
          <LinkRow
            to={buildPath('kit')}
            title="Thing to do in time"
            action={<DoneToggle label={strings.doneNamed('Thing to do in time')} done={false} onChange={NOOP} />}
          />
          <LinkRow
            to={buildPath('kit')}
            title="Thing done"
            meta={strings.missionDone}
            action={<DoneToggle label={strings.doneNamed('Thing done')} done onChange={NOOP} />}
          />
          <ButtonRow title="Acts on this screen" meta={strings.distance(380)} onClick={NOOP} />
          <TextRow>{strings.lockedTopic(3)}</TextRow>
        </RowList>
        <HintText>
          A row that leads to a part of the guide carries its icon plate; a row of one record (a mission, a topic) has
          none, so the plates mark the way around the guide.
        </HintText>
        <RowList label="Example section rows">
          {TILE_ICON_NAMES.map((name) => (
            <LinkRow key={name} to={buildPath('kit')} title={name} icon={name} />
          ))}
        </RowList>
      </Section>
      <Section title="Tiles">
        <HintText>
          A tile opens a group of topics. With a picture the words sit on a dark scrim, without one the tile is plain;
          the meta is a count, as on a row.
        </HintText>
        <TileGrid label="Example tiles">
          <LinkTile to={buildPath('kit')} title="Topic" meta={strings.topicCount(3)} imageUrl={SAMPLE_PICTURE} />
          <LinkTile
            to={buildPath('kit')}
            title="Topic with a long name over two lines"
            meta={strings.topicCount(2)}
            imageUrl={SAMPLE_PICTURE}
          />
          <LinkTile to={buildPath('kit')} title="Topic" meta={strings.topicCount(1)} />
        </TileGrid>
      </Section>
      <Section title="Record actions">
        <HintText>
          The controls a record screen opens with, one item gap apart and a section gap above the content.
        </HintText>
        <RecordActions>
          <CheckboxField label={strings.missionDoneLabel} checked={false} onChange={NOOP} />
          <Button variant="secondary" onClick={NOOP}>
            {strings.bookmarkMissionToggle}
          </Button>
        </RecordActions>
      </Section>
      <Section title="Legend list">
        <HintText>What each marker icon means, under a picture of markers: one line for each layer on it.</HintText>
        <LegendList
          label="Marker icons"
          entries={[
            { icon: 'collectible', tone: 'violet', label: 'Collectibles' },
            { icon: 'vehicles', tone: 'blue', label: 'Vehicles' },
            { icon: 'landmark', tone: 'gray', label: 'Landmarks' },
          ]}
        />
      </Section>
      <Section title="Screen hero">
        <HintText>
          The head of a screen: the title on the page, or a frame with the title on its darkened edge. Tall for a
          chapter, short one level deeper, with a stat of what is left under the title. A screen puts its ScreenTitle
          inside; ScreenHeroText is the title that is not a heading.
        </HintText>
        <ScreenHero>
          <ScreenHeroText text="Topics" />
        </ScreenHero>
        <ScreenHero imageUrl={SAMPLE_PICTURE}>
          <ScreenHeroText text="Vice City" />
          <HeroStat share={0.25} value="6 of 8 left" note="do it before Tourist Trap" />
        </ScreenHero>
        <ScreenHero imageUrl={SAMPLE_PICTURE} eyebrow={strings.chapter(1)} size="short">
          <ScreenHeroText text="Mission" />
        </ScreenHero>
      </Section>
      <Section title="Step of a sequence">
        <HintText>
          One question a screen, turned by a finger or by the buttons: the frames take the height the longest question
          leaves, the bars say how far it is, and the button that leads on never moves.
        </HintText>
        <StepPager
          steps={[2, 3].map((number) => ({
            id: String(number),
            title: <ScreenHeroText text="Question" />,
            imageUrl: SAMPLE_PICTURE,
            eyebrow: strings.stepOf(number, 3),
            question: <HintText>Why it is asked, in one line.</HintText>,
          }))}
          stepIndex={0}
          onSwipe={NOOP}
          onSubmit={NOOP}
          status={null}
          actions={
            <>
              <Button variant="secondary">{strings.stepBack}</Button>
              <Button wide>{strings.stepNext}</Button>
            </>
          }
        />
      </Section>
      <Section title="External link">
        <HintText>
          Every link to another site opens through Telegram in the app, in a new tab elsewhere, says so to a screen
          reader and sends no referrer.
        </HintText>
        <ExternalLink href="https://example.com">example.com</ExternalLink>
      </Section>
      <Section title="Card and badges">
        <HintText>
          Neutral for a chapter, warning for missable, danger for disputed: one badge per fact property.
        </HintText>
        <Card action={<IconToggle label={strings.bookmarkToggle} icon="bookmark" pressed={false} onClick={NOOP} />}>
          <BadgeList label="Example badges">
            <Badge text={strings.fromChapter(2)} />
            <Badge text="$3,400" tone="accent" />
            <Badge text={strings.missable} tone="warning" />
            <Badge text={strings.disputed} tone="danger" />
          </BadgeList>
          <p>A fact card holds the fact text, its badges, the bookmark on the right and the count of its sources.</p>
          <Disclosure label={strings.sourceCount(2)}>
            <p>Sources load when this opens for the first time.</p>
          </Disclosure>
        </Card>
        <Card tone="danger" labelledBy="kit-danger-card">
          <h3 id="kit-danger-card">What a player loses</h3>
          <p>A card with a heading is a region of its own, and its link leads on to the screen that tells more.</p>
          <MoreLink to={buildPath('map')}>{strings.guideOpenMap}</MoreLink>
        </Card>
      </Section>
      <Section title="Card that opens a screen">
        <HintText>
          A tap anywhere on the card opens it. The tick and the bookmark in its foot work on their own.
        </HintText>
        <CardList label="Example link cards">
          {[false, true].map((done) => (
            <LinkCard
              key={String(done)}
              title={done ? 'Thing done' : 'Thing to do'}
              titleId={`kit-link-card-${done ? 'done' : 'open'}`}
              to={buildPath('kit')}
              badges={
                <BadgeList label="Example badges">
                  <Badge text="$3,400" tone="accent" />
                </BadgeList>
              }
              text="Why it is worth the time."
              meta={done ? strings.guideStepsDone(3, 3) : strings.guideStepCount(3)}
              muted={done}
              tick={
                <DoneToggle
                  label={strings.done}
                  done={done}
                  describedBy={`kit-link-card-${done ? 'done' : 'open'}`}
                  look="worded"
                  onChange={NOOP}
                />
              }
              action={<IconToggle label={strings.bookmarkToggle} icon="bookmark" pressed={done} onClick={NOOP} />}
            />
          ))}
          <LinkCard
            title="The next thing to do"
            titleId="kit-link-card-accent"
            to={buildPath('kit')}
            text="One card a screen in the accent colour: where to go on."
            meta={strings.guideStepCount(3)}
            share={0.4}
            tone="accent"
          />
        </CardList>
        <HintText>A step is ticked by a tap anywhere on its row. Without its tick loaded it is only read.</HintText>
        <TickRow number={1} text="A step done." done onChange={NOOP} />
        <TickRow
          number={2}
          text="The step to do now."
          done={false}
          isCurrent
          hint={strings.guideTapStep}
          onChange={NOOP}
        />
        <TickRow number={3} text="A step to read." done={false} />
      </Section>
      <Section title="Notices">
        <HintText>
          Info for a stub in place of hidden content, warning for spoilers and disputes, danger for failures.
        </HintText>
        <Notice>
          <p>{strings.lockedUntilChapter(3)}</p>
        </Notice>
        <Notice tone="warning">
          <p>{strings.lockedEnding}</p>
        </Notice>
        <ErrorState message={strings.guideFailed} retryLabel={strings.retry} onRetry={NOOP} />
        <SaveFailure
          isFailed
          message={strings.progressSaveFailed}
          retryLabel={strings.retry}
          savingLabel={strings.saving}
          savedLabel={strings.savedShort}
          onRetry={waitASecond}
        />
        <Button variant="secondary" onClick={NOOP}>
          {strings.revealEnding} <VisuallyHidden>2</VisuallyHidden>
        </Button>
        <HintText>A closed notice opens on a tap, and focus moves to what it opened.</HintText>
        <EmptyState
          icon="bookmark"
          title={strings.bookmarksEmpty}
          hint={strings.bookmarksEmptyHint}
          action={<MoreLink to={buildPath('reference')}>{strings.bookmarksEmptyLink}</MoreLink>}
        />
        <RevealNotice text={strings.hiddenTrophy} buttonLabel={strings.revealTrophy} number={1}>
          <Card>
            <p>{strings.lockedEnding}</p>
          </Card>
        </RevealNotice>
      </Section>
      <Section title="Announcements">
        <HintText>
          A live region is on the screen before its message, so a change in it is read out: results found, filters left
          nothing, settings saved. Visually hidden text tells apart buttons with one visible label.
        </HintText>
        <LiveRegion>{strings.searchFound(4)}</LiveRegion>
        <HintText>A toast offers to take back what was just done, over the bottom of any screen.</HintText>
        <Toast text={strings.markedDone} actionLabel={strings.undo} onAction={NOOP} onHold={NOOP} />
      </Section>
      <Section title="Form controls">
        <HintText>
          Radio groups for one answer of a few, checkboxes for filters, every control with its own label.
        </HintText>
        <ChoiceGroup
          legend={strings.spoilers}
          choices={[{ value: 'a', label: strings.spoilersMyChapter }]}
          value="a"
          onChange={NOOP}
        />
        <HintText>
          Chips for a long list of choices that would push the screen's subject down, such as map layers.
        </HintText>
        <ChoiceGroup
          legend={strings.mapLayerLegend}
          choices={[
            { value: 'all', label: strings.allLayers },
            { value: 'garage', label: strings.layerName('garage'), mark: { icon: 'garage', tone: 'teal' }, count: 12 },
          ]}
          value="all"
          onChange={NOOP}
          look="chips"
        />
        <HintText>Segments for two or three short answers.</HintText>
        <ChoiceGroup
          legend={strings.language}
          choices={[
            { value: 'ru', label: 'Русский', lang: 'ru' },
            { value: 'en', label: 'English', lang: 'en' },
          ]}
          value="ru"
          onChange={NOOP}
          look="segments"
        />
        <HintText>
          A grid for up to a dozen short answers. The first one, such as the state before any of them, takes a whole
          row.
        </HintText>
        <ChoiceGroup
          legend={strings.chapterQuestion}
          choices={[
            { value: 'none', label: strings.notStarted },
            ...[1, 2, 3].map((number) => ({ value: String(number), label: strings.chapter(number) })),
          ]}
          value="none"
          onChange={NOOP}
          look="grid"
        />
        <HintText>A switch for a setting that works at once, with a line on what it does.</HintText>
        <SwitchField
          label={strings.hideDonePoints}
          hint="Points you have ticked leave the map."
          checked
          onChange={NOOP}
        />
        <HintText>A text area for a code to paste in or to copy out, never for prose.</HintText>
        <TextAreaField label="Example code" value="GP1.example" />
        <ToggleRow label={strings.filters}>
          <CheckboxField label={strings.onlyMissable} checked={false} onChange={NOOP} />
        </ToggleRow>
        <SearchField label={strings.searchLabel} hint={strings.searchHint} value="" onChange={NOOP} />
        <CountField
          label="Example set"
          value={3}
          max={24}
          addOneLabel="to the Example set counter"
          rangeHint="A number from 0 to 24."
          onChange={NOOP}
        />
      </Section>
      <Section title="Scheme">
        <HintText>
          A picture built from our own data, hidden from a screen reader: the screen lists the same places as links.
        </HintText>
        <SchemeFigure
          markup={EXAMPLE_SCHEME}
          caption="Our own rough scheme, not to scale."
          widerHint="Scroll it sideways."
          onPick={NOOP}
        />
        <HintText>While the drawing loads, its height from the manifest and its caption hold the place.</HintText>
        <SchemeSkeleton label="Loading the scheme" caption="Our own rough scheme, not to scale." height={76} />
      </Section>
      <Section title="Neighbours, tips and shares">
        <HintText>
          Segments hold the screens of one kind on one track. Tips go one card each in a row a finger scrolls. A ring
          shows a share whose words stand beside it.
        </HintText>
        <SegmentLinks
          label={strings.chapterSwitch}
          currentIndex={1}
          links={[1, 2, 3].map((number) => ({
            to: buildPath('kit', {}, { [SEARCH_PARAMS.query]: String(number) }),
            text: String(number),
            name: strings.chapter(number),
          }))}
        />
        <TipCarousel
          label="Example tips"
          items={[
            { id: 'first', text: 'The most urgent tip comes first.' },
            { id: 'second', text: 'The next card shows at the edge, so the row reads as one that scrolls.' },
          ]}
        />
        <ProgressRing share={0} /> <ProgressRing share={0.4} /> <ProgressRing share={1} />
        <RowList label="Example total">
          <TextRow>
            <RingLine title={strings.collectedTerm} value={strings.percent(24)} share={0.24} />
          </TextRow>
        </RowList>
      </Section>
      <Section title="Controller keys">
        <HintText>
          Key caps draw controller buttons in a combo that wraps; a pair row puts a name and its value on one line; a
          card list holds cards a screen reader counts.
        </HintText>
        <RowList label="Example pairs">
          <PairRow
            start={strings.controlContexts.aiming}
            end={
              <KeyCombo mode={strings.pressModeLabels.hold}>
                <KeyCap shape="square">L2</KeyCap>
                <KeyCap shape="round">
                  <svg viewBox="0 0 20 20">
                    <circle cx="10" cy="10" r="5.5" />
                  </svg>
                </KeyCap>
              </KeyCombo>
            }
          />
        </RowList>
        <CardList label="Example cards">
          <Card>
            <p>{strings.cheatUnlock('After the story ends.')}</p>
          </Card>
        </CardList>
      </Section>
      <Section title="Progress">
        <HintText>A bar repeats the words beside it. It turns green once the target is reached.</HintText>
        <RowList label="Example progress">
          <TextRow>
            <ProgressLine title={strings.collectedTerm} value={strings.percent(42)} share={0.42} />
          </TextRow>
          <TextRow>
            <ProgressLine title="Example collection" value={strings.collectedOf(0, 24)} share={0} />
          </TextRow>
          <TextRow>
            <ProgressLine title="Example finished collection" value={strings.fullSetsOf(5, 5)} share={1} />
          </TextRow>
          <LinkRow to={buildPath('kit')} title="Leads to what is measured" meta={strings.percent(42)} share={0.42} />
        </RowList>
        <HintText>A card that opens in place, for a long list where only one thing at a time is of interest.</HintText>
        <CardList label="Example expandable cards">
          <ExpandableCard
            title="Closed"
            value={strings.collectedOf(3, 24)}
            share={0.125}
            isOpen={false}
            onToggle={NOOP}
          >
            {null}
          </ExpandableCard>
          <ExpandableCard title="Open" value={strings.collectedOf(24, 24)} share={1} isOpen onToggle={NOOP}>
            <p>What the card holds.</p>
          </ExpandableCard>
        </CardList>
      </Section>
      <Section title="Lists of text">
        <HintText>
          A field list names the properties of one record, term over value. A bullet list holds short advice read in
          order, none of which opens anything.
        </HintText>
        <FieldList
          items={[
            { term: strings.missionTypeTerm, value: strings.missionTypes.stranger },
            { term: strings.missionGoneTerm, value: strings.closingEvents.timed },
          ]}
        />
        <BulletList
          label={strings.chapterFirstTitle}
          items={[
            { id: 'first', text: 'Save in a separate slot before the last mission of the chapter.' },
            { id: 'second', text: 'Start the timed jobs early.' },
          ]}
        />
      </Section>
      <Section title="Waiting">
        <HintText>
          A skeleton in the shape of a list of rows stands in for any list while the guide loads. A whole screen waits
          under ScreenSkeleton instead: the footer stays hidden until the data comes, so nothing jumps.
        </HintText>
        <Skeleton label="Loading example" lines={3} />
      </Section>
    </>
  );
}
