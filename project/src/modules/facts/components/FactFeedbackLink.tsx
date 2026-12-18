import { useStrings } from '../../../libs/i18n/useStrings';
import { buildChatLink } from '../../../libs/telegram/buildChatLink';
import { TelegramLink } from '../../../libs/telegram/TelegramLink';

export function FactFeedbackLink({ factId }: { factId: string }) {
  const strings = useStrings();
  return (
    <p>
      <TelegramLink href={buildChatLink(strings.feedbackDraft(factId))}>{strings.reportInaccuracy}</TelegramLink>
    </p>
  );
}
