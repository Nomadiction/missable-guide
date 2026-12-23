import { useParams } from 'react-router';

import { BundleView } from '../libs/bundle/BundleView';
import type { Guide, MainFile } from '../libs/bundle/bundleTypes';
import type { TopicGroup } from '../libs/bundle/constants/topicGroups';
import { isTopicGroup } from '../libs/bundle/isTopicGroup';
import type { Strings } from '../libs/i18n/constants/strings';
import { useStrings } from '../libs/i18n/useStrings';
import type { TileIconName } from '../libs/kit/constants/icons';
import { LinkRow } from '../libs/kit/LinkRow';
import { RowList } from '../libs/kit/RowList';
import { ScreenHero } from '../libs/kit/ScreenHero';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { buildPath } from '../libs/routing/buildPath';
import { SEARCH_PARAMS, type RouteName } from '../libs/routing/constants/routes';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { GuideSection } from '../modules/guides/components/GuideSection';
import { ReferenceTopicList } from '../modules/reference/components/ReferenceTopicList';
import { GROUP_ART } from '../modules/reference/constants/groupArt';
import { NotFoundScreen } from './NotFoundScreen';

interface GroupScreenLink {
  route: RouteName;
  readTitle: (strings: Strings) => string;
  icon: TileIconName;
  // Query of the screen, as the map's layer filter.
  search?: Record<string, string>;
}

// Groups whose records have screens of their own lead with links to them, before the topics the screens rest on.
const GROUP_SCREENS: Partial<Record<TopicGroup, GroupScreenLink[]>> = {
  controls: [
    { route: 'controls', readTitle: (strings) => strings.controlsTitle, icon: 'controls' },
    { route: 'gameSettings', readTitle: (strings) => strings.gameSettingsTitle, icon: 'gameSettings' },
    { route: 'cheats', readTitle: (strings) => strings.cheatsTitle, icon: 'cheats' },
  ],
  vehicles: [{ route: 'vehicles', readTitle: (strings) => strings.vehiclesTitle, icon: 'vehicles' }],
  story: [{ route: 'endings', readTitle: (strings) => strings.endingsTitle, icon: 'endings' }],
  completion: [{ route: 'trophies', readTitle: (strings) => strings.trophiesTitle, icon: 'trophies' }],
  // Safehouses and garages are points of the map, so their screen is the map filtered to the layer.
  world: [
    {
      route: 'map',
      readTitle: (strings) => strings.layerOnMap('safehouse'),
      icon: 'safehouse',
      search: { [SEARCH_PARAMS.layer]: 'safehouse' },
    },
    {
      route: 'map',
      readTitle: (strings) => strings.layerOnMap('garage'),
      search: { [SEARCH_PARAMS.layer]: 'garage' },
      icon: 'garage',
    },
  ],
};

export function GroupScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { groupId = '' } = useParams();
  if (!isTopicGroup(groupId)) {
    return <NotFoundScreen />;
  }
  const title = strings.groupTitles[groupId];
  const imageUrl = GROUP_ART[groupId];
  const links = GROUP_SCREENS[groupId] ?? [];
  return (
    <>
      <ScreenHero picture={imageUrl ? { imageUrl } : undefined} size="short">
        <ScreenTitle text={title} />
      </ScreenHero>
      <BundleView language={settings.language}>
        {(bundle) => (
          <>
            {links.length > 0 && (
              <Section title={strings.groupScreensTitle}>
                <RowList label={strings.groupScreensTitle}>
                  {links.map((link) => {
                    const to = buildPath(link.route, {}, link.search);
                    return <LinkRow key={to} to={to} title={link.readTitle(strings)} icon={link.icon} />;
                  })}
                </RowList>
              </Section>
            )}
            <GuideSection bundle={bundle} guides={selectGroupGuides(bundle.data, groupId)} />
            <Section title={strings.referenceTitle}>
              <ReferenceTopicList
                label={title}
                topics={bundle.data.topics.filter((topic) => topic.group === groupId)}
                settings={settings}
              />
            </Section>
          </>
        )}
      </BundleView>
    </>
  );
}

// Guides of the group's topics. Those of a chapter stand on the chapter's own screen.
function selectGroupGuides(data: MainFile, groupId: TopicGroup): Guide[] {
  const topicIds = new Set(
    data.topics.filter((topic) => topic.group === groupId && !topic.chapter).map((topic) => topic.id),
  );
  return data.guides.filter((guide) => topicIds.has(guide.topic));
}
