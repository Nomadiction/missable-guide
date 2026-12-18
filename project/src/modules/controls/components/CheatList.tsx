import type { Cheat } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Card } from '../../../libs/kit/Card';
import { CardList } from '../../../libs/kit/CardList';
import { HintText } from '../../../libs/kit/HintText';
import { InputSequence } from './InputSequence';
import { DisputedMark } from './DisputedMark';

// Every code with its name, what it does, the buttons and what opens it.
export function CheatList({ label, cheats }: { label: string; cheats: Cheat[] }) {
  const strings = useStrings();
  return (
    <CardList label={label}>
      {cheats.map((cheat) => {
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
          </Card>
        );
      })}
    </CardList>
  );
}
