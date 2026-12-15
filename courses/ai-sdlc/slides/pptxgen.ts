/**
 * PptxGenJS for the PowerPoint builds of the course.
 *
 * Node loads the ES build of pptxgenjs, whose default export is the class itself, while the package typings
 * describe a CommonJS module, so TypeScript sees the class one level deeper, under `.default`. The check below
 * picks whichever shape is present at run time; both builds create presentations through `PptxGenJS`.
 * A deck is created inside `describeDeck`, the only place that assigns its settings (layout, author,
 * title, subject, theme) to the local deck.
 */
import pptxgenModule from "pptxgenjs";

export type Presentation = import("pptxgenjs").default;
export type Slide = import("pptxgenjs").default.Slide;
export type TextProps = import("pptxgenjs").default.TextProps;
export type TextPropsOptions = import("pptxgenjs").default.TextPropsOptions;
export type TableRow = import("pptxgenjs").default.TableRow;
export type TableCell = import("pptxgenjs").default.TableCell;
type ThemeProps = import("pptxgenjs").default.ThemeProps;

export const PptxGenJS = "default" in pptxgenModule ? pptxgenModule.default : pptxgenModule;

/** What a deck says about itself; `subject` and `theme` stay as the library has them when they are left out. */
export interface DeckSettings {
  layout: string;
  author: string;
  title: string;
  subject?: string;
  theme?: ThemeProps;
}

/**
 * Creates a deck, runs `configure` on it, then sets layout, author, title, and subject and theme when
 * given: pptxgenjs takes the settings only by assignment and custom layouts only after defineLayout.
 */
export function describeDeck(
  settings: DeckSettings,
  configure?: (deck: Presentation) => void,
): Presentation {
  const deck = new PptxGenJS();
  if (configure !== undefined) configure(deck);
  deck.layout = settings.layout;
  deck.author = settings.author;
  deck.title = settings.title;
  if (settings.subject !== undefined) deck.subject = settings.subject;
  if (settings.theme !== undefined) deck.theme = settings.theme;
  return deck;
}
