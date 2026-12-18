// eslint-disable-next-line import/no-extraneous-dependencies
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Breadcrumbs } from './Breadcrumbs.js';

const items = [
  { title: 'Home', path: '/' },
  { title: 'Part I — Background', path: '/part-1' },
  { title: 'Vector Spaces' },
];

const classesOf = (attributes: string) =>
  (attributes.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/);

describe('Breadcrumbs', () => {
  // A title truncates (`truncate max-w-[12rem]`) only if every flex item around it can
  // shrink below its content's width. Flex items default to `min-width: auto`, so without
  // `min-w-0` on the item and on the link or span around the title, a long title keeps its
  // full width on a narrow screen and spills over the subject label beside the breadcrumbs.
  it('lets every item, and the link or span around its title, shrink', () => {
    const html = renderToStaticMarkup(createElement(Breadcrumbs, { items }));
    const listItems = [...html.matchAll(/<li([^>]*)>([\s\S]*?)<\/li>/g)];
    expect(listItems).toHaveLength(items.length);
    for (const [, attributes, content] of listItems) {
      expect(classesOf(attributes)).toContain('min-w-0');
      const wrapper = content.match(/<(?:a|span)([^>]*(?:href|aria-current|class="flex)[^>]*)>/);
      expect(wrapper, content).not.toBeNull();
      expect(classesOf(wrapper![1])).toContain('min-w-0');
    }
  });

  it('keeps the truncating span around each title after the first', () => {
    const html = renderToStaticMarkup(createElement(Breadcrumbs, { items }));
    for (const { title } of items.slice(1)) {
      expect(html).toContain(`<span class="truncate max-w-[12rem]">${title}</span>`);
    }
  });
});
