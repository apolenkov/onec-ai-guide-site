/**
 * PptxGenJS for the PowerPoint builds of the course.
 *
 * Node loads the ES build of pptxgenjs, whose default export is the class itself, while the package typings
 * describe a CommonJS module, so TypeScript sees the class one level deeper, under `.default`. The check below
 * picks whichever shape is present at run time; both builds create presentations through `PptxGenJS`.
 */
import pptxgenModule from "pptxgenjs";

export type Presentation = import("pptxgenjs").default;
export type Slide = import("pptxgenjs").default.Slide;
export type TextProps = import("pptxgenjs").default.TextProps;
export type TextPropsOptions = import("pptxgenjs").default.TextPropsOptions;
export type TableRow = import("pptxgenjs").default.TableRow;
export type TableCell = import("pptxgenjs").default.TableCell;

export const PptxGenJS =
  "default" in pptxgenModule ? pptxgenModule.default : pptxgenModule;
