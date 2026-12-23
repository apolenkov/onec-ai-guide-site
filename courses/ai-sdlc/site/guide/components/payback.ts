// The picture of the hours that return the price and the fields where a reader puts in their own team.

import { escapeHtml } from "../../html-text.ts";
import {
  type Cost,
  HOUR,
  hoursToReturn,
  type Range,
  span,
  TEAM,
  WEEKS,
  yearCost,
} from "../economy.ts";

/** A cell of the scale is half an hour; the scale ends at ten hours. */
const CELLS = 20;
const PER_HOUR = 2;

export interface PaybackRow {
  name: string;
  hours: Range<number>;
  /** The colors: the AI, or gray for what is bought for another reason. */
  kind: "ai" | "plain";
}

function rowHtml({ name, hours, kind }: PaybackRow, mark: number): string {
  const [sure, most] = hours.map((value) => Math.max(1, Math.round(value * PER_HOUR)));
  const fill = (index: number): string => {
    if (index < (sure ?? 0)) return "full";
    return index < (most ?? 0) ? "maybe" : "";
  };
  const cells = Array.from({ length: CELLS }, (_value, index) => {
    const classes = [fill(index), index === mark * PER_HOUR - 1 ? "mark" : ""].filter(Boolean);
    return classes.length === 0 ? "<i></i>" : `<i class="${classes.join(" ")}"></i>`;
  });
  return `<li class="scale-${kind}"><h3>${escapeHtml(name)}</h3><b>${span(hours)}&nbsp;ч</b><div class="scale" aria-hidden="true">${cells.join("")}</div></li>`;
}

/** Hours a week for each way on one scale; the line stands at the hours people name. */
export function payback(rows: readonly PaybackRow[], mark: number): string {
  return `<ul class="payback">${rows.map((row) => rowHtml(row, mark)).join("")}</ul>`;
}

function answerHtml(cost: Cost): string {
  const { money, moneyEach, hours, hoursEach } = cost;
  const value = hoursToReturn(yearCost(cost, TEAM), TEAM).toLocaleString("ru-RU", {
    maximumFractionDigits: 1,
  });
  return `<span data-money="${String(money)}" data-money-each="${String(moneyEach)}" data-hours="${String(hours)}" data-hours-each="${String(hoursEach)}">${value}</span>`;
}

/** Two fields and the hours for each way. It needs a script, so the script shows it. */
export function counter(
  heading: string,
  ways: readonly (readonly [name: string, costs: Range<Cost>])[],
): string {
  const answers = ways.map(
    ([name, [low, high]]) =>
      `<span>${escapeHtml(name)}: <b>${answerHtml(low)}-${answerHtml(high)}&nbsp;ч</b></span>`,
  );
  return `<section class="part counter" data-weeks="${String(WEEKS)}" hidden><h2>${escapeHtml(heading)}</h2>
<div class="fields"><label>Человек<input id="people" type="number" inputmode="numeric" min="1" max="50" value="${String(TEAM)}"></label>
<label>Час работы, ₽<input id="hour" type="number" inputmode="numeric" min="100" max="20000" value="${String(HOUR)}"></label></div>
<output for="people hour">${answers.join("")}</output></section>`;
}
