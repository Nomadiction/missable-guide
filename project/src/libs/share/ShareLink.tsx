import { useStrings } from '../i18n/useStrings';
import { Icon } from '../kit/Icon';
import type { START_LINKS } from '../routing/constants/startLinks';
import { TelegramLink } from '../telegram/TelegramLink';
import { buildShareLink } from './buildShareLink';

export interface ShareLinkProps {
  kind: keyof typeof START_LINKS;
  id: string;
  // What the friend reads over the link.
  text: string;
  // The id of the title of what is shared, for a list where every link has the same words.
  describedBy?: string;
}

// Opens Telegram's own list of chats, where the player picks whom to send the link to.
export function ShareLink({ kind, id, text, describedBy }: ShareLinkProps) {
  const strings = useStrings();
  return (
    <span className="kit-share-link">
      <TelegramLink href={buildShareLink(kind, id, text)} describedBy={describedBy}>
        <Icon name="share" />
        {strings.share}
      </TelegramLink>
    </span>
  );
}
