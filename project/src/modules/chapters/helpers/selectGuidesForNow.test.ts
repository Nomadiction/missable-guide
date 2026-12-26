import { describe, expect, it } from 'vitest';

import type { Guide } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { buildGuide, MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { selectGuidesForNow } from './selectGuidesForNow';

const NO_MARKS = { doneFacts: new Set<string>(), doneMissions: new Set<string>(), stepMasks: {} };

// A guide of its own fact, since one tick finishes every guide marked by the same one.
function build(id: string, change: Partial<Guide> = {}): Guide {
  const guide = buildGuide({ id, mark: { kind: 'fact', id: `${id}-fact` } });
  delete guide.when;
  return { ...guide, ...change };
}
const moment = (link: object) => ({ text: 'Когда.', facts: ['ch2-gone'], ...link });

function selectIds(guides: Guide[], marks: Partial<typeof NO_MARKS> = {}, settings: AppSettings = CHAPTER_TWO) {
  return selectGuidesForNow({ ...MAIN_FILE, guides }, settings, { ...NO_MARKS, ...marks }).map(({ id }) => id);
}

describe('selectGuidesForNow', () => {
  it('puts what is started first, then what ends with a mission, then the newest chapter', () => {
    const guides = [
      build('old', { chapter_min: 1 }),
      build('new'),
      build('ending', { when: moment({ before: 'finale-2' }) }),
      build('started', { chapter_min: 1 }),
    ];
    expect(selectIds(guides, { stepMasks: { started: 1 } })).toEqual(['started', 'ending', 'new', 'old']);
  });

  it('names no more than five', () => {
    expect(selectIds(Array.from({ length: 7 }, (_, index) => build(`guide-${index}`)))).toHaveLength(5);
  });

  it('leaves out what is done, what is gone and what has not opened yet', () => {
    const guides = [
      build('done'),
      build('gone', { when: moment({ before: 'opening' }) }),
      build('waiting', { when: moment({ after: 'call-back' }) }),
      build('inside', { when: moment({ during: 'side-job' }) }),
      build('open', { when: moment({ after: 'opening' }) }),
    ];
    const marks = { doneFacts: new Set(['done-fact']), doneMissions: new Set(['opening']) };
    expect(selectIds(guides, marks)).toEqual(['open']);
  });

  it('takes the missions of the chapters behind the player for past, ticked or not', () => {
    const guides = [
      build('gone', { when: moment({ before: 'finale-2' }) }),
      build('open', { when: moment({ after: 'opening' }) }),
    ];
    expect(selectIds(guides, {}, { ...CHAPTER_TWO, chapter: 3 })).toEqual(['open']);
    expect(selectIds(guides, {}, { ...CHAPTER_TWO, chapter: 'done' })).toEqual(['open']);
  });

  it('leaves out what went away with a chapter, though no mission of the guide says so', () => {
    const guides = [
      build('gone', { mark: { kind: 'fact', id: 'ch2-gone' }, when: moment({ after: 'opening' }) }),
      build('gone-job', { topic: 'money-ch2', mark: { kind: 'mission', id: 'call-back' } }),
      build('kept'),
    ];
    const marks = { doneMissions: new Set(['opening']) };
    expect(selectIds(guides, marks)).toEqual(['gone', 'gone-job', 'kept']);
    expect(selectIds(guides, marks, { ...CHAPTER_TWO, chapter: 3 })).toEqual(['kept']);
  });

  it('keeps a started guide whose mission has not come, except in a mission that ends the chapter', () => {
    const guides = [
      build('waiting', { when: moment({ after: 'call-back' }) }),
      build('inside', { when: moment({ during: 'side-job' }) }),
      build('closing', { when: moment({ during: 'finale-2' }) }),
    ];
    expect(selectIds(guides, { stepMasks: { waiting: 1, inside: 1, closing: 1 } })).toEqual(['waiting', 'inside']);
  });

  it('keeps later chapters out even for a player who asked to see all of them', () => {
    expect(selectIds([build('later', { chapter_min: 3 })], {}, { ...CHAPTER_TWO, spoilerMode: 'all' })).toEqual([]);
  });

  it('names nothing past the point of no return', () => {
    expect(selectIds([build('open')], { doneMissions: new Set(['finale-2']) })).toEqual([]);
  });
});
