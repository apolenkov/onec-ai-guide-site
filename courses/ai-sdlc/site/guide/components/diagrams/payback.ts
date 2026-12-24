// The picture of the hours that return the price and the fields where a reader puts in their own team.

import { escapeHtml } from "../../../html-text.ts";
import {
  type Cost,
  HOUR,
  hoursToReturn,
  type Range,
  span,
  TEAM,
  WEEKS,
  yearCost,
} from "../../economy.ts";

/** A cell of the scale is half an hour; the scale ends at ten hours. */
const CELLS = 20;
const PER_HOUR = 2;

interface Named {
  name: string;
  /** The colors: the AI, or gray for what is bought for another reason. */
  kind: "ai" | "plain";
}

/** A way counted again for the team of the reader, or one counted for one team only, which its row says. */
export type PaybackRow = Named & ({ costs: Range<Cost> } | { hours: Range<number>; only: string });

function answerHtml(cost: Cost): string {
  const { money, moneyEach, hours, hoursEach } = cost;
  const value = hoursToReturn(yearCost(cost, TEAM), TEAM).toLocaleString("ru-RU", {
    maximumFractionDigits: 1,
  });
  return `<span data-money="${String(money)}" data-money-each="${String(moneyEach)}" data-hours="${String(hours)}" data-hours-each="${String(hoursEach)}">${value}</span>`;
}

/** The hours of a row for the team of the site, and how they are written. */
function hoursOf(row: PaybackRow): { hours: Range<number>; said: string; under: string } {
  if ("only" in row) {
    return {
      hours: row.hours,
      said: span(row.hours),
      under: `<small>${escapeHtml(row.only)}</small>`,
    };
  }
  const [low, high] = row.costs;
  const count = (cost: Cost): number => hoursToReturn(yearCost(cost, TEAM), TEAM);
  return {
    hours: [count(low), count(high)],
    said: `${answerHtml(low)}-${answerHtml(high)}`,
    under: "",
  };
}

function rowHtml(row: PaybackRow, mark: number): string {
  const { name, kind } = row;
  const { hours, said, under } = hoursOf(row);
  const [sure, most] = hours.map((value) => Math.max(1, Math.round(value * PER_HOUR)));
  const fill = (index: number): string => {
    if (index < (sure ?? 0)) return "full";
    return index < (most ?? 0) ? "maybe" : "";
  };
  const cells = Array.from({ length: CELLS }, (_value, index) => {
    const classes = [
      fill(index),
      index === mark * PER_HOUR - 1 ? "mark" : "",
      index === CELLS - 1 && (most ?? 0) > CELLS ? "more" : "",
    ].filter(Boolean);
    return classes.length === 0 ? "<i></i>" : `<i class="${classes.join(" ")}"></i>`;
  });
  return `<li class="scale-${kind}"><h3>${escapeHtml(name)}</h3><b>${said}&nbsp;ч</b>${under}<div class="scale" aria-hidden="true">${cells.join("")}</div></li>`;
}

/** The fields of a reader's own team. They need a script, so the script shows them. The answer and the hint lie in
 * one place, so the page keeps its height while a reader types. */
function fields(): string {
  return `<div class="team" hidden><p><b>Подставьте свою команду</b></p>
<div class="fields"><label>Человек, от 10 до 50<input id="people" type="number" inputmode="numeric" min="10" max="50" required value="${String(TEAM)}"></label>
<label>Час работы, от 1&nbsp;000 до 10&nbsp;000&nbsp;₽<input id="hour" type="number" inputmode="numeric" min="1000" max="10000" required value="${String(HOUR)}"></label></div>
<output for="people hour"><span class="ask" hidden>Введите целые числа: от 10 до 50 человек, час от 1&nbsp;000 до 10&nbsp;000&nbsp;₽. Для двоих смотрите пробу в таблице ниже. Полосы пока прежние</span><span class="now">На полосах: людей <b data-team>${String(TEAM)}</b>, час <b data-price>${HOUR.toLocaleString("ru-RU")}</b>&nbsp;₽</span></output></div>`;
}

/** Hours a week for each way on one scale, under the fields that count them again; the line stands at the hours
 * people name. */
export function payback(rows: readonly PaybackRow[], mark: number): string {
  return `<div class="counter" data-weeks="${String(WEEKS)}" data-per-hour="${String(PER_HOUR)}">${fields()}
<ul class="payback">${rows.map((row) => rowHtml(row, mark)).join("")}</ul></div>`;
}
