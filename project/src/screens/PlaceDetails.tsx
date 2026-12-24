import type { ReadyBundle } from '../libs/bundle/BundleView';
import type { Location, Region } from '../libs/bundle/bundleTypes';
import { useStrings } from '../libs/i18n/useStrings';
import { LinkRow } from '../libs/kit/LinkRow';
import { RowList } from '../libs/kit/RowList';
import { Section } from '../libs/kit/Section';
import { buildPath } from '../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { keepShown } from '../libs/spoilers/keepShown';
import { RecordFacts } from '../modules/facts/components/RecordFacts';
import { GuideSection } from '../modules/guides/components/GuideSection';
import { findLocationPlace } from '../modules/map/helpers/findLocationPlace';

export interface PlaceDetailsProps {
  bundle: ReadyBundle;
  place: Region;
  // The points the map's filters left, since only their cards are on the screen.
  points: Location[];
}

// What the guide knows about a place besides its points: its own facts, the guides that name it and a way to search
// for the rest. The cards of its points tell some of that already, so it is not repeated here.
export function PlaceDetails({ bundle, place, points }: PlaceDetailsProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { data, manifest } = bundle;
  const cards = keepShown(points, settings).filter((point) => findLocationPlace(point) === place.id);
  const pointIds = new Set(cards.map((point) => point.id));
  const pointFactIds = new Set(cards.flatMap((point) => point.facts));
  const factIds = place.facts.filter((id) => !pointFactIds.has(id));
  const guides = data.guides.filter(
    (guide) => place.guides?.includes(guide.id) && !pointIds.has(guide.where?.location ?? ''),
  );
  return (
    <>
      {factIds.length > 0 && (
        <RecordFacts
          factIds={factIds}
          facts={data.facts}
          patches={data.patches}
          sourcesFile={manifest.sources}
          settings={settings}
          guides={data.guides}
        />
      )}
      <GuideSection bundle={bundle} guides={guides} />
      <Section title={strings.placeMoreTitle}>
        <RowList label={strings.placeMoreTitle}>
          <LinkRow
            to={buildPath('search', {}, { [SEARCH_PARAMS.query]: place.title })}
            title={strings.searchFor(place.title)}
          />
        </RowList>
      </Section>
    </>
  );
}
