import type { Cheat, Fact } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Card } from '../../../libs/kit/Card';
import { CardList } from '../../../libs/kit/CardList';
import { HintText } from '../../../libs/kit/HintText';
import { MoreLink } from '../../../libs/kit/MoreLink';
import { buildPath } from '../../../libs/routing/buildPath';
import { InputSequence } from './InputSequence';
import { DisputedMark } from './DisputedMark';

export interface CheatListProps {
  label: string;
  cheats: Cheat[];
  // The facts of the bundle, to lead from a disputed code to what the sources say.
  facts: Fact[];
}

// Every code with its name, what it does, the buttons and what opens it.
export function CheatList({ label, cheats, facts }: CheatListProps) {
  const strings = useStrings();
  return (
    <CardList label={label}>
      {cheats.map((cheat) => {
        const dispute = facts.find(({ id, status }) => status === 'disputed' && cheat.facts.includes(id));
        return (
          <Card key={cheat.id}>
            <p>
              <strong>{cheat.name}</strong>
            </p>
            <p>{cheat.effect}</p>
            <p>
              <InputSequence steps={cheat.input} />
            </p>
            <HintText>{strings.cheatUnlock(cheat.unlock_condition)}</HintText>
            {cheat.disputed && <DisputedMark />}
            {dispute && (
              <MoreLink to={buildPath('topic', { topicId: dispute.topic })} hiddenContext={cheat.name}>
                {strings.cheatDispute}
              </MoreLink>
            )}
          </Card>
        );
      })}
    </CardList>
  );
}
