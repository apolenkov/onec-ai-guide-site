// Each deck page carries its own notes and sources in the JSON of #deckNotes.
// This script reads them and declares `sources` and `slideNotes` for deck.js in the shared global scope.
interface SlideNote {
  text: string;
  refs: readonly string[];
}
interface PageNotes {
  sources: Record<string, readonly [title: string, url: string]>;
  notes: SlideNote[];
}

function readPageNotes(): PageNotes {
  const script = document.getElementById("deckNotes");
  if (script === null) throw new Error("notes.js: the page has no #deckNotes");
  return JSON.parse(script.textContent) as PageNotes;
}

const { sources, notes: slideNotes } = readPageNotes();

// deck.js reads the same top-level bindings; check that every note points to a known source.
function validateNoteRefs(refs: readonly string[]): void {
  refs.forEach((key) => {
    if (!(key in sources)) throw new Error(`notes.js: unknown source ${key}`);
  });
}

function validateNotes(): void {
  slideNotes.forEach((note) => {
    validateNoteRefs(note.refs);
  });
}

validateNotes();
