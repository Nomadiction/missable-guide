import { useParams } from 'react-router';

import type { Vehicle } from '../libs/bundle/bundleTypes';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { FieldList } from '../libs/kit/FieldList';
import { Section } from '../libs/kit/Section';
import { ProgressReadNotice } from '../libs/progress/ProgressReadNotice';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { GatedRecord } from '../modules/facts/components/GatedRecord';
import { RecordFacts } from '../modules/facts/components/RecordFacts';
import { LocationList } from '../modules/map/components/LocationList';
import { buildPointPath } from '../modules/map/helpers/buildPointPath';
import { describeVehicle } from '../modules/vehicles/helpers/describeVehicle';
import { NotFoundScreen } from './NotFoundScreen';

export function VehicleScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <VehicleContent bundle={bundle} />}</BundleView>;
}

function VehicleContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { vehicleId = '' } = useParams();
  useMovedMarks(bundle.manifest.replacements);
  const vehicle = bundle.data.vehicles.find((record) => record.id === vehicleId);
  if (!vehicle) {
    return <NotFoundScreen />;
  }
  // The key closes the spoiler again when a link leads from one ending vehicle to another.
  return (
    <GatedRecord
      key={vehicle.id}
      record={vehicle}
      settings={settings}
      title={vehicle.title}
      neutralTitle={strings.lockedVehicleTitle}
    >
      <VehicleDetails bundle={bundle} vehicle={vehicle} />
    </GatedRecord>
  );
}

function VehicleDetails({ bundle, vehicle }: { bundle: ReadyBundle; vehicle: Vehicle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const chaptersById = new Map(bundle.data.chapters.map((chapter) => [chapter.id, chapter]));
  const points = bundle.data.locations.filter((location) => location.vehicle === vehicle.id);
  return (
    <>
      <FieldList items={describeVehicle(vehicle, chaptersById, strings)} />
      {points.length > 0 && (
        <Section title={strings.vehiclePlacesTitle}>
          <ProgressReadNotice records={['locations']} />
          <LocationList
            label={strings.vehiclePlacesTitle}
            locations={points}
            guides={bundle.data.guides}
            settings={settings}
            leadToMap={(location) => buildPointPath(location, settings)}
          />
        </Section>
      )}
      <RecordFacts
        factIds={vehicle.facts}
        facts={bundle.data.facts}
        patches={bundle.data.patches}
        sourcesFile={bundle.manifest.sources}
        settings={settings}
        guides={bundle.data.guides}
      />
    </>
  );
}
