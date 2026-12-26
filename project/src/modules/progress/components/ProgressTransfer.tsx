import { type FormEvent, useState } from 'react';

import type { IdReplacement, MainFile } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { Disclosure } from '../../../libs/kit/Disclosure';
import { HintText } from '../../../libs/kit/HintText';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { TextAreaField } from '../../../libs/kit/TextAreaField';
import { countMarks } from '../../../libs/progress/transfer/countMarks';
import { keepKnownMarks } from '../../../libs/progress/transfer/keepKnownMarks';
import { decodeMarks } from '../../../libs/progress/transfer/marksCode';
import { useProgress } from '../../../libs/progress/useProgress';
import { useMarksCode } from '../hooks/useMarksCode';
import './progressTransfer.css';

export interface ProgressTransferProps {
  data: MainFile;
  replacements: IdReplacement[];
}

// Marks live with a Telegram account, so a code carries them to another one, or keeps them safe in a chat. A code only
// adds marks, so pasting a wrong or an old one takes nothing away.
export function ProgressTransfer({ data, replacements }: ProgressTransferProps) {
  const strings = useStrings();
  const { addMarks } = useProgress();
  const marksCode = useMarksCode();
  // Each answer stands under the button it is about: one under the field below may be off the screen.
  const [copyStatus, setCopyStatus] = useState('');
  const [addStatus, setAddStatus] = useState('');
  const [isCodeShown, setIsCodeShown] = useState(false);
  const [pasted, setPasted] = useState('');
  if (!marksCode) {
    // The marks are read after the guide, and what stands below must not jump when the button comes.
    return <div className="progress-transfer progress-transfer-waiting" />;
  }
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(marksCode.code);
      setCopyStatus(strings.transferCopied(marksCode.count));
    } catch {
      // Some clients keep the clipboard to themselves, so the code is shown to be copied by hand.
      setIsCodeShown(true);
      setCopyStatus(strings.transferCopyByHand);
    }
  };
  const addPasted = async (event: FormEvent) => {
    event.preventDefault();
    const marks = await decodeMarks(pasted);
    if (typeof marks === 'string') {
      setAddStatus(marks === 'cannot-unpack' ? strings.transferCannotUnpack : strings.transferNotACode);
      return;
    }
    const known = keepKnownMarks(marks, data, replacements);
    try {
      await addMarks(known, data.guides);
    } catch {
      // The code stays in the field, since adding it again is safe and brings the rest.
      setAddStatus(strings.transferNotSaved);
      return;
    }
    setPasted('');
    setAddStatus(strings.transferAdded(countMarks(known)));
  };
  return (
    <div className="progress-transfer">
      <Disclosure label={strings.transferTitle}>
        <div className="progress-transfer-stack">
          <HintText>{strings.transferHint}</HintText>
          <Button variant="secondary" wide onClick={() => void copyCode()}>
            {strings.transferCopy}
          </Button>
          <LiveRegion>{copyStatus}</LiveRegion>
          {isCodeShown && <TextAreaField label={strings.transferOwnCode} value={marksCode.code} />}
          <form className="progress-transfer-stack" onSubmit={(event) => void addPasted(event)}>
            <TextAreaField label={strings.transferPaste} value={pasted} onChange={setPasted} />
            <Button type="submit" variant="secondary" wide disabled={pasted.trim() === ''}>
              {strings.transferAdd}
            </Button>
          </form>
          <LiveRegion>{addStatus}</LiveRegion>
        </div>
      </Disclosure>
    </div>
  );
}
