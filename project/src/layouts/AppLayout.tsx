import { type CSSProperties, useCallback, useRef } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';

import { useDocumentLanguage } from '../libs/i18n/useDocumentLanguage';
import { useStrings } from '../libs/i18n/useStrings';
import type { IconName } from '../libs/kit/constants/icons';
import { Icon } from '../libs/kit/Icon';
import { useSideSwipe } from '../libs/kit/useSideSwipe';
import { VisuallyHidden } from '../libs/kit/VisuallyHidden';
import { buildPath } from '../libs/routing/buildPath';
import { ROUTES } from '../libs/routing/constants/routes';
import type { AppSection } from '../libs/routing/constants/sections';
import { findSection } from '../libs/routing/findSection';
import { hasHistoryBehind } from '../libs/routing/hasHistoryBehind';
import { useTelegramBackButton } from '../libs/telegram/useTelegramBackButton';
import { useTelegramSettingsButton } from '../libs/telegram/useTelegramSettingsButton';
import { UndoToast } from '../libs/undo/UndoToast';
import './appLayout.css';
import { useKeepFocusOutOfBars } from './useKeepFocusOutOfBars';
import { useScreenEntrance } from './useScreenEntrance';
import { useTextSize } from './useTextSize';
import { useTopStrip } from './useTopStrip';

// The tabs a sideways move of the finger leaves for the next one. On the map it moves the map, and at home it turns the
// chapters.
const SWIPED_SECTIONS: readonly (AppSection | undefined)[] = ['reference', 'progress'];

export function AppLayout() {
  const strings = useStrings();
  useDocumentLanguage();
  useTextSize();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const layoutRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const isWelcome = pathname === ROUTES.welcome;
  const section = findSection(pathname);
  const tabs = [
    { section: 'chapter', to: buildPath('home'), label: strings.tabChapter, icon: 'chapter' },
    { section: 'map', to: buildPath('map'), label: strings.tabMap, icon: 'map' },
    { section: 'reference', to: buildPath('reference'), label: strings.referenceTitle, icon: 'reference' },
    { section: 'progress', to: buildPath('progress'), label: strings.tabProgress, icon: 'progress' },
  ] satisfies { section: AppSection; to: string; label: string; icon: IconName }[];
  const tabIndex = tabs.findIndex((tab) => tab.to === pathname);
  useSideSwipe(SWIPED_SECTIONS.includes(tabs[tabIndex]?.section), (to) => {
    const tab = tabs[to === 'next' ? tabIndex + 1 : tabIndex - 1];
    if (tab) {
      void navigate(tab.to, { state: { side: to === 'next' ? 'right' : 'left' } });
    }
  });
  const goBack = useCallback(
    () => void (hasHistoryBehind() ? navigate(-1) : navigate(buildPath('home'), { replace: true })),
    [navigate],
  );
  useTelegramBackButton(pathname !== ROUTES.home && pathname !== ROUTES.welcome, goBack);
  const openSettings = useCallback(() => void navigate(buildPath('settings')), [navigate]);
  useTelegramSettingsButton(!isWelcome, openSettings);
  const tabsRef = useRef<HTMLElement>(null);
  const screenRef = useRef<HTMLElement>(null);
  useScreenEntrance(screenRef, pathname, section);
  useKeepFocusOutOfBars(tabsRef);
  useTopStrip(layoutRef, stripRef);
  return (
    <div className="app-layout" data-tabs={!isWelcome} ref={layoutRef}>
      <div className="app-layout-strip" ref={stripRef} />
      {/* Before the first answers every link would only lead back here. */}
      {!isWelcome && (
        <header className="app-layout-header">
          <nav aria-label={strings.tools}>
            {/* On the search screen itself it starts a new search. */}
            <Link to={buildPath('search')}>
              <Icon name="search" />
              <VisuallyHidden>{strings.search}</VisuallyHidden>
            </Link>
            {/* On the settings themselves it would do nothing. */}
            {pathname !== ROUTES.settings && (
              <Link to={buildPath('settings')}>
                <Icon name="settings" />
                <VisuallyHidden>{strings.settings}</VisuallyHidden>
              </Link>
            )}
          </nav>
        </header>
      )}
      <main className="app-layout-main" ref={screenRef}>
        <Outlet />
      </main>
      {/* A new screen opens at its top, and the way back at the place the player left. */}
      <ScrollRestoration />
      <UndoToast />
      <footer className="app-layout-footer">{strings.unofficial}</footer>
      {!isWelcome && (
        <nav
          className="app-layout-tabs"
          aria-label={strings.sections}
          ref={tabsRef}
          // The plate under the open tab slides to its place in the row. Off the tabs there is none.
          style={{ '--tab-index': tabs.findIndex((tab) => tab.section === section) } as CSSProperties}
        >
          {tabs.map((tab) => (
            <Link key={tab.section} to={tab.to} aria-current={section === tab.section ? 'page' : undefined}>
              <span className="app-layout-tab-icon">
                <Icon name={tab.icon} />
              </span>
              {tab.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
