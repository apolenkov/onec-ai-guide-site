// The sums of the page of prices, counted here by hand from the prices of the shops and of 1C.
import assert from "node:assert/strict";
import test from "node:test";

import {
  adpTeam,
  adpTrial,
  hoursToReturn,
  money,
  naparnik,
  ownModel,
  ownModelTrial,
  type Range,
  saved,
  span,
  TEAM,
  teamServers,
  TRIAL,
  yearCost,
  yearsToReturn,
} from "./economy.ts";

const each = <T>([low, high]: Range<T>, count: (value: T) => number): Range<number> => [
  count(low),
  count(high),
];
const round = (value: number): number => Math.round(value * 100) / 100;

test("the assistant costs only the hours of learning or the API and a new contract too", () => {
  assert.deepEqual(
    each(naparnik, (cost) => yearCost(cost, TRIAL)),
    [40_000, 223_924],
  );
  assert.deepEqual(
    each(naparnik, (cost) => yearCost(cost, TEAM)),
    [400_000, 1_555_924],
  );
  assert.deepEqual(
    each(naparnik, (cost) => round(hoursToReturn(yearCost(cost, TEAM), TEAM))),
    [0.22, 0.85],
  );
});

test("a model of the company costs a server, a card and the work around them", () => {
  assert.deepEqual(
    each(ownModel, (cost) => yearCost(cost, TEAM)),
    [7_462_829, 10_656_000],
  );
  assert.deepEqual(
    each(ownModelTrial, (cost) => yearCost(cost, TRIAL)),
    [3_379_200, 6_342_829],
  );
  assert.deepEqual(
    each(ownModel, (cost) => round(hoursToReturn(yearCost(cost, TEAM), TEAM))),
    [4.06, 5.79],
  );
  assert.deepEqual(
    each(ownModel, (cost) => round(yearsToReturn(cost, TEAM))),
    [2.28, 3.37],
  );
});

test("the servers beside ADP and its licenses", () => {
  assert.deepEqual(teamServers, [9_317_600, 32_838_632]);
  assert.deepEqual(adpTeam, [16_992_900, 40_513_932]);
  assert.deepEqual(adpTrial, [1_441_100, 3_016_729]);
});

test("two hours a week of twenty people are worth 3,68 million", () => {
  assert.equal(saved(TEAM), 3_680_000);
  assert.equal(saved(TRIAL), 368_000);
});

test("a dearer hour makes the hardware return sooner", () => {
  const [low] = ownModel;
  assert.ok(
    hoursToReturn(yearCost(low, TEAM, 4000), TEAM, 4000) < hoursToReturn(yearCost(low, TEAM), TEAM),
  );
});

test("a range is short: a comma, no fraction from fifteen on, thousands below a million", () => {
  assert.equal(span([0.217, 0.846]), "0,2-0,8");
  assert.equal(span([9.24, 22.02]), "9,2-22");
  assert.equal(money([40_000, 223_924]), "40-224\u00A0тыс.\u00A0₽");
  assert.equal(money([400_000, 1_555_924]), "0,4-1,6\u00A0млн\u00A0₽");
});
