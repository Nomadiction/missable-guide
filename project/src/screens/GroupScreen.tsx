import { useParams } from 'react-router';

import { BundleView } from '../libs/bundle/BundleView';
import type { TopicGroup } from '../libs/bundle/constants/topicGroups';
import { isTopicGroup } from '../libs/bundle/isTopicGroup';
import type { Strings } from '../libs/i18n/constants/strings';
import { useStrings } from '../libs/i18n/useStrings';
import { LinkRow } from '../libs/kit/LinkRow';
import { RowList } from '../libs/kit/RowList';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { buildPath } from '../libs/routing/buildPath';
import { SEARCH_PARAMS, type RouteName } from '../libs/routing/constants/routes';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { ReferenceTopicList } from '../modules/reference/components/ReferenceTopicList';
import { NotFoundScreen } from './NotFoundScreen';

interface GroupScreenLink {
  route: RouteName;
  readTitle: (strings: Strings) => string;
  // Query of the screen, as the map's layer filter.
  search?: Record<string, string>;
}

// Groups whose records have screens of their own lead with links to them, before the topics the screens rest on.
const GROUP_SCREENS: Partial<Record<TopicGroup, GroupScreenLink[]>> = {
  controls: [
    { route: 'controls', readTitle: (strings) => strings.controlsTitle },
    { route: 'gameSettings', readTitle: (strings) => strings.gameSettingsTitle },
    { route: 'cheats', readTitle: (strings) => strings.cheatsTitle },
  ],
  vehicles: [{ route: 'vehicles', readTitle: (strings) => strings.vehiclesTitle }],
  story: [{ route: 'endings', readTitle: (strings) => strings.endingsTitle }],
  completion: [{ route: 'trophies', readTitle: (strings) => strings.trophiesTitle }],
  // Safehouses and garages are points of the map, so their screen is the map filtered to the layer.
  world: [
    {
      route: 'map',
      readTitle: (strings) => strings.layerOnMap('safehouse'),
      search: { [SEARCH_PARAMS.layer]: 'safehouse' },
    },
    { route: 'map', readTitle: (strings) => strings.layerOnMap('garage'), search: { [SEARCH_PARAMS.layer]: 'garage' } },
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
  const links = GROUP_SCREENS[groupId] ?? [];
  return (
    <>
      <ScreenTitle text={title} />
      <BundleView language={settings.language}>
        {({ data }) => (
          <>
            {links.length > 0 && (
              <Section title={strings.groupScreensTitle}>
                <RowList label={strings.groupScreensTitle}>
                  {links.map((link) => {
                    const to = buildPath(link.route, {}, link.search);
                    return <LinkRow key={to} to={to} title={link.readTitle(strings)} />;
                  })}
                </RowList>
              </Section>
            )}
            <ReferenceTopicList
              label={title}
              topics={data.topics.filter((topic) => topic.group === groupId)}
              settings={settings}
            />
          </>
        )}
      </BundleView>
    </>
  );
}
