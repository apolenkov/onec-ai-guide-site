// What the AI costs a team of 1C in the first year and how many hours a week it must save to pay for itself.
// Prices are read on the pages named in pages/price.ts; hours of work and the price of an hour are our assumptions.

/** Rubles for an hour of a developer: an assumption, a reader puts in their own. */
export const HOUR = 2000;
/** Weeks of work in a year: 52 without a vacation of four weeks and two weeks of holidays. */
export const WEEKS = 46;
/** Hours a developer saves in a week by the survey: an estimate of its participants. */
export const SURVEY_HOURS = 2;

export const TRIAL = 2;
export const TEAM = 20;

/** Money and hours of one year: a part that does not depend on the team and a part for each person. */
export interface Cost {
  money: number;
  moneyEach: number;
  hours: number;
  hoursEach: number;
}

/** The least and the most a way may cost. */
export type Range<T> = readonly [low: T, high: T];

const ITS = 75_924;
/** The dearest level of the API for a year. */
const API_CORP = 120_000;
const CARD_96 = 3_043_200;
const CARD_48 = 1_255_200;
/** 32 cores and 192 GB, new. */
const SERVER = 2_963_629;
/** 128 cores and 512 GB, restored. */
const SERVER_USED = 1_388_000;
const SERVER_3_CARDS = 9_200_000;

const learning = 10;
export const naparnik: Range<Cost> = [
  { money: 0, moneyEach: 0, hours: 0, hoursEach: learning },
  { money: ITS, moneyEach: API_CORP, hours: 0, hoursEach: learning },
];

/** Hours of work around a model of the company: setting up once, watching over it each week, learning for each person. */
const SETUP = { trial: 60, team: 200 };
const WATCHING = { trial: 2, team: 8 };
const MODEL_LEARNING = 8;
const teamWork = {
  moneyEach: 0,
  hours: SETUP.team + WATCHING.team * WEEKS,
  hoursEach: MODEL_LEARNING,
};
const trialWork = {
  moneyEach: 0,
  hours: SETUP.trial + WATCHING.trial * WEEKS,
  hoursEach: MODEL_LEARNING,
};
export const ownModel: Range<Cost> = [
  { ...teamWork, money: SERVER + CARD_96 },
  { ...teamWork, money: SERVER_3_CARDS },
];
/** The least is for a team that has a server for the trial already. */
export const ownModelTrial: Range<Cost> = [
  { ...trialWork, money: CARD_96 },
  { ...trialWork, money: SERVER + CARD_96 },
];

export const trialServer: Range<number> = [SERVER_USED, SERVER];
/** Four servers of 64 cores and three cards; a new server of 64 cores is counted as two of 32. */
const SERVERS = 4;
const NEW_FOR_ONE = 2;
const CARDS = 3;
export const teamServers: Range<number> = [
  SERVERS * SERVER_USED + CARDS * CARD_48,
  SERVERS * NEW_FOR_ONE * SERVER + CARDS * CARD_96,
];
/** 1C for the trial; ADP, Termidesk and 1C for the team (pages/adp.ts). */
const ONEC_TRIAL = 53_100;
const ADP_TEAM = 7_200_000;
const TERMIDESK_TEAM = 202_400;
const ONEC_TEAM = 272_900;
const plus = ([low, high]: Range<number>, prices: readonly number[]): Range<number> => {
  const more = prices.reduce((sum, value) => sum + value, 0);
  return [low + more, high + more];
};
export const adpTrial = plus(trialServer, [ONEC_TRIAL]);
export const adpTeam = plus(teamServers, [ADP_TEAM, TERMIDESK_TEAM, ONEC_TEAM]);

export function yearCost(cost: Cost, people: number, hour = HOUR): number {
  return cost.money + cost.moneyEach * people + (cost.hours + cost.hoursEach * people) * hour;
}

/** Hours a week each person must save to return the sum in a year. */
export function hoursToReturn(sum: number, people: number, hour = HOUR): number {
  return sum / (people * WEEKS * hour);
}

/** What the saved hours of a year are worth. */
export function saved(people: number, hours = SURVEY_HOURS, hour = HOUR): number {
  return people * WEEKS * hours * hour;
}

/** Years until the model returns its price when only the watching over it goes on. */
export function yearsToReturn(cost: Cost, people: number): number {
  const watching = WATCHING.team * WEEKS * HOUR;
  return (yearCost(cost, people) - watching) / (saved(people) - watching);
}

/** From here on a number has no fraction. */
const WHOLE = 15;
const THOUSAND = 1000;
const MILLION = 1_000_000;
const DIGITS = { maximumFractionDigits: 1 };
const said = (value: number): string => value.toLocaleString("ru-RU", DIGITS);

/** "0,2-0,8"; from fifteen on without a fraction. */
export function span([low, high]: Range<number>): string {
  const [from, to] = [low, high].map((value) => said(value < WHOLE ? value : Math.round(value)));
  return `${from ?? ""}-${to ?? ""}`;
}

/** The unit a sum is said in: thousands or millions of rubles. */
function unitOf(sum: number): readonly [unit: number, name: string] {
  return sum < MILLION ? [THOUSAND, "\u00A0тыс.\u00A0₽"] : [MILLION, "\u00A0млн\u00A0₽"];
}

/** A range of money. */
export function money([low, high]: Range<number>): string {
  const [unit, name] = unitOf(high);
  return `${span([low / unit, high / unit])}${name}`;
}

/** One sum of money. */
export function sumOf(value: number): string {
  const [unit, name] = unitOf(value);
  return `${said(value / unit)}${name}`;
}
