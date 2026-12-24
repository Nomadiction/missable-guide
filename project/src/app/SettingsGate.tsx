import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { BookmarksNotice } from '../libs/bookmarks/BookmarksNotice';
import { ProgressSaveNotice } from '../libs/progress/ProgressSaveNotice';
import { buildPath } from '../libs/routing/buildPath';
import { NEXT_PATH_STATE } from '../libs/routing/constants/nextPath';
import { SettingsLoadState } from '../libs/settings/SettingsLoadState';
import { useSettings } from '../libs/settings/useSettings';

// Holds every screen back until the first-launch questions are answered, and sends a new player to them.
export function SettingsGate() {
  const { status, settings, retry } = useSettings();
  const { pathname, search } = useLocation();
  const [hadSettings, setHadSettings] = useState(false);
  if (settings && !hadSettings) {
    setHadSettings(true);
  }
  if (status !== 'ready') {
    return <SettingsLoadState status={status} onRetry={retry} />;
  }
  if (!settings) {
    // A friend's link may be the first thing a new player opens, so the questions lead on to where it points. A player
    // who has just reset everything starts from home like a new one.
    const state = hadSettings ? undefined : { [NEXT_PATH_STATE]: pathname + search };
    return <Navigate to={buildPath('welcome')} state={state} replace />;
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
