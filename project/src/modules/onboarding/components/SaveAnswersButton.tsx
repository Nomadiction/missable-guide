import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import type { AnswersSaveState } from '../hooks/useSettingsAnswers';

export interface SaveAnswersButtonProps {
  label: string;
  saveState: AnswersSaveState;
}

export function SaveAnswersButton({ label, saveState }: SaveAnswersButtonProps) {
  const strings = useStrings();
  const labels: Record<AnswersSaveState, string> = {
    idle: label,
    saving: strings.saving,
    saved: strings.savedShort,
    failed: strings.retry,
  };
  return (
    <Button type="submit" wide disabled={saveState === 'saving'}>
      {labels[saveState]}
    </Button>
  );
}
