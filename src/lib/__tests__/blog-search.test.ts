import React from 'react';
import { describe, expect, it } from 'vitest';
import { extractBlogText, matchesBlogQuery } from '../blog-search';

describe('blog zoeken', () => {
  it('zoekt zonder op hoofdletters te letten', () => {
    expect(matchesBlogQuery('Alles wat jij moet weten over PMS', 'pms')).toBe(true);
  });

  it('zoekt in geneste blogtekst', () => {
    const content = React.createElement('p', null, 'Bouw je maaltijden op uit ', React.createElement('strong', null, 'eiwitten'));
    expect(extractBlogText(content)).toBe('Bouw je maaltijden op uit eiwitten');
    expect(matchesBlogQuery(extractBlogText(content), 'eiwitten')).toBe(true);
  });

  it('vindt PCOS en PMOS als hetzelfde onderwerp', () => {
    expect(matchesBlogQuery('Wat is PCOS?', 'PMOS')).toBe(true);
    expect(matchesBlogQuery('Wat is PMOS?', 'PCOS')).toBe(true);
  });

  it('laat een lege zoekopdracht alle blogs toe', () => {
    expect(matchesBlogQuery('Een blog over darmen', '')).toBe(true);
  });
});
