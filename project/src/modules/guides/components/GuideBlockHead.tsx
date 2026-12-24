import type { IconName } from '../../../libs/kit/constants/icons';
import { Icon } from '../../../libs/kit/Icon';

export interface GuideBlockHeadProps {
  icon: IconName;
  title: string;
  titleId: string;
  // Stands on the right of the title, such as how many steps are done.
  note?: string | undefined;
  tone?: 'plain' | 'danger';
}

export function GuideBlockHead({ icon, title, titleId, note, tone = 'plain' }: GuideBlockHeadProps) {
  return (
    <div className="guide-block-head" data-tone={tone}>
      <Icon name={icon} />
      <h2 className="guide-block-title" id={titleId}>
        {title}
      </h2>
      {note && <span className="guide-block-note">{note}</span>}
    </div>
  );
}
