import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Location, Region } from '../libs/bundle/bundleTypes';
import { LOCATIONS_KEY } from '../libs/progress/constants/progressKey';
import { FLAG_ON, SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { FakeResizeObserver } from '../test/FakeResizeObserver';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { buildGuide, MAIN_FILE, MAP_STATE_FILE, MAP_STATE_FILE_EN } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { pickById } from '../test/pickById';
import { createMemoryStorage } from '../test/memoryStorage';
import { readSharedPath } from '../test/readSharedPath';
import { renderAppAt } from '../test/renderAppAt';
import { stubTiles } from '../test/StubLeafletTileMap';

// The test bundle has its own places, so one of them gets a frame here instead of the real files.
vi.mock('../modules/map/constants/placeArt', () => ({ PLACE_ART: { harbor: '/harbor.webp' } }));
// jsdom has no layout for Leaflet, so a stub stands in. Its tiles fail unless a test lets them load.
vi.mock('../libs/tileMap/LeafletTileMap', () => import('../test/StubLeafletTileMap'));

// The caption shows while the drawing loads too, so a test of the drawing waits for its picture.
async function findDrawnSchemeCaption(words = /Схема своя и условная/): Promise<HTMLElement> {
  return waitFor(() => {
    const caption = screen.getByText(words);
    if (!caption.closest('figure')?.querySelector('svg')) {
      throw new Error('The scheme is still loading.');
    }
    return caption;
  });
}

const readRows = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .filter((item) => item.parentElement?.getAttribute('aria-label') === name)
    .map((item) => item.textContent);

// The filters set once stand behind a button.
async function openFilters(user: ReturnType<typeof renderAppAt>['user']): Promise<void> {
  await user.click(await screen.findByRole('button', { name: /^Фильтры карты/ }));
}

async function openLegend(user: ReturnType<typeof renderAppAt>['user']): Promise<void> {
  await user.click(await screen.findByRole('button', { name: 'Значки точек' }));
}

describe('map', () => {
  let server: FakeBundleServer;

  afterEach(() => vi.restoreAllMocks());

  beforeEach(() => {
    server = installFakeBundleServer();
    stubTiles.load = false;
  });

  it('takes the keyboard and the reader from the map to the lists below it', async () => {
    stubTiles.load = true;
    // jsdom puts every box at the top of the screen, which is where a raised sheet stands, so this one is put lower.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, window.innerHeight - 100));
    const { user } = renderAppAt('/map');
    await user.click(await screen.findByRole('button', { name: 'Списком' }));
    const lists = document.activeElement as HTMLElement;
    expect(within(lists).getByRole('list', { name: 'Места' })).toBeInTheDocument();
  });

  it('leads through the points of a collection from the first one not ticked', async () => {
    stubTiles.load = true;
    const pier = pickById(MAIN_FILE.locations, 'pier-card');
    server.extraLocations = [
      { ...pier, id: 'far-card', title: 'Карта у маяка', x: -1200.5, y: 2840 },
      { ...pier, id: 'near-card', title: 'Карта у склада', x: -1200.5, y: 1840 },
    ];
    const storage = createMemoryStorage({
      [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
      [LOCATIONS_KEY]: '["pier-card"]',
    });
    const { router, user } = renderAppAt('/map?collection=cards', CHAPTER_TWO, storage);
    const routeButton = await screen.findByRole('button', { name: 'Маршрут' });
    expect(routeButton).toHaveAttribute('aria-pressed', 'false');
    await user.click(routeButton);
    expect(router.state.location.search).toContain(`${SEARCH_PARAMS.route}=${FLAG_ON}`);
    // The ticked end of the way keeps its number, and the way starts past it.
    const card = within(await screen.findByRole('list', { name: 'Выбранная точка' }));
    expect(card.getByText('Карта у склада')).toBeInTheDocument();
    expect(screen.getByText('Точка 2 из 3 на маршруте')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Следующая точка: 1,0 км по прямой' }));
    expect(await screen.findByText('Карта у маяка')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Показать все точки' }));
    expect(router.state.location.search).not.toContain(SEARCH_PARAMS.collection);
    expect(screen.queryByText(/на маршруте/)).not.toBeInTheDocument();
  });

  it('lists what to do at the picked point under one heading, each by its own name', async () => {
    stubTiles.load = true;
    const where = { text: 'У пирса.', facts: [], location: 'pier-card' };
    server.guides = [
      buildGuide({ id: 'one', title: 'Возьмите карту', where }),
      buildGuide({ id: 'two', title: 'Осмотрите пирс', where }),
    ];
    renderAppAt(`/map?${SEARCH_PARAMS.point}=pier-card`, CHAPTER_TWO);
    const todo = within(await screen.findByRole('list', { name: 'Что здесь сделать' }));
    expect(todo.getAllByRole('link').map((link) => link.textContent)).toEqual(['Возьмите карту', 'Осмотрите пирс']);
  });

  describe('on a route', () => {
    const PATH = `/map?${SEARCH_PARAMS.collection}=cards&${SEARCH_PARAMS.route}=${FLAG_ON}`;
    const openRoute = (path: string, storage = createMemoryStorage()) => {
      stubTiles.load = true;
      const pier = pickById(MAIN_FILE.locations, 'pier-card');
      server.extraLocations = [
        { ...pier, id: 'near-card', title: 'Карта у склада', y: 1840 },
        { ...pier, id: 'far-card', title: 'Карта у маяка', y: 2840 },
      ];
      storage.values.set(SETTINGS_KEY, JSON.stringify(CHAPTER_TWO));
      return renderAppAt(path, CHAPTER_TWO, storage);
    };
    const findCard = async () => within(await screen.findByRole('list', { name: 'Выбранная точка' }));

    it('draws the way through the stops not ticked and says when none is left', async () => {
      const { user } = openRoute(PATH, createMemoryStorage({ [LOCATIONS_KEY]: '["pier-card","near-card"]' }));
      expect((await findCard()).getByText('Карта у маяка')).toBeInTheDocument();
      expect(screen.getByText('line 2840')).toBeInTheDocument();
      await user.click((await findCard()).getByRole('button', { name: 'Готово' }));
      expect(await screen.findByText('Все точки маршрута отмечены.')).toBeInTheDocument();
    });

    it('leaves out a stop that went away with a chapter behind the player', async () => {
      stubTiles.load = true;
      const pier = pickById(MAIN_FILE.locations, 'pier-card');
      server.extraLocations = [
        { ...pier, id: 'near-card', title: 'Карта у склада', y: 1840 },
        { ...pier, id: 'gone-card', title: 'Карта первой главы', y: 2840, available_until: 'chapter-1' },
      ];
      renderAppAt(PATH, CHAPTER_TWO);
      await findCard();
      expect(screen.getByText('Точка 1 из 2 на маршруте')).toBeInTheDocument();
    });

    it('says how many points of the collection are not on the map and leads to how to find them', async () => {
      stubTiles.load = true;
      const pier = pickById(MAIN_FILE.locations, 'pier-card');
      const unplaced = { ...pier };
      delete unplaced.x;
      delete unplaced.y;
      server.extraLocations = [
        { ...pier, id: 'near-card', title: 'Карта у склада', y: 1840 },
        { ...unplaced, id: 'cave-card', title: 'Карта в пещере', landmark_hint: 'За водопадом.' },
        { ...unplaced, id: 'later-card', title: 'Карта третьей главы', spoiler: 2, chapter_min: 3 },
        { ...unplaced, id: 'ticked-card', title: 'Карта на крыше' },
      ];
      const storage = createMemoryStorage({
        [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
        [LOCATIONS_KEY]: '["ticked-card"]',
      });
      const { user } = renderAppAt(PATH, CHAPTER_TWO, storage);
      await user.click(await screen.findByRole('button', { name: 'Нет на карте: 1' }));
      const lists = within(document.activeElement as HTMLElement);
      const offMap = within(lists.getByRole('list', { name: 'Нет на карте' }));
      expect(offMap.getByText('Карта в пещере')).toBeInTheDocument();
      expect(offMap.getByText('За водопадом.')).toBeInTheDocument();
      // The ticked one stays in its list, where the tick can be taken back, and a closed one is not even counted.
      expect(offMap.getByText('Карта на крыше')).toBeInTheDocument();
      expect(screen.queryByText('Карта третьей главы')).not.toBeInTheDocument();
    });

    it('takes the button to the points without a spot away with their list while a search is answered', async () => {
      stubTiles.load = true;
      const pier = pickById(MAIN_FILE.locations, 'pier-card');
      const unplaced = { ...pier };
      delete unplaced.x;
      delete unplaced.y;
      server.extraLocations = [
        { ...pier, id: 'near-card', title: 'Карта у склада', y: 1840 },
        { ...unplaced, id: 'cave-card', title: 'Карта в пещере' },
      ];
      const { user } = renderAppAt(PATH, CHAPTER_TWO);
      expect(await screen.findByText('Нет на карте: 1')).toBeInTheDocument();
      await user.type(screen.getByLabelText('Найти на карте'), 'пирса');
      await waitFor(() => expect(screen.queryByText('Нет на карте')).not.toBeInTheDocument());
      expect(screen.getByText(/^Точка \d из 2 на маршруте$/)).toBeInTheDocument();
      expect(screen.queryByText('Нет на карте: 1')).not.toBeInTheDocument();
    });

    it('leaves ticked points without a spot out of the list too when only what is left is shown', async () => {
      const pier = pickById(MAIN_FILE.locations, 'pier-card');
      const unplaced = { ...pier };
      delete unplaced.x;
      delete unplaced.y;
      server.extraLocations = [
        { ...unplaced, id: 'cave-card', title: 'Карта в пещере' },
        { ...unplaced, id: 'ticked-card', title: 'Карта на крыше' },
      ];
      const storage = createMemoryStorage({
        [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
        [LOCATIONS_KEY]: '["ticked-card"]',
      });
      renderAppAt(`${PATH}&${SEARCH_PARAMS.onlyLeft}=${FLAG_ON}`, CHAPTER_TWO, storage);
      const offMap = within(await screen.findByRole('list', { name: 'Нет на карте' }));
      expect(offMap.getByText('Карта в пещере')).toBeInTheDocument();
      await waitFor(() => expect(offMap.queryByText('Карта на крыше')).not.toBeInTheDocument());
    });

    it('goes on to the next stop when the tick hides this one', async () => {
      const { user } = openRoute(`${PATH}&${SEARCH_PARAMS.onlyLeft}=${FLAG_ON}`);
      const first = await findCard();
      await user.click(first.getByRole('button', { name: 'Готово' }));
      expect(await screen.findByText('Точка 2 из 3 на маршруте')).toBeInTheDocument();
      expect((await findCard()).getByText('Карта у склада')).toBeInTheDocument();
    });

    it('waits for the ticks before it starts, so a slow read does not start it from a ticked stop', async () => {
      const storage = createMemoryStorage({ [LOCATIONS_KEY]: '["pier-card","near-card"]' });
      let answer = () => {};
      const slowRead = new Promise<void>((resolve) => {
        answer = resolve;
      });
      const read = storage.getItem;
      storage.getItem = (key) => (key === LOCATIONS_KEY ? slowRead.then(() => read(key)) : read(key));
      openRoute(PATH, storage);
      expect(await screen.findByRole('button', { name: 'Маршрут' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByRole('list', { name: 'Выбранная точка' })).not.toBeInTheDocument();
      answer();
      expect((await findCard()).getByText('Карта у маяка')).toBeInTheDocument();
    });
  });

  it('offers no route through a single point', async () => {
    stubTiles.load = true;
    renderAppAt('/map?collection=cards', CHAPTER_TWO);
    expect(await screen.findByRole('group', { name: /Карты/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Маршрут' })).not.toBeInTheDocument();
  });

  it('opens the card of a linked vehicle the filter would hide', async () => {
    stubTiles.load = true;
    const car = pickById(MAIN_FILE.locations, 'club-bike-spot');
    server.extraLocations = [{ ...car, id: 'linked-bike', title: 'Байк по ссылке', x: 10, y: 20 }];
    renderAppAt('/map?point=linked-bike', { ...CHAPTER_TWO, chapter: 3 });
    const card = await screen.findByRole('list', { name: 'Выбранная точка' });
    expect(card).toHaveTextContent('Байк по ссылке');
  });

  it('says why a link opens no card when the chapter keeps its point closed, until told it is clear', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map?point=late-car', CHAPTER_TWO);
    expect(await screen.findByText('Точка откроется с главы 3.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Понятно' }));
    expect(screen.queryByText('Точка откроется с главы 3.')).not.toBeInTheDocument();
  });

  it('gives focus back to the filters button on Escape, and to the lists when a card closes', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map?point=pier-card', CHAPTER_TWO);
    await openFilters(user);
    screen.getByRole('switch', { name: 'Скрыть найденное' }).focus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: /^Фильтры карты/ })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Закрыть карточку' }));
    expect(screen.getByRole('list', { name: 'Места' }).closest('[tabindex="-1"]')).toHaveFocus();
  });

  it('takes a tick back from the toast, and shows no toast after a tick is taken back by hand', async () => {
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const { user } = renderAppAt('/map/old-town', CHAPTER_TWO, storage);
    const tick = await screen.findByRole('button', { name: 'Готово: Карта у пирса' });
    await user.click(tick);
    await waitFor(() => expect(storage.values.get(LOCATIONS_KEY)).toBe('["pier-card"]'));
    await user.click(screen.getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(storage.values.get(LOCATIONS_KEY)).toBe('[]'));
    await user.click(tick);
    await user.click(tick);
    expect(screen.queryByRole('button', { name: 'Отменить' })).not.toBeInTheDocument();
  });

  it('shares a point by a link that opens it on the map', async () => {
    stubTiles.load = true;
    renderAppAt('/map?point=pier-card', CHAPTER_TWO);
    await screen.findByRole('list', { name: 'Выбранная точка' });
    expect(readSharedPath()).toBe('/map?point=pier-card');
  });

  it('opens with no card when the address names a point that is closed or gone', async () => {
    stubTiles.load = true;
    renderAppAt('/map?point=late-car', CHAPTER_TWO);
    expect(await screen.findByRole('button', { name: 'Списком' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Выбранная точка' })).not.toBeInTheDocument();
  });

  it('draws the points with a spot on the tile map, says how many there are and fetches no scheme', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map', CHAPTER_TWO);
    await openLegend(user);
    expect(screen.getByText(/^На карте 1 из 5,/)).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'pier-card violet -1200.5,840', hidden: true }),
    ).toBeInTheDocument();
    expect(server.requests).not.toContain(MAP_STATE_FILE);
  });

  it('lays the card of a tapped point over the map and lets it go on a tap at sea', async () => {
    stubTiles.load = true;
    renderAppAt('/map', CHAPTER_TWO);
    fireEvent.click(await screen.findByRole('button', { name: /^pier-card/, hidden: true }));
    expect(
      within(screen.getByRole('list', { name: 'Выбранная точка' })).getByText('Карта у пирса'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Выбранная точка')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'sea', hidden: true }));
    expect(screen.queryByRole('list', { name: 'Выбранная точка' })).not.toBeInTheDocument();
  });

  it('lets go of a picked point that a filter hides, so its card does not come back by itself', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map', CHAPTER_TWO);
    fireEvent.click(await screen.findByRole('button', { name: /^pier-card/, hidden: true }));
    await user.click(screen.getByRole('radio', { name: 'Машины' }));
    expect(screen.queryByRole('list', { name: 'Выбранная точка' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Все точки' }));
    expect(await screen.findByRole('button', { name: /^pier-card/, hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Выбранная точка' })).not.toBeInTheDocument();
  });

  it('lays the cards of every point of a tapped spot over the map', async () => {
    stubTiles.load = true;
    renderAppAt('/map', { ...CHAPTER_TWO, chapter: 3 });
    fireEvent.click(await screen.findByRole('button', { name: 'group', hidden: true }));
    const cards = within(screen.getByRole('list', { name: 'В этом месте 2 точки' }));
    expect(cards.getByText('Карта у пирса')).toBeInTheDocument();
    expect(cards.getByText('Машина третьей главы')).toBeInTheDocument();
    // The panel scrolls, so the keyboard reaches it by its name, and its title says how many cards there are.
    expect(screen.getByRole('region', { name: 'В этом месте 2 точки' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('В этом месте 2 точки')).toBeInTheDocument();
  });

  it('explains the numbered marker only when points can share one', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map', { ...CHAPTER_TWO, chapter: 3 });
    await openLegend(user);
    expect(screen.getByText(/^Кружок с числом/)).toBeInTheDocument();
    cleanup();
    await openLegend(renderAppAt('/map', CHAPTER_TWO).user);
    expect(screen.getByRole('list', { name: 'Значки точек' })).toBeInTheDocument();
    expect(screen.queryByText(/^Кружок с числом/)).not.toBeInTheDocument();
  });

  it('draws and counts only the points inside the level on screen', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map/east', CHAPTER_TWO);
    await openLegend(user);
    expect(screen.getByText(/^На карте 1 из 4,/)).toBeInTheDocument();
  });

  it('explains in the legend only the points the search leaves on the map', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map', CHAPTER_TWO);
    await openLegend(user);
    expect(screen.getByText(/^На карте \d+ из \d+,/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Найти на карте'), 'пирса');
    await openLegend(user);
    expect(within(screen.getByRole('list', { name: 'Значки точек' })).getAllByRole('listitem')).toHaveLength(1);
    // The one point found is on the map, so none is left to the list alone.
    expect(screen.queryByText(/^На карте \d+ из \d+,/)).not.toBeInTheDocument();
  });

  describe('what the guide knows about a place', () => {
    const quiet: Region = { ...pickById(MAIN_FILE.regions, 'harbor'), id: 'quiet', title: 'Quiet Bay' };

    beforeEach(() => {
      server.guides = [buildGuide({ id: 'open-door', title: 'Откройте дверь' }), buildGuide({ id: 'elsewhere' })];
    });

    it('stands in for an empty map: its facts, its guides, the map around it and a search by its name', async () => {
      server.extraRegions = [{ ...quiet, facts: ['safe-buy'], guides: ['open-door'] }];
      renderAppAt('/map/quiet?layer=vehicle', CHAPTER_TWO);
      expect(await screen.findByRole('heading', { level: 1, name: 'Quiet Bay' })).toBeInTheDocument();
      expect(screen.getByText('Точек на карте здесь пока нет.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^Фильтры карты/ })).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'East County на карте' })).toHaveAttribute(
        'href',
        '/map/east?layer=vehicle',
      );
      const facts = within(screen.getByRole('region', { name: 'Что известно' }));
      expect(facts.getAllByRole('article')).toHaveLength(1);
      const guides = within(screen.getByRole('region', { name: 'По шагам' }));
      expect(guides.getByRole('heading', { name: 'Откройте дверь' })).toBeInTheDocument();
      expect(guides.queryAllByRole('article')).toHaveLength(1);
      expect(screen.getByRole('link', { name: 'Искать "Quiet Bay"' })).toHaveAttribute('href', '/search?q=Quiet+Bay');
    });

    it('stands under the map of a place with points, and nowhere on the whole map', async () => {
      server.extraRegions = [{ ...pickById(MAIN_FILE.regions, 'harbor'), facts: ['safe-buy'], guides: ['open-door'] }];
      renderAppAt('/map/harbor', CHAPTER_TWO);
      expect(await screen.findByRole('region', { name: 'Что известно' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'По шагам' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Фильтры карты/ })).toBeInTheDocument();
      cleanup();
      renderAppAt('/map', CHAPTER_TWO);
      await screen.findByRole('list', { name: 'Места' });
      expect(screen.queryByRole('region', { name: 'Что известно' })).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Ещё об этом месте' })).not.toBeInTheDocument();
    });

    // A shed whose card carries a fact and a guide of the place it stands in.
    function putShedInWest(change: Partial<Location> = {}): void {
      const base = pickById(MAIN_FILE.locations, 'dock-car');
      server.extraLocations = [{ ...base, id: 'shed', title: 'Сарай', region: 'west', facts: ['safe-buy'], ...change }];
      server.guides = [
        buildGuide({ id: 'at-shed', title: 'Откройте сарай', where: { text: 'West.', facts: [], location: 'shed' } }),
        buildGuide({ id: 'open-door', title: 'Откройте дверь' }),
      ];
      const west = pickById(MAIN_FILE.regions, 'west');
      server.extraRegions = [{ ...west, facts: ['safe-buy', 'lost-car'], guides: ['at-shed', 'open-door'] }];
    }

    it('leaves to the card of a point what that card tells', async () => {
      putShedInWest();
      renderAppAt('/map/west', CHAPTER_TWO);
      const facts = within(await screen.findByRole('region', { name: 'Что известно' }));
      expect(facts.getAllByRole('article')).toHaveLength(1);
      const guides = within(screen.getByRole('region', { name: 'По шагам' }));
      expect(guides.queryByRole('heading', { name: 'Откройте сарай' })).not.toBeInTheDocument();
      expect(guides.getByRole('heading', { name: 'Откройте дверь' })).toBeInTheDocument();
    });

    it.each<{ name: string; change: Partial<Location>; address: string }>([
      { name: 'a filter hides', change: {}, address: '/map/west?layer=collectible' },
      { name: 'a later chapter closes', change: { spoiler: 2, chapter_min: 3 }, address: '/map/west' },
    ])('tells itself what the card of a point tells when $name the card', async ({ change, address }) => {
      putShedInWest(change);
      renderAppAt(address, CHAPTER_TWO);
      const facts = within(await screen.findByRole('region', { name: 'Что известно' }));
      expect(facts.getAllByRole('article')).toHaveLength(2);
      const guides = within(screen.getByRole('region', { name: 'По шагам' }));
      expect(guides.getByRole('heading', { name: 'Откройте сарай' })).toBeInTheDocument();
    });

    it('keeps the list of places inside when no point is on the map yet', async () => {
      server.extraRegions = [quiet, { ...quiet, id: 'quiet-pier', title: 'Quiet Pier', parent: 'quiet' }];
      renderAppAt('/map/quiet', CHAPTER_TWO);
      expect(await screen.findByRole('link', { name: /^Quiet Pier/ })).toBeInTheDocument();
    });

    it('has no empty sections, also from a bundle saved before places had guides', async () => {
      server.extraRegions = [quiet];
      renderAppAt('/map/quiet', CHAPTER_TWO);
      expect(await screen.findByText('Точек на карте здесь пока нет.')).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'По шагам' })).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Что известно' })).not.toBeInTheDocument();
    });
  });

  it('finds a place of any level and a point, and shows only them', async () => {
    stubTiles.load = true;
    const { router, user } = renderAppAt('/map', CHAPTER_TWO);
    await user.type(await screen.findByLabelText('Найти на карте'), 'пирса');
    expect(await screen.findByRole('list', { name: 'Точки' })).toHaveTextContent('Карта у пирса');
    expect(screen.queryByRole('list', { name: 'Места' })).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText('Найти на карте'));
    await user.type(screen.getByLabelText('Найти на карте'), 'harbor');
    const place = within(await screen.findByRole('list', { name: 'Места' })).getByRole('link', { name: /Harbor/ });
    await user.click(place);
    // The place opens without the typed name, and has no field: it searches the whole state.
    expect(router.state.location.search).toBe('');
    expect(screen.queryByLabelText('Найти на карте')).not.toBeInTheDocument();
  });

  it('says so when nothing on the map has the typed name', async () => {
    renderAppAt('/map?q=ыыыыы', CHAPTER_TWO);
    expect(await screen.findByText('По запросу "ыыыыы" ничего нет.')).toHaveAttribute('role', 'status');
  });

  it('says that a guessed name is not exact, and that a filter may hide what is asked', async () => {
    const { user } = renderAppAt('/map?q=мирса', CHAPTER_TWO);
    expect(await screen.findByText('Точного совпадения нет. Похожее: 1 результат.')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Машины' }));
    expect(await screen.findByText('По запросу "мирса" с выбранными фильтрами ничего нет.')).toBeInTheDocument();
  });

  it('ticks a point, keeps the tick and hides ticked points on request', async () => {
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const { user } = renderAppAt('/map/old-town', CHAPTER_TWO, storage);
    expect(await screen.findByText('Карта у пирса')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Готово: Карта у пирса' }));
    await waitFor(() => expect(storage.values.get(LOCATIONS_KEY)).toBe('["pier-card"]'));
    await openFilters(user);
    const box = screen.getByRole('switch', { name: 'Скрыть найденное' });
    expect(box).toHaveAccessibleDescription(/^Отмечено 1 из 2\./);
    await user.click(box);
    expect(screen.queryByText('Карта у пирса')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Все точки' })).toHaveAccessibleDescription('1');
    // The button says that something is hidden, since the panel is closed most of the time.
    expect(screen.getByRole('button', { name: 'Фильтры карты, изменены' })).toBeInTheDocument();
    await user.click(box);
    expect(screen.getByText('Карта у пирса')).toBeInTheDocument();
  });

  it('moves focus to the lists when a ticked point leaves the screen with its button', async () => {
    const { user } = renderAppAt(`/map/old-town?${SEARCH_PARAMS.onlyLeft}=${FLAG_ON}`);
    await user.click(await screen.findByRole('button', { name: 'Готово: Карта у пирса' }));
    expect(screen.queryByText('Карта у пирса')).not.toBeInTheDocument();
    expect(screen.getByText('Площадка').closest('[tabindex="-1"]')).toHaveFocus();
  });

  it('takes no focus when a filter tapped without focus, as on an iPhone, shortens the list', async () => {
    const { user } = renderAppAt(`/map?${SEARCH_PARAMS.onlyLeft}=${FLAG_ON}`);
    const collectibles = await screen.findByRole('radio', { name: 'Коллекции' });
    await screen.findByRole('button', { name: 'Фильтры карты, изменены' });
    collectibles.addEventListener('click', () => collectibles.blur());
    await user.click(collectibles);
    expect(collectibles).toBeChecked();
    expect(document.body).toHaveFocus();
  });

  it('takes no focus when the marks read at the start hide a point', async () => {
    const storage = createMemoryStorage({
      [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
      [LOCATIONS_KEY]: JSON.stringify(['pier-card']),
    });
    let answer = () => {};
    const slowRead = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const slowStorage = {
      ...storage,
      getItem: (key: string) =>
        key === LOCATIONS_KEY ? slowRead.then(() => storage.getItem(key)) : storage.getItem(key),
    };
    renderAppAt(`/map/old-town?${SEARCH_PARAMS.onlyLeft}=${FLAG_ON}`, CHAPTER_TWO, slowStorage);
    expect(await screen.findByText('Карта у пирса')).toBeInTheDocument();
    // A tap on plain text lets go of the title that took focus at the start.
    screen.getByRole('heading', { level: 1 }).blur();
    answer();
    await waitFor(() => expect(screen.queryByText('Карта у пирса')).not.toBeInTheDocument());
    expect(screen.getByText('Площадка').closest('[tabindex="-1"]')).not.toHaveFocus();
  });

  it('closes the filters on Escape and on a tap past them, and not on a tap inside', async () => {
    const { user } = renderAppAt('/map/old-town');
    await openFilters(user);
    await user.click(screen.getByRole('switch', { name: 'Скрыть найденное' }));
    expect(screen.getByRole('switch', { name: 'Скрыть найденное' })).toBeChecked();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    await openFilters(user);
    await user.click(screen.getByRole('heading', { level: 1 }));
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('counts the points of every layer of the place and offers no layer without one', async () => {
    renderAppAt('/map/east');
    await screen.findByRole('heading', { level: 1, name: 'East County' });
    const layers = screen.getAllByRole('radio').map((radio) => radio.parentElement?.textContent);
    expect(layers).toEqual(['Все точки4', 'Коллекции1', 'Машины2', 'helipad1']);
    cleanup();
    renderAppAt('/map/west');
    await screen.findByRole('heading', { level: 1, name: 'West County' });
    expect(screen.queryByRole('radio', { name: 'Коллекции' })).not.toBeInTheDocument();
  });

  it('shows a point of the list on the map and moves focus to its card', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map/old-town', CHAPTER_TWO);
    await screen.findByRole('button', { name: /^pier-card/, hidden: true });
    // The pad has no spot on the map, so only the card at the pier leads there.
    await user.click(screen.getByRole('button', { name: 'Показать на карте' }));
    expect(screen.getByRole('region', { name: 'Выбранная точка' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Закрыть карточку' }));
    expect(screen.queryByRole('region', { name: 'Выбранная точка' })).not.toBeInTheDocument();
  });

  it('offers no point on the map while the scheme stands in for it', async () => {
    renderAppAt('/map?q=пирса', CHAPTER_TWO);
    await findDrawnSchemeCaption();
    expect(screen.getByRole('list', { name: 'Точки' })).toHaveTextContent('Карта у пирса');
    expect(screen.queryByRole('button', { name: 'Показать на карте' })).not.toBeInTheDocument();
  });

  it('says a tick of a point was not saved and saves it on retry', async () => {
    const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    let writeFails = true;
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        key === LOCATIONS_KEY && writeFails ? Promise.reject(new Error('offline')) : stored.setItem(key, value),
    };
    const { user } = renderAppAt('/map/old-town', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Готово: Карта у пирса' }));
    expect(await screen.findByText('Отметка не сохранилась, попробуйте ещё раз.')).toBeInTheDocument();
    writeFails = false;
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(stored.values.get(LOCATIONS_KEY)).toBe('["pier-card"]'));
  });

  it('offers to read the ticks again when they could not be read', async () => {
    const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const storage = {
      ...stored,
      getItem: (key: string) => (key === LOCATIONS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    renderAppAt('/map/old-town', CHAPTER_TWO, storage);
    expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Готово/ })).not.toBeInTheDocument();
  });

  it('moves the tick of a renamed point to its new id', async () => {
    server.manifest = { ...server.manifest, replacements: [{ kind: 'locations', old: 'old-card', new: 'pier-card' }] };
    const storage = createMemoryStorage({
      [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
      [LOCATIONS_KEY]: JSON.stringify(['old-card']),
    });
    renderAppAt('/map/old-town', CHAPTER_TWO, storage);
    await waitFor(() => expect(storage.values.get(LOCATIONS_KEY)).toBe('["pier-card"]'));
    expect(screen.getByRole('button', { name: 'Готово: Карта у пирса' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers the points near a picked one and moves on to the pressed one', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map', { ...CHAPTER_TWO, chapter: 3 });
    fireEvent.click(await screen.findByRole('button', { name: /^pier-card/, hidden: true }));
    await user.click(screen.getByRole('button', { name: 'Ближайшие точки' }));
    await user.click(screen.getByRole('button', { name: 'Машина третьей главы 1,6 км' }));
    expect(
      within(screen.getByRole('list', { name: 'Выбранная точка' })).getByText('Машина третьей главы'),
    ).toBeVisible();
    // The pressed row left with the old card, so focus sits on the panel of the new one.
    expect(screen.getByRole('region', { name: 'Выбранная точка' })).toHaveFocus();
  });

  it('keeps the tile map on a layer without spots and frames the place by its other points', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map/east?layer=vehicle', CHAPTER_TWO);
    await openLegend(user);
    expect(screen.getByText(/^На карте 0 из 2,/)).toBeInTheDocument();
    expect(await screen.findByText('frame -1200.5,840')).toBeInTheDocument();
    expect(screen.queryByText(/Схема своя и условная/)).not.toBeInTheDocument();
  });

  it('names the icon of every drawn layer behind a button, and leads from there to whose the map is', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map', CHAPTER_TWO);
    await openLegend(user);
    expect(readRows('Значки точек')).toEqual(['Коллекции']);
    // The licence of the tiles asks for a credit the player can reach from the map.
    await user.click(screen.getByRole('link', { name: 'Откуда карта и точки' }));
    expect(await screen.findByText(/GTA VI Map Tiles \(CC BY 4\.0\), map\.gtadb\.org/)).toBeInTheDocument();
  });

  it('counts the points on the sheet of the lists and leads from it back to the map', async () => {
    stubTiles.load = true;
    const { user } = renderAppAt('/map/east', CHAPTER_TWO);
    expect(await screen.findByText('4 точки', { selector: '.map-sheet-summary' })).toBeInTheDocument();
    const scrollTo = vi.spyOn(window, 'scrollTo');
    // jsdom puts every box at the top of the screen, which is where a raised sheet stands.
    await user.click(screen.getByRole('button', { name: 'На карту' }));
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });

  it('shows the scheme instead of the map when the tiles do not load', async () => {
    renderAppAt('/map', CHAPTER_TWO);
    expect(await findDrawnSchemeCaption()).toBeInTheDocument();
    expect(document.querySelector('.tile-map')).not.toBeInTheDocument();
  });

  it('shows the state as counties with the points in each, under our own scheme and its caption', async () => {
    renderAppAt('/map');
    expect(await screen.findByRole('heading', { level: 1, name: 'Карта' })).toBeInTheDocument();
    expect(await findDrawnSchemeCaption()).toBeInTheDocument();
    expect(readRows('Места')).toEqual(['East County 4 точки', 'West County 1 точка']);
  });

  it('holds the height of the scheme and its caption while the drawing loads', async () => {
    server.gated.add(MAP_STATE_FILE);
    server.gate = new Promise(() => undefined);
    renderAppAt('/map');
    const waiting = await screen.findByRole('status', { name: 'Загружаем схему' });
    expect(waiting).toHaveStyle({ height: '80px' });
    expect(screen.getByText(/Схема своя и условная/)).toBeInTheDocument();
  });

  it('draws the scheme in the language of the guide', async () => {
    renderAppAt('/map', { ...CHAPTER_TWO, language: 'en' });
    expect(await findDrawnSchemeCaption(/Our own rough map/)).toBeInTheDocument();
    expect(server.requests).toContain(MAP_STATE_FILE_EN);
    expect(server.requests).not.toContain(MAP_STATE_FILE);
  });

  it('says the scheme scrolls sideways only while it is wider than the screen', async () => {
    renderAppAt('/map', CHAPTER_TWO);
    const caption = await findDrawnSchemeCaption();
    act(() => FakeResizeObserver.resizeAll(150));
    expect(caption).toHaveTextContent(/Схема шире экрана, её можно листать вбок\.$/);
    // The test scheme is 200 units wide, so a box of exactly that width shows it whole.
    act(() => FakeResizeObserver.resizeAll(200));
    expect(caption).not.toHaveTextContent('шире экрана');
  });

  it('stops watching the width of the scheme once the map closes', async () => {
    const { router } = renderAppAt('/map', CHAPTER_TWO);
    await findDrawnSchemeCaption();
    // The scheme and the controls over it.
    expect(FakeResizeObserver.countWatching()).toBe(2);
    await act(() => router.navigate('/settings'));
    expect(FakeResizeObserver.countWatching()).toBe(0);
  });

  it('opens a place by a tap on its plate', async () => {
    const { router } = renderAppAt('/map');
    const caption = await findDrawnSchemeCaption();
    const plate = caption.closest('figure')?.querySelector('[data-place="east"] rect');
    if (!plate) {
      throw new Error('The scheme has no plate for East County.');
    }
    fireEvent.click(plate);
    expect(await screen.findByRole('heading', { level: 1, name: 'East County' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/map/east');
  });

  it('shows the frame of a place and no frame where the place has none', async () => {
    const { router } = renderAppAt('/map/harbor');
    await waitFor(() => expect(document.querySelector('img[src="/harbor.webp"]')).toBeInTheDocument());
    await act(() => router.navigate('/map/old-town'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Old Town' })).toBeInTheDocument();
    expect(document.querySelector('img')).not.toBeInTheDocument();
  });

  it('lists the points of a place with their marks and keeps a later point closed', async () => {
    renderAppAt('/map/harbor');
    expect(await screen.findByRole('heading', { level: 1, name: 'Harbor' })).toBeInTheDocument();
    expect(readRows('Места')).toEqual(['Old Town 2 точки']);
    const points = screen.getAllByRole('article').map((card) => card.textContent);
    expect(points).toEqual([
      'Машина у докаОриентир: Машина у дока.МашиныГотово: Машина у дока',
      'Точка откроется с главы 3.',
    ]);
    expect(screen.queryByText('Машина третьей главы')).not.toBeInTheDocument();
  });

  it('marks an approximate spot, a disputed one and a layer this build has no name for', async () => {
    renderAppAt('/map/old-town');
    const pier = (await screen.findByText('Карта у пирса')).closest('article') as HTMLElement;
    expect(
      within(pier)
        .getAllByRole('listitem')
        .map((badge) => badge.textContent),
    ).toEqual(['Коллекции', 'Место приблизительное']);
    const pad = screen.getByText('Площадка').closest('article') as HTMLElement;
    expect(
      within(pad)
        .getAllByRole('listitem')
        .map((badge) => badge.textContent),
    ).toEqual(['helipad', 'Спорный']);
  });

  it('counts only the chosen layer and keeps the choice in the address', async () => {
    const { router, user } = renderAppAt('/map/east');
    await screen.findByRole('heading', { level: 1, name: 'East County' });
    await user.click(screen.getByRole('radio', { name: 'Машины' }));
    expect(readRows('Места')).toEqual(['Harbor 2 точки']);
    expect(router.state.location.search).toBe('?layer=vehicle');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('shows every layer for a layer the bundle does not have', async () => {
    renderAppAt('/map/east?layer=stash');
    expect(await screen.findByRole('radio', { name: 'Все точки' })).toBeChecked();
    expect(readRows('Места')).toEqual(['Harbor 4 точки']);
  });

  it('narrows the points to a collection and shows them all again on request', async () => {
    const { router, user } = renderAppAt('/map/east?collection=cards');
    expect(await screen.findByRole('group', { name: 'Показаны только точки коллекции "Карты".' })).toBeVisible();
    expect(readRows('Места')).toEqual(['Harbor 1 точка']);
    await user.click(screen.getByRole('button', { name: 'Показать все точки' }));
    expect(readRows('Места')).toEqual(['Harbor 4 точки']);
    // The button left with its notice, so focus sits on the places it widened.
    expect(screen.getByRole('list', { name: 'Места' }).closest('[tabindex="-1"]')).toHaveFocus();
    expect(router.state.location.search).toBe('');
  });

  it('keeps the filters on the way down to the place where the points are, but not the picked point', async () => {
    const { router, user } = renderAppAt('/map?collection=cards&layer=collectible&point=pier-card');
    await user.click(await screen.findByRole('link', { name: /East County/ }));
    await user.click(await screen.findByRole('link', { name: /Harbor/ }));
    expect(router.state.location.search).toBe('?collection=cards&layer=collectible');
    expect(screen.getByRole('group', { name: 'Показаны только точки коллекции "Карты".' })).toBeVisible();
    expect(readRows('Места')).toEqual(['Old Town 1 точка']);
  });

  it('ignores a collection of a later chapter in the address instead of naming it', async () => {
    renderAppAt('/map/east?collection=murals');
    expect(await screen.findByRole('heading', { level: 1, name: 'East County' })).toBeInTheDocument();
    expect(readRows('Места')).toEqual(['Harbor 4 точки']);
    expect(screen.queryByText(/Фрески/)).not.toBeInTheDocument();
  });

  it('hides vehicles the player cannot take until asked for them, and keeps that choice in the address', async () => {
    const { router, user } = renderAppAt('/map', { ...CHAPTER_TWO, chapter: 3 });
    await openFilters(user);
    const box = await screen.findByRole('switch', { name: 'Только доступные машины' });
    expect(box).toBeChecked();
    expect(readRows('Места')).toEqual(['East County 4 точки', 'West County']);
    await user.click(box);
    expect(readRows('Места')).toEqual(['East County 4 точки', 'West County 1 точка']);
    expect(router.state.location.search).toBe('?takeable=0');
    await user.click(box);
    expect(router.state.location.search).toBe('');
  });

  it('tells a player who asks for a hidden vehicle why it is not there, and blames no filter for a wrong name', async () => {
    const { user } = renderAppAt('/map?q=байк', { ...CHAPTER_TWO, chapter: 3 });
    expect(await screen.findByText(/^Такая машина есть, но в вашей главе её не взять/)).toHaveAttribute(
      'role',
      'status',
    );
    await openFilters(user);
    await user.click(screen.getByRole('switch', { name: 'Только доступные машины' }));
    expect(await screen.findByText('Байк у клуба')).toBeInTheDocument();
    expect(screen.queryByText(/^Такая машина есть/)).not.toBeInTheDocument();
    cleanup();
    renderAppAt('/map?q=ыыыыы', { ...CHAPTER_TWO, chapter: 3 });
    expect(await screen.findByText('По запросу "ыыыыы" ничего нет.')).toBeInTheDocument();
  });

  it('reads an old address that asked to hide vehicles as the default', async () => {
    const { user } = renderAppAt('/map?takeable=1', { ...CHAPTER_TWO, chapter: 3 });
    await openFilters(user);
    expect(await screen.findByRole('switch', { name: 'Только доступные машины' })).toBeChecked();
  });

  it('offers no vehicle filter in a place without a vehicle it could hide', async () => {
    const { user } = renderAppAt('/map/east', { ...CHAPTER_TWO, chapter: 3 });
    await openFilters(user);
    expect(screen.getByRole('switch', { name: 'Скрыть найденное' })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Только доступные машины/ })).not.toBeInTheDocument();
  });

  it('offers no vehicle filter when every vehicle can be taken in the chapter', async () => {
    const { user } = renderAppAt('/map', CHAPTER_TWO);
    await openFilters(user);
    expect(screen.getByRole('switch', { name: 'Скрыть найденное' })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Только доступные машины/ })).not.toBeInTheDocument();
    expect(readRows('Места')).toEqual(['East County 4 точки', 'West County 1 точка']);
  });

  it('keeps the places when the scheme does not load', async () => {
    server.failing.add(MAP_STATE_FILE);
    renderAppAt('/map');
    expect(await screen.findByText('Не удалось загрузить схему. Места ниже доступны и без неё.')).toBeInTheDocument();
    expect(readRows('Места')).toEqual(['East County 4 точки', 'West County 1 точка']);
  });

  it('keeps a place of a later chapter closed, in the list and at its own address', async () => {
    renderAppAt('/map/west');
    expect(await screen.findByRole('heading', { level: 1, name: 'West County' })).toBeInTheDocument();
    expect(readRows('Места')).toEqual(['Место откроется с главы 3.']);
  });

  it('shows nothing inside a closed place opened by its address', async () => {
    renderAppAt('/map/later-isle');
    expect(await screen.findByText('Место откроется с главы 3.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Карта' })).toBeInTheDocument();
    expect(screen.queryByText('Later Isle')).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('answers an unknown place as a missing page', async () => {
    renderAppAt('/map/atlantis');
    expect(await screen.findByRole('heading', { level: 1, name: 'Такой страницы нет' })).toBeInTheDocument();
  });
});
