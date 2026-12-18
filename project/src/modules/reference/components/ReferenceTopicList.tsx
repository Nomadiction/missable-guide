import type { Topic } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LinkRow } from '../../../libs/kit/LinkRow';
import { RowList } from '../../../libs/kit/RowList';
import { TextRow } from '../../../libs/kit/TextRow';
import { buildPath } from '../../../libs/routing/buildPath';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { nameTopic } from '../helpers/nameTopic';

export interface ReferenceTopicListProps {
  label: string;
  topics: Topic[];
  settings: AppSettings;
}

// A topic title can spoil as much as its facts, so a closed topic keeps its place without its title: a later
// chapter's topic as plain text, an ending topic as a neutral link whose facts open one by one.
export function ReferenceTopicList({ label, topics, settings }: ReferenceTopicListProps) {
  const strings = useStrings();
  return (
    <RowList label={label}>
      {topics.map((topic) => {
        const visibility = classifyFactVisibility(topic, settings);
        if (visibility === 'until-chapter') {
          return <TextRow key={topic.id}>{strings.lockedTopic(topic.chapter_min)}</TextRow>;
        }
        const shown = visibility === 'shown';
        return (
          <LinkRow
            key={topic.id}
            to={buildPath('topic', { topicId: topic.id })}
            title={nameTopic(topic, settings, strings)}
            {...(shown ? { meta: strings.factCount(topic.facts.length) } : {})}
          />
        );
      })}
    </RowList>
  );
}
