// Shared clipboard for the 1C screen: Cmd+V, Cmd+C and Cmd+X work with the clipboard of this computer.
// noVNC forwards keys to the remote screen, so the browser never starts a paste on its own:
// this module sends the key combination back and carries the text in both directions.
import UI from "./app/ui.js";

const CONTROL = 0xffe3;
const SYNC_MS = 150;
const COPY_CHECK_MS = 500;
const FIRST_SIGN = 0;
const KEY_PREFIX = "Key";
const CLIPBOARD_FIELD_ID = "noVNC_clipboard_text";
const PASTE = "v";
const SHORTCUTS = "cxazs";
const KEY_LETTER = /^Key[A-Z]$/;
const BYTE_MARK_FIRST = 0xd0;
const BYTE_MARK_SECOND = 0xd1;
const LAST_LATIN1 = 0xff;

/** Timers and the client we already subscribed to live here instead of `let` variables. */
const state = { pasteTimer: 0, watchedRfb: null };

const press = (letter) => {
  const code = `${KEY_PREFIX}${letter.toUpperCase()}`;
  const keysym = letter.charCodeAt(FIRST_SIGN);
  UI.rfb.sendKey(CONTROL, "ControlLeft", true);
  UI.rfb.sendKey(keysym, code, true);
  UI.rfb.sendKey(keysym, code, false);
  UI.rfb.sendKey(CONTROL, "ControlLeft", false);
};
const inPanel = (event) =>
  event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement;
const letterOf = (event) =>
  KEY_LETTER.test(event.code) ? event.code.slice(KEY_PREFIX.length).toLowerCase() : "";

// Some terminals copy Russian text as separate Latin-1 signs; put the letters together again.
const signCodes = (text) => Array.from(text, (sign) => sign.charCodeAt(FIRST_SIGN));
const hasMark = (code) => code === BYTE_MARK_FIRST || code === BYTE_MARK_SECOND;
const isLatin1 = (code) => code <= LAST_LATIN1;

const repaired = (text) => {
  const codes = signCodes(text);
  if (!codes.some(hasMark) || !codes.every(isLatin1)) return text;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(codes));
  } catch {
    return text;
  }
};

const ignore = () => {};

const paste = (raw) => {
  const text = repaired(raw);
  clearTimeout(state.pasteTimer);
  state.pasteTimer = 0;
  if (!UI.rfb || !text) return;
  UI.rfb.clipboardPasteFrom(text);
  setTimeout(() => press(PASTE), SYNC_MS);
};

const armPaste = () => {
  // The browser gives the text in its paste event; if it does not, ask for the clipboard.
  const read = () => navigator.clipboard.readText().then(paste, ignore);
  state.pasteTimer = setTimeout(read, SYNC_MS);
};

const isCommand = (event) =>
  event.metaKey || event.code === "MetaLeft" || event.code === "MetaRight";

const handleShortcut = (event, letter) => {
  if (!letter) return;
  if (letter === PASTE) {
    armPaste();
    return;
  }
  if (!SHORTCUTS.includes(letter)) return;
  event.preventDefault();
  press(letter);
};

const onKey = (event) => {
  if (inPanel(event) || !UI.rfb || !isCommand(event)) return;
  event.stopImmediatePropagation();
  if (event.type !== "keydown") return;
  handleShortcut(event, letterOf(event));
};
addEventListener("keydown", onKey, true);
addEventListener("keyup", onKey, true);

// The noVNC clipboard panel keeps its own text field; keep it in step with the pasted text.
const fillClipboardField = (text) => {
  const field = document.getElementById(CLIPBOARD_FIELD_ID);
  if (!field) return;
  field.value = repaired(text);
  UI.rfb?.clipboardPasteFrom(field.value);
};

const onPaste = (event) => {
  const text = event.clipboardData.getData("text/plain");
  if (event.target.id === CLIPBOARD_FIELD_ID) {
    event.preventDefault();
    fillClipboardField(text);
    return;
  }
  if (inPanel(event)) return;
  event.preventDefault();
  paste(text);
};
addEventListener("paste", onPaste, true);

const watchRfb = (rfb) => {
  if (state.watchedRfb === rfb) return;
  state.watchedRfb = rfb;
  rfb.addEventListener("clipboard", (event) =>
    navigator.clipboard.writeText(event.detail.text).catch(ignore),
  );
};

// A new connection makes a new client; watch UI.rfb and follow the change.
setInterval(() => {
  if (UI.rfb) watchRfb(UI.rfb);
}, COPY_CHECK_MS);
