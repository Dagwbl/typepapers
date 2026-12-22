// Backup files for Type Papers local data.
// TypeWords offers JSON export and import of its local data; Type Papers keeps
// data in Zotero preferences and per-library journal files, so a backup holds both.
const BACKUP_FORMAT = 1;
// Used by bootstrap.js: loadSubScript shares only var and function declarations.
var PREF_ROOT = "extensions.zotero.typepapers.";
const JOURNAL_GROUPS = ["entries", "history", "goals", "sessions", "drafts"];
const MAX_BACKUP_BYTES = 64 * 1024 * 1024;

function emptyJournal() {
  return {version: 1, entries: {}, history: {}, goals: {minutes: 15, cards: 10, imitation: 1}, sessions: {}, drafts: {}};
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validJournal(data) {
  return isPlainObject(data) && data.version === 1 && JOURNAL_GROUPS.every(g => g === "goals" ? data[g] == null || isPlainObject(data[g]) : isPlainObject(data[g]));
}

// prefs: {fullPrefName: string|number|boolean}; journals: {libraryID: journal data}
function buildBackup({prefs, journals, pluginVersion, created = new Date().toISOString()}) {
  const out = {app: "Type Papers", format: BACKUP_FORMAT, pluginVersion, created, prefs: {}, journals: {}};
  for (const [name, value] of Object.entries(prefs)) {
    if (name.startsWith(PREF_ROOT) && ["string", "number", "boolean"].includes(typeof value)) out.prefs[name] = value;
  }
  for (const [id, data] of Object.entries(journals)) {
    if (/^\d+$/.test(id) && validJournal(data)) out.journals[id] = data;
  }
  return out;
}

function summarize(backup) {
  const prefs = Object.keys(backup.prefs);
  const papers = new Set();
  for (const name of prefs) {
    const m = name.slice(PREF_ROOT.length).match(/^(?:practice|position)\.\d+\.([A-Z0-9]{8})/);
    if (m) papers.add(m[1]);
  }
  for (const data of Object.values(backup.journals)) for (const key of Object.keys(data.history)) papers.add(key);
  return {settings: prefs.length, libraries: Object.keys(backup.journals).length, papers: papers.size};
}

// Returns {prefs, journals, created} or throws an Error with a message for the user.
function parseBackup(text) {
  if (typeof text !== "string" || !text.trim()) throw new Error("The file is empty.");
  if (text.length > MAX_BACKUP_BYTES) throw new Error("The file is too large to be a Type Papers backup.");
  let data;
  try { data = JSON.parse(text); } catch { throw new Error("The file is not valid JSON."); }
  if (!isPlainObject(data) || data.app !== "Type Papers") throw new Error("This is not a Type Papers backup.");
  if (data.format !== BACKUP_FORMAT) throw new Error("This backup was made by a newer version of Type Papers. Update the plugin first.");
  if (!isPlainObject(data.prefs) || !isPlainObject(data.journals)) throw new Error("The backup is incomplete.");
  const prefs = {}, journals = {};
  for (const [name, value] of Object.entries(data.prefs)) {
    if (!name.startsWith(PREF_ROOT) || /\.(__proto__|constructor|prototype)(\.|$)/.test(name)) throw new Error("The backup contains an unexpected setting: " + name);
    if (!["string", "number", "boolean"].includes(typeof value)) throw new Error("The backup contains an invalid value for " + name);
    prefs[name] = value;
  }
  for (const [id, journal] of Object.entries(data.journals)) {
    if (!/^\d+$/.test(id)) throw new Error("The backup contains an invalid library ID.");
    if (!validJournal(journal)) throw new Error("The learning data for library " + id + " is damaged.");
    journals[id] = {...emptyJournal(), ...journal};
  }
  return {prefs, journals, created: typeof data.created === "string" ? data.created : ""};
}

function backupFileName(date = new Date()) {
  const pad = n => String(n).padStart(2, "0");
  return "type-papers-backup-" + date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + ".json";
}

if (typeof module !== "undefined") module.exports = {BACKUP_FORMAT, PREF_ROOT, emptyJournal, buildBackup, parseBackup, summarize, backupFileName};
