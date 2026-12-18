import type { Cheat } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Notice } from '../../../libs/kit/Notice';

// Trophies and saves are what a player loses by trying a code, so the warning comes before the codes.
export function CheatWarnings({ cheats }: { cheats: Cheat[] }) {
  const strings = useStrings();
  const warnings = [
    cheats.some((cheat) => cheat.disables_trophies) && strings.cheatsOffTrophies,
    cheats.some((cheat) => cheat.disables_saves) && strings.cheatsOffSaves,
  ].filter((warning) => warning !== false);
  if (warnings.length === 0) {
    return null;
  }
  return (
    <Notice tone="warning">
      {warnings.map((warning) => (
        <p key={warning}>{warning}</p>
      ))}
    </Notice>
  );
}
