// Marks the places where a line may and may not end: inside a long Russian word it may, inside a short term it may not. The browser of a phone often has no hyphenation rules
// for Russian, so the build marks the places itself; the styles let them work on a narrow screen only.

const SOFT_HYPHEN = "\u00ad";
/** The shortest word that is divided in the text and in headings, where the letters are larger. */
const LONG_WORD = 11;
const LONG_HEADING_WORD = 9;
/** A product name like 1C:EDT keeps its prefix, so the word after the prefix has less room. */
const LONG_NAME = 7;
/** The least number of letters on each side of the hyphen. */
const EDGE = 3;
const SKIPPED = new Set(["head", "script", "style", "pre", "code", "option", "textarea"]);
/** Words of a table are never divided: the table scrolls sideways. */
const UNDIVIDED = "table";
const WORD_JOINER = "\u2060";
const NO_BREAK_SPACE = "\u00a0";
/** Terms with a hyphen that stay on one line. */
const WHOLE_TERM = /(?:AI-(?=DLC)|прайс-(?=лист))/giu;
/** A number and the unit of time after it. */
const TIME =
  /(\d)\s+(?=(?:мин|ч|час[а-яё]*|минут[а-яё]*|дн[а-яё]+|день|недел[а-яё]+|месяц[а-яё]*)(?![а-яё]))/giu;
const HEADINGS = new Set(["h1", "h2", "h3", "h4", "summary"]);
/** A consonant before a vowel, together with R or L after a stop, if the letters before it have a vowel. */
const SYLLABLE =
  /(?<=[аеёиоуыэюя][а-яё]*)(?:[бвгдкптф][рл]|(?<![бвгдкптф](?=[рл]))[бвгджзклмнпрстфхцчшщ])(?=[аеёиоуыэюя])/giu;
const RUSSIAN_WORD = /(1[СC]:)?([а-яё]+)/giu;
/** A comment, a tag, where a quoted attribute may hold ">", or the text up to the next tag. */
const TOKEN = /<!--[\s\S]*?-->|<\/?([a-z][a-z0-9-]*)(?:"[^"]*"|'[^']*'|[^"'>])*>|[^<]+/giu;

/** The word with a soft hyphen at the start of every syllable that leaves enough letters on both sides. */
export function divided(word: string): string {
  return word.replace(SYLLABLE, (syllable: string, index: number) =>
    index >= EDGE && index <= word.length - EDGE ? `${SOFT_HYPHEN}${syllable}` : syllable,
  );
}

/** The elements open after a tag, of those that change how words are divided. */
function openAfter(open: readonly string[], tag: string, name: string): readonly string[] {
  if (!SKIPPED.has(name) && !HEADINGS.has(name) && name !== UNDIVIDED) return open;
  return tag.startsWith("</") ? open.toSpliced(open.lastIndexOf(name), 1) : [...open, name];
}

/** The text with its terms and times kept on one line. */
function whole(text: string): string {
  return text
    .replace(WHOLE_TERM, (start) => start + WORD_JOINER)
    .replace(TIME, (_found, digit: string) => digit + NO_BREAK_SPACE);
}

function dividedText(text: string, open: readonly string[]): string {
  if (open.includes(UNDIVIDED)) return text;
  const shortest = open.length > 0 ? LONG_HEADING_WORD : LONG_WORD;
  return text.replace(RUSSIAN_WORD, (found, prefix: string | undefined, word: string) => {
    const least = prefix === undefined ? shortest : LONG_NAME;
    return word.length < least ? found : `${prefix ?? ""}${divided(word)}`;
  });
}

function markedText(text: string, open: readonly string[]): string {
  return open.some((name) => SKIPPED.has(name)) ? text : dividedText(whole(text), open);
}

/** The page with the marks in its text; tags, code and the head stay as they are. */
export function withSoftHyphens(html: string): string {
  let open: readonly string[] = [];
  return html.replace(TOKEN, (token: string, name: string | undefined) => {
    if (!token.startsWith("<")) return markedText(token, open);
    open = openAfter(open, token, name?.toLowerCase() ?? "");
    return token;
  });
}
