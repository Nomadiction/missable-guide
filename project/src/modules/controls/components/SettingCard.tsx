import type { GameSetting } from '../../../libs/bundle/bundleTypes';
import { isSettingAudience } from '../../../libs/bundle/isSettingAudience';
import { joinMenuPath } from '../../../libs/bundle/joinMenuPath';
import { useStrings } from '../../../libs/i18n/useStrings';
import { FieldList, type FieldListItem } from '../../../libs/kit/FieldList';
import { Section } from '../../../libs/kit/Section';
import { formatSettingValue } from '../helpers/formatSettingValue';
import { DisputedMark } from './DisputedMark';

// One game setting: where it is in the game menu, its default, what we suggest and why.
export function SettingCard({ setting }: { setting: GameSetting }) {
  const strings = useStrings();
  const items: FieldListItem[] = [
    { term: strings.settingPathTerm, value: joinMenuPath(setting.path) },
    { term: strings.settingDefaultTerm, value: formatSettingValue(setting.default, strings) },
    {
      term: strings.settingRecommendedTerm,
      value: setting.recommended === undefined ? strings.keepDefault : formatSettingValue(setting.recommended, strings),
    },
  ];
  if (setting.reason) {
    items.push({ term: strings.settingReasonTerm, value: setting.reason });
  }
  if (isSettingAudience(setting.audience) && setting.audience !== 'all') {
    items.push({ term: strings.settingAudienceTerm, value: strings.settingAudiences[setting.audience] });
  }
  return (
    <Section title={setting.path.at(-1) ?? strings.gameSettingsTitle}>
      {setting.disputed && <DisputedMark />}
      <FieldList items={items} />
    </Section>
  );
}
