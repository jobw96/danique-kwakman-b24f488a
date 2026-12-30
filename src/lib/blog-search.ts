import { isValidElement } from 'react';
import type { ReactNode } from 'react';

/** Haalt zichtbare tekst uit geneste blogcontent, ook binnen links en eigen componenten. */
const extractText = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(' ');
  if (isValidElement<{ children?: ReactNode; omschrijving?: string }>(node)) {
    return [extractText(node.props.children), node.props.omschrijving ?? ''].filter(Boolean).join(' ');
  }
  return '';
};

export const extractBlogText = (node: ReactNode) => extractText(node).replace(/\s+/g, ' ').trim();

/** Normaliseert zoekopdracht en blogtekst; PCOS en PMOS zijn synoniemen. */
export const normalizeBlogSearch = (value: string) => value
  .toLocaleLowerCase('nl-NL')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\bpmos\b/g, 'pcos')
  .replace(/\s+/g, ' ')
  .trim();

/** Elk zoekwoord moet in de blog voorkomen; een lege zoekopdracht toont alles. */
export const matchesBlogQuery = (searchText: string, query: string) => {
  const haystack = normalizeBlogSearch(searchText);
  const terms = normalizeBlogSearch(query).split(' ').filter(Boolean);
  return terms.every(term => haystack.includes(term));
};
