/**
 * The most a built page may weigh, in bytes. A chapter is read as one page, so the limit is set for the
 * reader: 120 KB of text and markup still opens at once on a phone. Built pages are marked as
 * linguist-generated in .gitattributes, so the size guard for hand-written files does not apply to them.
 */
export const PAGE_WEIGHT_LIMIT = 120_000;
