// One canonical name-normalisation, shared by every join in the pipeline.

/** Drop the disambiguation suffix Yugipedia uses for in-game card pages. */
export function stripSuffix(title) {
  return String(title).replace(/\s*\((?:Tag Force 1|set|Tag Force)\)\s*$/i, '').trim();
}

/**
 * Fold a card name to a comparison key: unicode-normalised, lowercased, and
 * stripped of all punctuation/whitespace. Absorbs the bulk of the cosmetic
 * differences between Yugipedia and YGOPRODeck spellings.
 */
export function normName(name) {
  return String(name)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[–—−]/g, '-')
    .replace(/&amp;/g, '&')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}
