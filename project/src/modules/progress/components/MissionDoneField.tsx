import { useStrings } from '../../../libs/i18n/useStrings';
import { CheckboxField } from '../../../libs/kit/CheckboxField';
import { ProgressReadNotice } from '../../../libs/progress/ProgressReadNotice';
import { useDoneMark } from '../../../libs/progress/useDoneMark';

export interface MissionDoneFieldProps {
  missionId: string;
}

// The done mark of one mission. It appears once the marks are read: a mark set before that would be lost.
export function MissionDoneField({ missionId }: MissionDoneFieldProps) {
  const strings = useStrings();
  const mark = useDoneMark('missions', missionId);
  return mark ? (
    <CheckboxField label={strings.missionDoneLabel} checked={mark.done} onChange={mark.change} />
  ) : (
    <ProgressReadNotice records={['missions']} />
  );
}
