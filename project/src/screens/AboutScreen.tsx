import { useStrings } from '../libs/i18n/useStrings';
import { Notice } from '../libs/kit/Notice';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { buildChatLink } from '../libs/telegram/buildChatLink';
import { FEEDBACK_ACCOUNT } from '../libs/telegram/constants/feedbackAccount';
import { TelegramLink } from '../libs/telegram/TelegramLink';
import { TextBlock } from '../modules/about/components/TextBlock';
import { PRIVACY_REVISED_AT } from '../modules/about/constants/privacy';

// The unofficial mark, the privacy policy Telegram asks every bot for, the contact and the licences.
export function AboutScreen() {
  const strings = useStrings();
  return (
    <>
      <ScreenTitle text={strings.aboutTitle} />
      <Notice>
        <p>{strings.unofficialFull}</p>
      </Notice>
      <Section title={strings.privacyTitle}>
        <TextBlock paragraphs={strings.privacyPolicy(`@${FEEDBACK_ACCOUNT}`, PRIVACY_REVISED_AT)} />
      </Section>
      <Section title={strings.contactTitle}>
        <p>
          {strings.contactText} <TelegramLink href={buildChatLink()}>@{FEEDBACK_ACCOUNT}</TelegramLink>
        </p>
        <p>{strings.rightsHolderText}</p>
      </Section>
      <Section title={strings.licencesTitle}>
        <TextBlock paragraphs={strings.licences} />
      </Section>
    </>
  );
}
