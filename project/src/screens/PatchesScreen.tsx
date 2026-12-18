import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import type { PatchInfo } from '../libs/bundle/bundleTypes';
import { useStrings } from '../libs/i18n/useStrings';
import { ExternalLink } from '../libs/telegram/ExternalLink';
import { HintText } from '../libs/kit/HintText';
import { PairRow } from '../libs/kit/PairRow';
import { RowList } from '../libs/kit/RowList';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { sortPatchesNewestFirst } from '../modules/about/helpers/sortPatchesNewestFirst';

// The only news of the guide: game updates from Rockstar's own notes, and the update the facts were checked on.
export function PatchesScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.patchesTitle} />
      <HintText>{strings.patchesIntro}</HintText>
      <BundleView language={settings.language}>{(bundle) => <PatchFeed bundle={bundle} />}</BundleView>
    </>
  );
}

function PatchFeed({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const { patch } = bundle.manifest;
  const patches = sortPatchesNewestFirst(bundle.data.patches);
  return (
    <>
      <p>{patch ? strings.checkedOnPatch(patch.name, patch.released_at) : strings.noCheckedPatch}</p>
      {patches.length > 0 && (
        <Section title={strings.patchListTitle}>
          <RowList label={strings.patchListTitle}>
            {patches.map((entry) => (
              <PairRow key={entry.id} start={<PatchName patch={entry} />} end={strings.day(entry.released_at)} />
            ))}
          </RowList>
        </Section>
      )}
    </>
  );
}

// The update's name, followed by a link to Rockstar's notes when the notes have a page.
function PatchName({ patch }: { patch: PatchInfo }) {
  const strings = useStrings();
  return (
    <>
      {strings.patchName(patch.name)}
      {patch.notes_url && (
        <>
          {strings.listSeparator}
          <ExternalLink href={patch.notes_url}>{strings.patchNotesLink}</ExternalLink>
        </>
      )}
    </>
  );
}
