import { useStrings } from '../libs/i18n/useStrings';
import { Button } from '../libs/kit/Button';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { reloadAtStart } from '../libs/routing/reloadAtStart';
import '../layouts/appLayout.css';

// The crash boundary at the root replaces the whole layout, so it repeats the heading and the unofficial mark itself.
export function CrashScreen() {
  const strings = useStrings();
  return (
    <div className="app-layout">
      <main className="app-layout-main">
        <ScreenTitle text={strings.crashed} />
        <Button onClick={() => reloadAtStart()}>{strings.toHome}</Button>
      </main>
      <footer className="app-layout-footer">{strings.unofficial}</footer>
    </div>
  );
}
