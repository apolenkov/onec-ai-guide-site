/**
 * PptxGenJS for the PowerPoint builds of the course.
 *
 * Node loads the ES build of pptxgenjs, whose default export is the class itself, while the package typings
 * describe a CommonJS module, so TypeScript sees the class one level deeper, under `.default`. The check below
 * picks whichever shape is present at run time; both builds create presentations through `PptxGenJS`.
 * The settings of a deck (layout, author, title, subject, theme) are written by `describeDeck`, the only place
 * that assigns them.
 */
import pptxgenModule from "pptxgenjs";

export type Presentation = import("pptxgenjs").default;
export type Slide = import("pptxgenjs").default.Slide;
export type TextProps = import("pptxgenjs").default.TextProps;
export type TextPropsOptions = import("pptxgenjs").default.TextPropsOptions;
export type TableRow = import("pptxgenjs").default.TableRow;
export type TableCell = import("pptxgenjs").default.TableCell;
export type ThemeProps = import("pptxgenjs").default.ThemeProps;

export const PptxGenJS = "default" in pptxgenModule ? pptxgenModule.default : pptxgenModule;

/** What a deck says about itself; `subject` and `theme` stay as the library has them when they are left out. */
export interface DeckSettings {
  layout: string;
  author: string;
  title: string;
  subject?: string;
  theme?: ThemeProps;
}

/** Sets the layout, author, title, and the subject and theme when given: pptxgenjs takes them only by assignment. */
export function describeDeck(deck: Presentation, settings: DeckSettings): void {
  deck.layout = settings.layout;
  deck.author = settings.author;
  deck.title = settings.title;
  if (settings.subject !== undefined) deck.subject = settings.subject;
  if (settings.theme !== undefined) deck.theme = settings.theme;
}
