import { Navigate, Outlet } from 'react-router';

import { BookmarksNotice } from '../libs/bookmarks/BookmarksNotice';
import { ProgressSaveNotice } from '../libs/progress/ProgressSaveNotice';
import { buildPath } from '../libs/routing/buildPath';
import { SettingsLoadState } from '../libs/settings/SettingsLoadState';
import { useSettings } from '../libs/settings/useSettings';

// Holds every screen back until the first-launch questions are answered, and sends a new player to them.
export function SettingsGate() {
  const { status, settings, retry } = useSettings();
  if (status !== 'ready') {
    return <SettingsLoadState status={status} onRetry={retry} />;
  }
  if (!settings) {
    return <Navigate to={buildPath('welcome')} replace />;
  }
  // Behind the gate, so storage that is down shows the settings error alone.
  return (
    <>
      {/* Stays in sight, since the button that failed may be far down a long list. */}
      <div className="app-layout-notices">
        <BookmarksNotice />
        <ProgressSaveNotice />
      </div>
      <Outlet />
    </>
  );
}
