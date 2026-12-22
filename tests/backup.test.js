const test = require("node:test");
const assert = require("node:assert/strict");
const {buildBackup, parseBackup, summarize, emptyJournal, backupFileName, PREF_ROOT} = require("../addon/content/backup.js");

const journal = {...emptyJournal(), history: {ABCD1234: [{id: 1, speed: 30}]}, drafts: {x: {text: "We show"}}};

test("round-trips preferences and journals", () => {
  const backup = buildBackup({
    prefs: {[PREF_ROOT + "settings"]: "{\"size\":24}", [PREF_ROOT + "position.1.ABCD1234"]: 12, [PREF_ROOT + "flag"]: true},
    journals: {1: journal}, pluginVersion: "0.9.0", created: "2026-12-21T00:00:00.000Z"
  });
  const restored = parseBackup(JSON.stringify(backup));
  assert.deepEqual(restored.prefs, backup.prefs);
  assert.deepEqual(restored.journals["1"], journal);
  assert.equal(restored.created, "2026-12-21T00:00:00.000Z");
});

test("drops foreign preferences and damaged journals when building", () => {
  const backup = buildBackup({prefs: {"extensions.zotero.other": "x", [PREF_ROOT + "obj"]: {}}, journals: {1: {version: 2}, abc: journal}});
  assert.deepEqual(backup.prefs, {});
  assert.deepEqual(backup.journals, {});
});

test("rejects files that are not Type Papers backups", () => {
  assert.throws(() => parseBackup(""), /empty/);
  assert.throws(() => parseBackup("{"), /not valid JSON/);
  assert.throws(() => parseBackup("{\"app\":\"TypeWords\"}"), /not a Type Papers backup/);
  assert.throws(() => parseBackup(JSON.stringify({app: "Type Papers", format: 2, prefs: {}, journals: {}})), /newer version/);
});

test("rejects unexpected preference names and values", () => {
  const wrap = (prefs, journals = {}) => JSON.stringify({app: "Type Papers", format: 1, prefs, journals});
  assert.throws(() => parseBackup(wrap({"extensions.zotero.sync.server": "x"})), /unexpected setting/);
  assert.throws(() => parseBackup(wrap({[PREF_ROOT + "a"]: [1]})), /invalid value/);
  assert.throws(() => parseBackup(wrap({}, {1: {version: 1}})), /damaged/);
  assert.throws(() => parseBackup(wrap({}, {"../x": journal})), /library ID/);
});

test("fills missing goals and summarizes papers", () => {
  const {goals, ...rest} = journal;
  const parsed = parseBackup(JSON.stringify({app: "Type Papers", format: 1,
    prefs: {[PREF_ROOT + "practice.1.ZZZZ9999.latest"]: "\"paper\""}, journals: {1: rest}}));
  assert.deepEqual(parsed.journals["1"].goals, emptyJournal().goals);
  assert.deepEqual(summarize(parsed), {settings: 1, libraries: 1, papers: 2});
});

test("names backups by local date", () => {
  assert.equal(backupFileName(new Date(2026, 0, 5)), "type-papers-backup-2026-01-05.json");
});

test("bootstrap.js can reach what it uses after loadSubScript", () => {
  // loadSubScript puts var and function declarations on its target, like a vm context, but not const or let.
  const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
  const read = name => fs.readFileSync(path.join(__dirname, "../addon", name), "utf8");
  const target = vm.createContext({});
  vm.runInContext(read("content/backup.js"), target);
  const used = new Set([...read("bootstrap.js").matchAll(/\bbackup\.(\w+)/g)].map(m => m[1]).filter(name => name !== "js"));
  assert.ok(used.has("PREF_ROOT"));
  for (const name of used) assert.notEqual(target[name], undefined, name);
});
