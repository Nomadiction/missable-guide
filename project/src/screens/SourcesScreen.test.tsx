import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { SOURCES_FILE } from '../test/fixtures/bundleFixture';
import { renderAppAt } from '../test/renderAppAt';

const readRows = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

describe('sources page', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    server = installFakeBundleServer();
  });

  it('says how facts are checked, counts each tier and links every fan base', async () => {
    renderAppAt('/settings/sources');
    expect(await screen.findByRole('heading', { level: 1, name: 'Источники' })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Как проверяем' })).getAllByRole('listitem')).toHaveLength(7);
    expect(await screen.findByRole('list', { name: 'Уровни источников' })).toBeInTheDocument();
    expect(readRows('Уровни источников')).toEqual([
      'A: Rockstar и сама игра1 источник',
      'B: издания с автором и датой1 источник',
      'C: фанатские базы и вики4 источника',
      'D: гайд-сайты, только подсказка, где искать1 источник',
    ]);
    expect(screen.getByRole('link', { name: 'Fan Wiki (откроется в браузере)' })).toHaveAttribute(
      'href',
      'https://www.fanwiki.example',
    );
    expect(screen.getByText(/gtadb.org and all contributors/)).toBeInTheDocument();
    expect(screen.getByText('Подложка карты: GTA VI Map Tiles (CC BY 4.0), map.gtadb.org.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Картинки' })).toHaveTextContent('© Rockstar Games');
    expect(screen.getByRole('link', { name: 'gtadb.org (откроется в браузере)' })).toHaveAttribute(
      'href',
      'https://gtadb.org',
    );
    expect(screen.getByRole('link', { name: 'лицензия CC BY 4.0 (откроется в браузере)' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by/4.0/',
    );
  });

  it('keeps the rules when the sources do not load', async () => {
    server.failing.add(SOURCES_FILE);
    renderAppAt('/settings/sources');
    expect(await screen.findByText('Не удалось загрузить источники.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Как проверяем' })).toBeInTheDocument();
  });
});
