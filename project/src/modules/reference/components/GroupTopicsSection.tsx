import type { MainFile } from '../../../libs/bundle/bundleTypes';
import type { TopicGroup } from '../../../libs/bundle/constants/topicGroups';
import { Section } from '../../../libs/kit/Section';
import { useChosenSettings } from '../../../libs/settings/useChosenSettings';
import { ReferenceTopicList } from './ReferenceTopicList';

// Topics of one group under a heading, so a table screen leads to the facts behind it, their sources and disputes.
export function GroupTopicsSection({ data, group, title }: { data: MainFile; group: TopicGroup; title: string }) {
  const settings = useChosenSettings();
  const topics = data.topics.filter((topic) => topic.group === group);
  if (topics.length === 0) {
    return null;
  }
  return (
    <Section title={title}>
      <ReferenceTopicList label={title} topics={topics} settings={settings} />
    </Section>
  );
}
