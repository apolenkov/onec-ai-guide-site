// Затраты команды за первый год и время до окупаемости.
// Часы работы и ставку мы оценили сами. Источники цен указаны в pages/price.ts.

/** Ставку разработчика в рублях за час читатель может изменить. */
export const HOUR = 2000;
/** Из 52 недель вычитаем четыре недели отпуска и две недели праздников. */
export const WEEKS = 46;
/** Оценка экономии часов в неделю по опросу разработчиков. */
export const SURVEY_HOURS = 2;

export const TRIAL = 2;
export const TEAM = 20;

/** Годовые затраты делим на общие и зависящие от размера команды. */
export interface Cost {
  money: number;
  moneyEach: number;
  hours: number;
  hoursEach: number;
}

export type Range<T> = readonly [low: T, high: T];

const ITS = 75_924;
/** Верхняя граница годовой стоимости API. */
const API_CORP = 120_000;
const CARD_96 = 3_043_200;
const CARD_48 = 1_255_200;
/** Новый сервер на 32 ядра со 192 ГБ памяти. */
const SERVER = 2_963_629;
/** Восстановленный сервер на 128 ядер с 512 ГБ памяти. */
const SERVER_USED = 1_388_000;
const SERVER_3_CARDS = 9_200_000;

const learning = 10;
export const naparnik: Range<Cost> = [
  { money: 0, moneyEach: 0, hours: 0, hoursEach: learning },
  { money: ITS, moneyEach: API_CORP, hours: 0, hoursEach: learning },
];

/** Настройку считаем один раз, сопровождение — каждую неделю, обучение — для каждого сотрудника. */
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
/** Минимальная стоимость предполагает, что сервер для пилота уже есть. */
export const ownModelTrial: Range<Cost> = [
  { ...trialWork, money: CARD_96 },
  { ...trialWork, money: SERVER + CARD_96 },
];

export const trialServer: Range<number> = [SERVER_USED, SERVER];
/** Четыре сервера по 64 ядра и три карты. Новый сервер на 64 ядра оцениваем как два по 32. */
const SERVERS = 4;
const NEW_FOR_ONE = 2;
const CARDS = 3;
export const teamServers: Range<number> = [
  SERVERS * SERVER_USED + CARDS * CARD_48,
  SERVERS * NEW_FOR_ONE * SERVER + CARDS * CARD_96,
];
/** Для пилота нужна 1С, для команды добавляем ADP и Termidesk. */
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

/** Сколько часов в неделю должен сэкономить каждый, чтобы затраты окупились за год. */
export function hoursToReturn(sum: number, people: number, hour = HOUR): number {
  return sum / (people * WEEKS * hour);
}

/** Годовая экономия в рублях. */
export function saved(people: number, hours = SURVEY_HOURS, hour = HOUR): number {
  return people * WEEKS * hours * hour;
}

export function yearsToReturn(cost: Cost): number {
  const watching = WATCHING.team * WEEKS * HOUR;
  return (yearCost(cost, TEAM) - watching) / (saved(TEAM) - watching);
}

/** Начиная с этого значения показываем целые числа. */
const WHOLE = 15;
const THOUSAND = 1000;
const MILLION = 1_000_000;
const DIGITS = { maximumFractionDigits: 1 };
const said = (value: number): string => value.toLocaleString("ru-RU", DIGITS);

/** Начиная с 15 округляем границы диапазона до целых. */
export function span([low, high]: Range<number>): string {
  const [from, to] = [low, high].map((value) => said(value < WHOLE ? value : Math.round(value)));
  return `${from ?? ""}-${to ?? ""}`;
}

/** Суммы показываем в тысячах или миллионах рублей. */
function unitOf(sum: number): readonly [unit: number, name: string] {
  return sum < MILLION ? [THOUSAND, "\u00A0тыс.\u00A0₽"] : [MILLION, "\u00A0млн\u00A0₽"];
}

export function money([low, high]: Range<number>): string {
  const [unit, name] = unitOf(high);
  return `${span([low / unit, high / unit])}${name}`;
}

export function sumOf(value: number): string {
  const [unit, name] = unitOf(value);
  return `${said(value / unit)}${name}`;
}
