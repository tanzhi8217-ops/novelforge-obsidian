const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
class TFile {
  constructor(p, text) {
    this.path = p; this.text = text; this.basename = path.basename(p, '.md');
    this.extension = path.extname(p).slice(1);
  }
}
class Vault {
  files = new Map();
  queue = Promise.resolve();
  getAbstractFileByPath(p) { return this.files.get(p); }
  async createFolder(p) { this.files.set(p, {path:p}); }
  async create(p, text) {
    if (this.files.has(p)) throw Error('already exists');
    const file = new TFile(p, text); this.files.set(p, file); return file;
  }
  process(file, change) {
    const op = this.queue.then(() => { file.text = change(file.text); return file.text; });
    this.queue = op.catch(() => {}); return op;
  }
  async modify(file, text) { file.text = text; }
  async read(file) { return file.text; }
  getMarkdownFiles() { return [...this.files.values()].filter(f => f.extension === 'md'); }
}
const pluginApi = {TFile, Plugin:class {}, MarkdownView:class {}, ItemView:class {}, Notice:class {}};
const source = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
const scope = {module:{}, require: name => {assert.equal(name, 'obsidian'); return pluginApi}};
vm.runInNewContext(source + '\nthis.helpers = {runQualityCheck, buildCleanDraft, parseLedgerSnapshots, PATHS};', scope);
const {runQualityCheck, buildCleanDraft, PATHS} = scope.helpers;
const plugin = () => {const instance = new scope.module.exports(); instance.app = {vault:new Vault()}; return instance;};
const data = n => ({背包:{银两:n}});
for (const [name, raw, rules, count] of [
  ['含中文标点及扩展汉字', '第1章 阴雨\n𠮷说：「好。」', {}, 7],
  ['关闭标点', '甲「乙」！', {includePunctuation:false}, 2],
  ['空 YAML 和 Windows 换行', '---\r\n---\r\n第010章 海\r\n甲乙。', {}, 3],
  ['带 BOM 的 YAML', '\uFEFF---\nx: 2\n---\n# 标题\n甲乙。', {}, 3],
  ['无标题保留首段', '门开了。\n她在。', {}, 7],
  ['保留编辑器定位偏移', '第1章 门\n𠮷走了。',{},4],
]) test(name, () => {
  const q = runQualityCheck(raw, rules, ['走了']);
  assert.equal(q.wordCount, count);
  if (q.blacklistHits.length) { const hit=q.blacklistHits[0].matches[0]; assert.equal(raw.slice(hit.start,hit.end),'走了'); }
});
test('净稿剥离元数据并保留指定章名', () => {
  assert.equal(buildCleanDraft('---\r\n---\r\n第九章 城\r\n**开门。**', {}, {keepTitle:true}), '第九章 城\n\n开门。');
});
test('稀有字不误触长段落预警', () => {
  assert.equal(runQualityCheck('𠮷'.repeat(120), {}, []).longParagraphs.length,0);
});
test('初始化可重复运行，手写创作铁律保留', async () => {
  const p=plugin(); await p.initNovelVault();
  const file=p.app.vault.getAbstractFileByPath(PATHS.RULES_DOC); file.text='自己的铁律';
  const count=p.app.vault.files.size; await p.initNovelVault();
  assert.equal(file.text,'自己的铁律'); assert.equal(p.app.vault.files.size,count);
});
test('并发保存不同章节，均可读回', async () => {
  const p=plugin(); await p.initNovelVault();
  await Promise.all([p.saveChapterSnapshot(2,data('7')),p.saveChapterSnapshot(1,data('5'))]);
  const map=await p.loadLedgerSnapshots();
  assert.equal(map.get(1).背包.银两,'5'); assert.equal(map.get(2).背包.银两,'7');
});
test('损坏的 JSON、缺失 JSON 或重复章节都阻止覆写', async () => {
  for (const block of ['## 第003章 末状态\n```json\n{坏了}\n```','## 第003章 末状态\n手写备注','## 第000章 末状态\n```json\n{}\n```']) {
    const p=plugin(); await p.initNovelVault();
    const file=p.app.vault.getAbstractFileByPath(PATHS.LEDGER_SNAPSHOTS);
    file.text+='\n'+block; const saved=file.text;
    await assert.rejects(p.saveChapterSnapshot(4,data('3')), /快照/); assert.equal(file.text,saved);
  }
});
test('保留手写备注、跨行围栏、数字零、下一章差值', async () => {
  const p=plugin(); await p.initNovelVault();
  await p.saveChapterSnapshot(3,data('9'));
  const f=p.app.vault.getAbstractFileByPath(PATHS.LEDGER_SNAPSHOTS);
  f.text=(f.text+'\n手写备注').replace(/\n/g,'\r\n');
  await p.saveChapterSnapshot(1,data(0)); await p.saveChapterSnapshot(2,data('3'));
  assert.ok(f.text.includes('手写备注')); assert.ok(f.text.includes('`3` -> `9`')); assert.ok(f.text.includes('`0` -> `3`'));
  assert.ok(!/(?<!\r)\n/.test(f.text));
  const before=f.text; await p.saveChapterSnapshot(2,data('3')); assert.equal(f.text,before);
});
test('交接包包含上章快照摘要、当前及下章细纲', async () => {
  const p=plugin(); await p.initNovelVault(); await p.saveChapterSummary(1,'主角下山。'); await p.saveChapterSnapshot(1,data(0));
  p.app.vault.getAbstractFileByPath(PATHS.OUTLINE_VOL1).text='## 第2章 灯\n找人\n## 第3章 山\n渡河\n\n等风\n排除这行';
  const result=await p.assembleContext({chapterNum:2,summaryCount:2,checks:{ledger:true,summaries:true,outline:true,rules:true}});
  for (const word of ['主角下山。','银两：0','找人','渡河']) assert.ok(result.text.includes(word),word);
  assert.ok(!result.text.includes('排除这行'));
});
