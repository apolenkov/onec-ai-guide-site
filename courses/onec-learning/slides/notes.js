function readPageNotes() {
  const script = document.getElementById("deckNotes");
  if (script === null) throw new Error("notes.js: the page has no #deckNotes");
  return JSON.parse(script.textContent);
}
const { sources, notes: slideNotes } = readPageNotes();
// deck.js reads the same top-level bindings; check that every note points to a known source.
function validateNoteRefs(refs) {
  refs.forEach((key) => {
    if (!(key in sources)) throw new Error(`notes.js: unknown source ${key}`);
  });
}
function validateNotes() {
  slideNotes.forEach((note) => {
    validateNoteRefs(note.refs);
  });
}
validateNotes();
