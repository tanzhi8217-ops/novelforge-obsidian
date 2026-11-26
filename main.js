'use strict';

const { Plugin, ItemView, Notice, TFile, MarkdownView } = require('obsidian');

const VIEW_TYPE_NOVELFORGE = 'novelforge-sidebar-view';

const PATHS = {
  RULES_DOC: '00_创作铁律.md',
  PREP_DIR: '01_开书筹备',
  PREP_INDEX: '01_开书筹备/00_筹备索引.md',
  OUTLINE_DIR: '02_分卷细纲',
  OUTLINE_VOL1: '02_分卷细纲/第01卷_细纲.md',
  LEDGER_DIR: '03_状态账本',
  LEDGER_TEMPLATE: '03_状态账本/账本字段模板.json',
  LEDGER_SNAPSHOTS: '03_状态账本/账本快照_按章.md',
  DRAFT_DIR: '04_正文草稿',
  DRAFT_CH1: '04_正文草稿/第001章.md',
  SUMMARY_DIR: '05_章节摘要',
  CONFIG_DIR: '99_插件配置',
  QUALITY_RULES: '99_插件配置/quality_rules.json',
  AI_BLACKLIST: '99_插件配置/ai_blacklist.txt',
};

const DEFAULT_QUALITY_RULES = {
  minWords: 1950,
  maxWords: 2050,
  includePunctuation: true,
  excludeFirstTitleLine: true,
  maxParagraphLength: 120,
  blockMarkdownBold: true,
  blockInternalTags: true,
};

const DEFAULT_BLACKLIST_TEXT = [
  '# 网文去 AI 味黑名单（一行一词，以 # 开头为注释）',
  '# 可根据本书文风随时增删',
  '不由得',
  '瞳孔骤缩',
  '目光如炬',
  '冷笑一声',
  '死一般寂静',
  '空气仿佛凝固',
  '嘴角勾起一抹',
  '深吸一口气',
  '一股莫名的',
  '宛如',
  '仿佛',
  '心中暗道',
  '沉声道',
  '微微颔首',
  '神色复杂',
  '令人窒息',
  '不可置信',
  '话音未落',
  '刹那间',
  '电光火石',
  '倒吸一口凉气',
  '眼中闪过一丝',
  '浑身一震',
  '如遭雷击',
  '缓缓开口',
  '淡淡说道',
  '不置可否',
  '意味深长',
  '隐隐约约',
  '莫名的悸动',
  '泛起一丝涟漪',
  '一时间',
  '顿了顿',
  '眉梢微挑',
  '嘴角抽搐',
  '心头一凛',
  '暗自思忖',
  '不禁',
  '似乎',
  '竟然',
].join('\n');

const LEDGER_PRESETS = {
  general: {
    presetName: '通用长篇网文模板',
    groups: [
      {
        name: '主角基础',
        fields: [
          { key: '当前境界或阶段', placeholder: '例如：一阶初期' },
          { key: '当前位置', placeholder: '例如：城西老街' },
          { key: '核心能力与技能', placeholder: '例如：基础体术、探查' },
        ],
      },
      {
        name: '资源与空间',
        fields: [
          { key: '货币与物资', placeholder: '例如：碎银十二两、干粮五斤' },
          { key: '储物空间容量', placeholder: '例如：无 / 2立方米' },
          { key: '关键道具与装备', placeholder: '例如：旧柴刀、半张地图' },
        ],
      },
      {
        name: '时间与风险',
        fields: [
          { key: '时间节点或倒计时', placeholder: '例如：第3天夜 / 剩余48小时' },
          { key: '伤势与负面状态', placeholder: '例如：左臂擦伤、体力偏低' },
          { key: '未回收伏笔', placeholder: '例如：城门守卫的异常反应' },
        ],
      },
    ],
  },
  artifact: {
    presetName: '器物 / 玄幻升级流模板',
    groups: [
      {
        name: '本体与境界',
        fields: [
          { key: '当前品阶与形态', placeholder: '例如：一阶残刃' },
          { key: '尺寸与外观变化', placeholder: '例如：长35厘米、锈迹褪去三成' },
          { key: '已解锁技能或纹路', placeholder: '例如：基础吞噬、隐锋' },
          { key: '当前所在地点', placeholder: '例如：荒废矿坑外围' },
        ],
      },
      {
        name: '资源与吞噬进度',
        fields: [
          { key: '核心材料与精金', placeholder: '例如：废铁若干、低阶矿核x2' },
          { key: '距离下阶突破进度', placeholder: '例如：65%（主动压境中）' },
          { key: '关键战利品', placeholder: '例如：残缺阵盘、地图碎片' },
        ],
      },
      {
        name: '关系与局势',
        fields: [
          { key: '同行伙伴状态', placeholder: '例如：同行盾牌灵智初开，轻损' },
          { key: '当前敌对或合作方', placeholder: '例如：外围巡逻傀儡' },
          { key: '未回收伏笔', placeholder: '例如：深处古阵异动' },
        ],
      },
    ],
  },
  modern_system: {
    presetName: '现代系统 / 生存流模板',
    groups: [
      {
        name: '任务与倒计时',
        fields: [
          { key: '主线倒计时', placeholder: '例如：剩余 58 小时 20 分' },
          { key: '当前任务与惩戒', placeholder: '例如：清理裂隙目标，超时抹杀' },
          { key: '当前坐标', placeholder: '例如：城郊汽修厂' },
        ],
      },
      {
        name: '空间与装备弹药',
        fields: [
          { key: '储物空间容量', placeholder: '例如：2m³（待扩容）' },
          { key: '弹药与武器余量', placeholder: '例如：手枪弹14发、冷兵器2件' },
          { key: '异界物资与战利品', placeholder: '例如：盐晶甲片x3、能源核x1' },
        ],
      },
      {
        name: '人员与伤势',
        fields: [
          { key: '主角伤势与体力', placeholder: '例如：耳膜次声波震伤，体力60%' },
          { key: '核心人物状态', placeholder: '例如：队友A警戒中，对接人待联系' },
          { key: '合作与信任进度', placeholder: '例如：初步提交实物证物' },
        ],
      },
    ],
  },
};

const DEFAULT_RULES_MD = `# 本书创作铁律（每次开新窗口必读）

## 1. 叙事与视角
- 采用贴近主角的第三人称白话叙事，视角克制，不随意切上帝视角剧透。
- 以具体动作、感官与细节推进剧情，少用抽象情绪总结。

## 2. 感情线与人物边界
- 【请按本书锁定】：例如「全书锁死无女主、无感情线」或「多女主，重并肩行动与利益互信，拒绝强行发糖与降智倒贴」。
- 配角具备独立动机与逻辑，不工具人化。

## 3. 正文格式与字数红线
- 单章正文严格控制在 **1950–2050 字**（含标点，剔除标题、空格与空行）。
- 正文为纯白话文本：**严禁出现 Markdown 粗体/斜体、标题井号、后台备注、大纲文件名残留**。
- 多用短段落，方便手机端阅读，避免大段文字墙。

## 4. 节奏与去 AI 味红线
- 严禁“每天打卡式”机械重复开局（如每章固定走一遍相同流程），非核心日常用一笔动作带过或顺延处理。
- 严禁强行硬卡点、尬升华、结尾强行总结感悟；章尾自然承接下一章动作或对话。
- 避开高频 AI 套话（具体词表见 \`99_插件配置/ai_blacklist.txt\`）。
`;

const DEFAULT_PREP_INDEX_MD = `# 开书筹备索引（长篇 14 项档案清单）

本目录为“冷档案区”，日常写正文时不会全部塞进上下文；需要查阅某项设定时，可在右侧「上下文装配器」中临时勾选。

- [ ] 01_项目定位与核心卖点
- [ ] 02_参考拆解与差异化规避
- [ ] 03_世界观与底层规则
- [ ] 04_金手指与成长限制
- [ ] 05_战力或数值换算体系
- [ ] 06_主角小传与性格底色
- [ ] 07_核心配角与阵营关系
- [ ] 08_地图与势力分布
- [ ] 09_全书主线与结局构想
- [ ] 10_分卷结构规划
- [ ] 11_开篇三章黄金节奏
- [ ] 12_文风校准样章
- [ ] 13_长线伏笔总表
- [ ] 14_连载与完本验收清单
`;

const DEFAULT_OUTLINE_VOL1_MD = `# 第01卷 分卷细纲

> 插件按二级标题 \`## 第XXX章\` 自动切片，请保持每章标题格式统一。

## 第001章 示例开篇
- 场景：开篇直接切入核心危机，不铺冗长背景说明。
- 核心事件：主角在险境中首次触发能力或发现关键线索。
- 数值变动：记录初始物资/体力消耗，为下章留出具体约束。
- 结尾衔接：刚脱险又听到新的动静，动作自然过渡到第 2 章。

## 第002章 示例承接
- 场景：紧接第 1 章结尾的动静展开排查。
- 核心事件：验证规则边界，拿到第一份实际收益。
- 结尾衔接：确认下一步目标位置。
`;

const DEFAULT_DRAFT_CH1_MD = `第001章 示例开篇

在这里开始写你的第一章正文。

点击右侧「网文工坊」面板：
1. 「装配」页签可一键复制第 1 章所需的创作铁律、上章账本与本章细纲；
2. 「账本」页签可在完稿后更新本章数值快照与事实摘要；
3. 「质检」页签会实时核对精准网文字数、AI 套话黑名单、脏格式与长段落。
`;

// ==========================
// 工具函数：章号解析与格式化
// ==========================

function chineseToNumber(cnStr) {
  const digitMap = {
    零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4,
    五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
  };
  const unitMap = { 十: 10, 百: 100, 千: 1000, 万: 10000 };
  let total = 0;
  let section = 0;
  let number = 0;

  for (let i = 0; i < cnStr.length; i++) {
    const ch = cnStr[i];
    if (Object.prototype.hasOwnProperty.call(digitMap, ch)) {
      number = digitMap[ch];
    } else if (Object.prototype.hasOwnProperty.call(unitMap, ch)) {
      const unit = unitMap[ch];
      if (unit === 10000) {
        section = (section + number) * unit;
        total += section;
        section = 0;
      } else {
        if (number === 0 && unit === 10 && section === 0) {
          number = 1;
        }
        section += number * unit;
      }
      number = 0;
    } else {
      return null;
    }
  }
  const result = total + section + number;
  return result > 0 ? result : null;
}

function parseChapterNumber(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/\.md$/i, '').trim();

  const arabicMatch = cleaned.match(/第\s*0*(\d+)\s*章/);
  if (arabicMatch) {
    return parseInt(arabicMatch[1], 10);
  }

  const cnMatch = cleaned.match(/第\s*([零一二三四五六七八九十百千万两]+)\s*章/);
  if (cnMatch) {
    return chineseToNumber(cnMatch[1]);
  }

  const leadingNum = cleaned.match(/^0*(\d+)(?:[_\-\s]|$)/);
  if (leadingNum) {
    return parseInt(leadingNum[1], 10);
  }

  return null;
}

function padChapter(num) {
  const n = Math.max(0, parseInt(num, 10) || 0);
  return String(n).padStart(3, '0');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ==========================
// 核心模块 1：细纲切片器
// ==========================

function sliceOutlineSections(content) {
  const sections = new Map();
  const lines = content.split(/\r?\n/);
  let currentChapter = null;
  let currentLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      if (currentChapter !== null) {
        sections.set(currentChapter, currentLines.join('\n').trim());
      }
      const chNum = parseChapterNumber(h2[1]);
      if (chNum !== null) {
        currentChapter = chNum;
        currentLines = [line];
      } else {
        currentChapter = null;
        currentLines = [];
      }
      continue;
    }
    if (/^#\s+/.test(line) && currentChapter !== null) {
      sections.set(currentChapter, currentLines.join('\n').trim());
      currentChapter = null;
      currentLines = [];
      continue;
    }
    if (currentChapter !== null) {
      currentLines.push(line);
    }
  }

  if (currentChapter !== null) {
    sections.set(currentChapter, currentLines.join('\n').trim());
  }
  return sections;
}

function getPreviewLines(sectionText, maxContentLines) {
  if (!sectionText) return '';
  const lines = sectionText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return lines.slice(0, 1 + maxContentLines).join('\n');
}

// ==========================
// 核心模块 2：状态账本解析与序列化
// ==========================

const SNAPSHOT_JSON = /^```json[^\S\r\n]*\r?\n([\s\S]*?)^```[^\S\r\n]*(?=\r?$)/im;

function parseLedgerSnapshots(content, strict = false) {
  const map = new Map();
  if (!content) return map;

  const lines = content.split(/\r?\n/);
  let currentCh = null;
  let buffer = [];

  const flush = () => {
    if (currentCh === null) return;
    const blockText = buffer.join('\n');
    try {
      const match = blockText.match(SNAPSHOT_JSON);
      const parsed = JSON.parse(match[1]);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || map.has(currentCh)) throw Error();
      map.set(currentCh, parsed);
    } catch {
      if (strict) throw new Error(`第 ${currentCh} 章快照缺失、重复或 JSON 无效，请先检查账本。`);
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(/^##\s+第\s*0*(\d+)\s*章/);
    if (m) {
      flush();
      currentCh = parseInt(m[1], 10);
      buffer = [];
    } else if (currentCh !== null) {
      buffer.push(line);
    }
  }
  flush();
  return map;
}

function computeDeltas(prevData, currData) {
  const deltas = [];
  const prev = prevData || {};
  const curr = currData || {};

  const allGroups = new Set([...Object.keys(prev), ...Object.keys(curr)]);
  for (const group of allGroups) {
    const pg = prev[group] || {};
    const cg = curr[group] || {};
    const allKeys = new Set([...Object.keys(pg), ...Object.keys(cg)]);
    for (const key of allKeys) {
      const oldVal = String(pg[key] ?? '').trim();
      const newVal = String(cg[key] ?? '').trim();
      if (oldVal !== newVal) {
        deltas.push({
          group,
          key,
          oldVal: oldVal || '（空）',
          newVal: newVal || '（空）',
        });
      }
    }
  }
  return deltas;
}

function serializeLedgerSnapshots(snapshotMap) {
  const chapters = Array.from(snapshotMap.keys()).sort((a, b) => a - b);
  const parts = [
    '# 按章状态账本快照',
    '',
    '> 由 NovelForge 自动维护，请保留每章内的 `json` 代码块结构以便精确读取与比对。',
    '',
  ];

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const data = snapshotMap.get(ch);
    const prevCh = i > 0 ? chapters[i - 1] : null;
    const prevData = prevCh !== null ? snapshotMap.get(prevCh) : null;

    parts.push(`## 第${padChapter(ch)}章 末状态`);
    if (prevData) {
      const deltas = computeDeltas(prevData, data);
      if (deltas.length > 0) {
        parts.push('**本章变动（对比前序快照）：**');
        for (const d of deltas) {
          parts.push(`- ${d.group} · ${d.key}：\`${d.oldVal}\` -> \`${d.newVal}\``);
        }
        parts.push('');
      }
    }
    parts.push('```json');
    parts.push(JSON.stringify(data, null, 2));
    parts.push('```');
    parts.push('');
  }

  return parts.join('\n');
}

function updateLedgerChapter(text, chapter, data) {
  const snapshots = parseLedgerSnapshots(text, true);
  const exists = snapshots.has(chapter);
  snapshots.set(chapter, data);
  if (!text.trim()) return serializeLedgerSnapshots(snapshots);

  const chapters = [...snapshots.keys()].sort((a, b) => a - b);
  const index = chapters.indexOf(chapter);
  const following = chapters[index + 1];
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const sections = text.split(/(?=^##\s+第\s*\d+\s*章)/m);
  function deltaText(previous, current) {
    if (previous === undefined) return '';
    const deltas = computeDeltas(snapshots.get(previous), snapshots.get(current));
    if (!deltas.length) return '';
    return ['**本章变动（对比前序快照）：**',
      ...deltas.map(d => `- ${d.group} · ${d.key}：\`${d.oldVal}\` -> \`${d.newVal}\``),
      '', ''].join(eol);
  }
  const fence = ['```json', JSON.stringify(data, null, 2).replace(/\n/g, eol), '```'].join(eol);
  const insert = [`## 第${padChapter(chapter)}章 末状态`, deltaText(chapters[index - 1], chapter) + fence, '', ''].join(eol);
  const updated = sections.map(section => {
    const match = section.match(/^##\s+第\s*(\d+)\s*章/);
    if (!match) return section;
    const n = Number(match[1]);
    if (n !== chapter && n !== following) return section;
    const previous = n === chapter ? chapters[index - 1] : chapter;
    const cleaned = section.replace(/^\*\*本章变动（对比前序快照）：\*\*\r?\n(?:- [^\r\n]*\r?\n)*\r?\n?/m, '');
    const block = cleaned.replace(SNAPSHOT_JSON, original =>
      deltaText(previous, n) + (n === chapter ? fence : original));
    return n === following && !exists ? insert + block : block;
  }).join('');
  return !exists && following === undefined ? updated + eol + eol + insert : updated;
}

function formatSnapshotForPrompt(chNum, data) {
  if (!data) return '';
  const lines = [`### 第${padChapter(chNum)}章 末状态快照`];
  for (const group of Object.keys(data)) {
    lines.push(`**${group}**`);
    const fields = data[group] || {};
    for (const key of Object.keys(fields)) {
      const val = String(fields[key] ?? '').trim();
      if (val) {
        lines.push(`- ${key}：${val}`);
      }
    }
  }
  return lines.join('\n');
}

// ==========================
// 核心模块 3：成稿质检与净稿引擎
// ==========================

const FRONT_MATTER = /^\uFEFF?---[ \t]*\r?\n(?:[^\n]*\n)*?---[ \t]*(?:\r?\n|$)/;

function locateBodyStart(rawText, excludeFirstTitleLine) {
  let offset = rawText.startsWith('\uFEFF') ? 1 : 0;

  // 1. 剥离 YAML Frontmatter
  const fmMatch = rawText.match(FRONT_MATTER);
  if (fmMatch) {
    offset = fmMatch[0].length;
  }

  // 2. 剥离首行标题（若开启）
  if (excludeFirstTitleLine) {
    const rest = rawText.slice(offset);
    const leadingWs = rest.match(/^(?:[ \t]*\r?\n)*/);
    const wsLen = leadingWs ? leadingWs[0].length : 0;
    const afterWs = rest.slice(wsLen);
    const firstLineMatch = afterWs.match(/^([^\r\n]+)(\r?\n|$)/);
    if (firstLineMatch) {
      const firstLine = firstLineMatch[1].trim();
      if (/^(#{1,6}\s+|第\s*[0-9零一二三四五六七八九十百千万两]+\s*章)/.test(firstLine)) {
        offset += wsLen + firstLineMatch[0].length;
      }
    }
  }

  return offset;
}

function runQualityCheck(rawText, rules, blacklist) {
  const cfg = Object.assign({}, DEFAULT_QUALITY_RULES, rules || {});
  const bodyStartOffset = locateBodyStart(rawText, cfg.excludeFirstTitleLine);
  const bodyText = rawText.slice(bodyStartOffset);

  // 1. 精准网文字数统计（默认含中文标点，严格剔除标题、空格、空行）
  let wordSource = bodyText.replace(/\s+/g, '');
  if (!cfg.includePunctuation) {
    wordSource = wordSource.replace(
      /[\p{P}~`$^+=|<>]/gu,
      ''
    );
  }
  const wordCount = Array.from(wordSource).length;

  // 2. 脏格式与泄密拦截
  const dirtyHits = [];

  if (cfg.blockMarkdownBold) {
    const boldRe = /(\*\*[^*\r\n]+?\*\*|__[^_\r\n]+?__)/g;
    let m;
    while ((m = boldRe.exec(bodyText)) !== null) {
      dirtyHits.push({
        type: 'bold',
        label: 'Markdown 粗体',
        text: m[1],
        start: bodyStartOffset + m.index,
        end: bodyStartOffset + m.index + m[1].length,
      });
    }

    const italicRe = /(^|[^*])(\*[^*\s\r\n][^*\r\n]*?\*)(?!\*)/g;
    while ((m = italicRe.exec(bodyText)) !== null) {
      const startInBody = m.index + m[1].length;
      dirtyHits.push({
        type: 'italic',
        label: 'Markdown 斜体',
        text: m[2],
        start: bodyStartOffset + startInBody,
        end: bodyStartOffset + startInBody + m[2].length,
      });
    }

    const headingRe = /^#{1,6}\s+.+$/gm;
    while ((m = headingRe.exec(bodyText)) !== null) {
      dirtyHits.push({
        type: 'heading',
        label: '正文标题符 #',
        text: m[0].trim(),
        start: bodyStartOffset + m.index,
        end: bodyStartOffset + m.index + m[0].length,
      });
    }
  }

  if (cfg.blockInternalTags) {
    const mdFileRe = /[A-Za-z0-9_\-\u4e00-\u9fa5]+\.md\b/g;
    let m;
    while ((m = mdFileRe.exec(bodyText)) !== null) {
      dirtyHits.push({
        type: 'filename',
        label: '.md 文件名残留',
        text: m[0],
        start: bodyStartOffset + m.index,
        end: bodyStartOffset + m.index + m[0].length,
      });
    }

    const tagRe = /(\[(?:注|备注|大纲|设定|AI|提示|待补|字数|后台)[^\]]*\]|【(?:注|备注|大纲|设定|AI|提示|待补|字数|后台)[^】]*】)/g;
    while ((m = tagRe.exec(bodyText)) !== null) {
      dirtyHits.push({
        type: 'tag',
        label: '后台标注残留',
        text: m[1],
        start: bodyStartOffset + m.index,
        end: bodyStartOffset + m.index + m[1].length,
      });
    }
  }

  // 3. 去 AI 味黑名单扫描
  const blacklistHits = [];
  const seenWords = new Set();
  for (const rawWord of blacklist || []) {
    const word = rawWord.trim();
    if (!word || word.startsWith('#') || seenWords.has(word)) continue;
    seenWords.add(word);

    const matches = [];
    let searchFrom = 0;
    while (true) {
      const idx = bodyText.indexOf(word, searchFrom);
      if (idx === -1) break;
      matches.push({
        start: bodyStartOffset + idx,
        end: bodyStartOffset + idx + word.length,
      });
      searchFrom = idx + word.length;
    }
    if (matches.length > 0) {
      blacklistHits.push({
        word,
        count: matches.length,
        matches,
      });
    }
  }
  blacklistHits.sort((a, b) => b.count - a.count);

  // 4. 长段落预警
  const longParagraphs = [];
  const lineRe = /([^\r\n]*)(\r?\n|$)/g;
  let lineMatch;
  let paraIndex = 0;
  while ((lineMatch = lineRe.exec(bodyText)) !== null) {
    if (lineMatch[0].length === 0) break;
    const lineContent = lineMatch[1];
    const trimmed = lineContent.trim();
    if (trimmed.length > 0) {
      paraIndex++;
      const pureLen = Array.from(trimmed.replace(/\s+/g, '')).length;
      if (pureLen > cfg.maxParagraphLength) {
        longParagraphs.push({
          paraIndex,
          length: pureLen,
          preview: trimmed.length > 22 ? trimmed.slice(0, 22) + '…' : trimmed,
          start: bodyStartOffset + lineMatch.index,
          end: bodyStartOffset + lineMatch.index + lineContent.length,
        });
      }
    }
  }

  return {
    rules: cfg,
    bodyStartOffset,
    wordCount,
    dirtyHits,
    blacklistHits,
    longParagraphs,
  };
}

function stripBoldAndItalic(text) {
  let out = text.replace(/\*\*([^*\r\n]+?)\*\*/g, '$1');
  out = out.replace(/__([^_\r\n]+?)__/g, '$1');
  out = out.replace(/(^|[^*])\*([^*\s\r\n][^*\r\n]*?)\*(?!\*)/g, '$1$2');
  return out;
}

function buildCleanDraft(rawText, rules, options) {
  const cfg = Object.assign({}, DEFAULT_QUALITY_RULES, rules || {});
  const opts = Object.assign({ keepTitle: false, blankLineBetweenParagraphs: true }, options || {});

  let text = rawText.replace(FRONT_MATTER, '').replace(/^\uFEFF/, '');
  let titleLine = '';

  if (cfg.excludeFirstTitleLine) {
    const leadingWs = text.match(/^(?:[ \t]*\r?\n)*/);
    const wsLen = leadingWs ? leadingWs[0].length : 0;
    const afterWs = text.slice(wsLen);
    const firstLineMatch = afterWs.match(/^([^\r\n]+)(\r?\n|$)/);
    if (firstLineMatch) {
      const candidate = firstLineMatch[1].trim();
      if (/^(#{1,6}\s+|第\s*[0-9零一二三四五六七八九十百千万两]+\s*章)/.test(candidate)) {
        titleLine = candidate.replace(/^#{1,6}\s+/, '').trim();
        text = afterWs.slice(firstLineMatch[0].length);
      }
    }
  }

  // 清洗 Markdown 粗斜体与行首井号
  text = stripBoldAndItalic(text);
  text = text.replace(/^#{1,6}\s+/gm, '');

  // 若开启后台标注拦截，净稿时同步剔除
  if (cfg.blockInternalTags) {
    text = text.replace(
      /(\[(?:注|备注|大纲|设定|AI|提示|待补|字数|后台)[^\]]*\]|【(?:注|备注|大纲|设定|AI|提示|待补|字数|后台)[^】]*】)/g,
      ''
    );
  }

  const paragraphs = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const sep = opts.blankLineBetweenParagraphs ? '\n\n' : '\n';
  const body = paragraphs.join(sep);

  if (opts.keepTitle && titleLine) {
    return `${titleLine}${sep}${body}`;
  }
  return body;
}

// ==========================
// 核心模块 4：侧边栏视图
// ==========================

class NovelForgeView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.activeTab = 'assemble'; // assemble | ledger | quality
    this.chapterNum = 1;
    this.summaryCount = 3;
    this.extraInstruction = '';
    this.showPreview = false;
    this.keepTitleOnClean = false;
    this.blankLineOnClean = true;

    this.assembleChecks = {
      rules: true,
      ledger: true,
      summaries: true,
      outline: true,
    };
    this.selectedPrepPaths = new Set();

    // 账本表单临时状态
    this.ledgerFormChapter = null;
    this.ledgerFormValues = {};
    this.ledgerSummaryText = '';

    // 黑名单循环定位索引
    this.blacklistCycleIndex = new Map();
    this.refreshTimer = null;
  }

  getViewType() {
    return VIEW_TYPE_NOVELFORGE;
  }

  getDisplayText() {
    return '网文工坊';
  }

  getIcon() {
    return 'book-open';
  }

  async onOpen() {
    this.syncChapterFromActiveFile();
    await this.render();
  }

  async onClose() {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  scheduleQualityRefresh() {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      if (this.activeTab === 'quality') {
        this.render();
      }
    }, 300);
  }

  syncChapterFromActiveFile() {
    const file = this.plugin.getCurrentDraftFile();
    if (file) {
      const parsed = parseChapterNumber(file.basename);
      if (parsed !== null && parsed > 0) {
        this.chapterNum = parsed;
      }
    }
  }

  async render() {
    const root = this.contentEl || this.containerEl.children[1];
    root.empty();
    root.addClass('nf-root');

    // 顶部栏
    const header = root.createDiv({ cls: 'nf-header' });
    header.createEl('h3', { text: 'NovelForge 网文工坊', cls: 'nf-title' });
    const initBtn = header.createEl('button', {
      text: '初始化书库',
      cls: 'nf-btn nf-btn-sm',
      attr: { title: '创建标准网文目录与默认模板（不覆盖已有文件）' },
    });
    initBtn.addEventListener('click', async () => {
      await this.plugin.initNovelVault();
      await this.render();
    });

    // 若尚未初始化，显示一键提示条
    const isInitialized = !!this.app.vault.getAbstractFileByPath(PATHS.RULES_DOC);
    if (!isInitialized) {
      const banner = root.createDiv({ cls: 'nf-init-banner' });
      banner.createEl('div', {
        text: '当前库尚未建立网文标准目录，点击上方「初始化书库」即可一键生成（绝不覆盖已有文件）。',
      });
    }

    // 章号控制条
    const chBar = root.createDiv({ cls: 'nf-chapter-bar' });
    const currentFile = this.plugin.getCurrentDraftFile();
    const fileLabel = chBar.createEl('span', {
      text: currentFile ? `当前：${currentFile.basename}` : '未打开正文',
      cls: 'nf-hit-text',
    });
    fileLabel.title = currentFile ? currentFile.path : '';

    const chCtrl = chBar.createDiv({ cls: 'nf-chapter-controls' });
    const prevBtn = chCtrl.createEl('button', { text: '-', cls: 'nf-btn nf-btn-sm' });
    const chInput = chCtrl.createEl('input', {
      type: 'number',
      cls: 'nf-input nf-chapter-input',
      value: String(this.chapterNum),
      attr: { min: '1' },
    });
    const nextBtn = chCtrl.createEl('button', { text: '+', cls: 'nf-btn nf-btn-sm' });

    const updateChapter = async (val) => {
      const n = Math.max(1, parseInt(val, 10) || 1);
      this.chapterNum = n;
      this.ledgerFormChapter = null;
      await this.render();
    };
    prevBtn.addEventListener('click', () => updateChapter(this.chapterNum - 1));
    nextBtn.addEventListener('click', () => updateChapter(this.chapterNum + 1));
    chInput.addEventListener('change', (e) => updateChapter(e.target.value));

    // 三合一 Tab 切换
    const tabs = root.createDiv({ cls: 'nf-tabs' });
    const tabDefs = [
      { id: 'assemble', label: '上下文装配' },
      { id: 'ledger', label: '状态账本' },
      { id: 'quality', label: '成稿质检' },
    ];
    for (const t of tabDefs) {
      const btn = tabs.createEl('button', {
        text: t.label,
        cls: `nf-tab-btn${this.activeTab === t.id ? ' is-active' : ''}`,
      });
      btn.addEventListener('click', async () => {
        this.activeTab = t.id;
        await this.render();
      });
    }

    // 每次使用独立容器，慢速读取完成后不会把旧页内容写回当前页。
    const panel = root.createDiv();
    if (this.activeTab === 'assemble') {
      await this.renderAssembleTab(panel);
    } else if (this.activeTab === 'ledger') {
      await this.renderLedgerTab(panel);
    } else {
      await this.renderQualityTab(panel);
    }
  }

  // --------------------------
  // Tab 1：上下文装配器
  // --------------------------
  async renderAssembleTab(root) {
    const ch = this.chapterNum;
    const prevCh = Math.max(0, ch - 1);

    const coreSec = root.createDiv({ cls: 'nf-section' });
    coreSec.createEl('div', { text: `第 ${ch} 章交接包配置`, cls: 'nf-section-title' });

    const addCheckbox = (parent, label, checked, onChange) => {
      const row = parent.createEl('label', { cls: 'nf-check-item' });
      const cb = row.createEl('input', { type: 'checkbox' });
      cb.checked = checked;
      cb.addEventListener('change', async () => {
        onChange(cb.checked);
        await this.render();
      });
      row.createEl('span', { text: label });
    };

    addCheckbox(coreSec, '00_创作铁律.md 全文', this.assembleChecks.rules, (v) => {
      this.assembleChecks.rules = v;
    });
    addCheckbox(
      coreSec,
      `第 ${prevCh} 章末状态账本快照（缺失时取最近前序）`,
      this.assembleChecks.ledger,
      (v) => {
        this.assembleChecks.ledger = v;
      }
    );
    addCheckbox(
      coreSec,
      `最近 ${this.summaryCount} 章事实摘要`,
      this.assembleChecks.summaries,
      (v) => {
        this.assembleChecks.summaries = v;
      }
    );
    addCheckbox(
      coreSec,
      `第 ${ch} 章完整细纲 + 第 ${ch + 1} 章开头衔接`,
      this.assembleChecks.outline,
      (v) => {
        this.assembleChecks.outline = v;
      }
    );

    const kRow = coreSec.createDiv({ cls: 'nf-row' });
    kRow.createEl('span', { text: '回溯摘要章数 (K)：', cls: 'nf-muted' });
    const kSelect = kRow.createEl('select', { cls: 'dropdown' });
    for (let k = 1; k <= 5; k++) {
      const opt = kSelect.createEl('option', { value: String(k), text: `最近 ${k} 章` });
      if (k === this.summaryCount) opt.selected = true;
    }
    kSelect.addEventListener('change', async (e) => {
      this.summaryCount = parseInt(e.target.value, 10) || 3;
      await this.render();
    });

    // 可选开书筹备文件
    const prepFiles = this.plugin.getPrepFiles();
    const prepSec = root.createDiv({ cls: 'nf-section' });
    prepSec.createEl('div', {
      text: `临时勾入开书筹备文件 (${prepFiles.length})`,
      cls: 'nf-section-title',
    });
    if (prepFiles.length === 0) {
      prepSec.createEl('div', { text: '01_开书筹备/ 暂无文件', cls: 'nf-empty' });
    } else {
      for (const f of prepFiles) {
        addCheckbox(prepSec, f.basename, this.selectedPrepPaths.has(f.path), (v) => {
          if (v) this.selectedPrepPaths.add(f.path);
          else this.selectedPrepPaths.delete(f.path);
        });
      }
    }

    // 临时补充要求
    const extraSec = root.createDiv({ cls: 'nf-section' });
    extraSec.createEl('div', { text: '本章临时补充指令（可选）', cls: 'nf-section-title' });
    const extraArea = extraSec.createEl('textarea', {
      cls: 'nf-textarea',
      attr: { placeholder: '例如：本章放慢打斗节奏，重点描写细节，严禁水字数。' },
    });
    extraArea.value = this.extraInstruction;
    extraArea.addEventListener('input', (e) => {
      this.extraInstruction = e.target.value;
    });

    // 实时装配与统计
    const assembled = await this.plugin.assembleContext({
      chapterNum: ch,
      summaryCount: this.summaryCount,
      checks: this.assembleChecks,
      prepPaths: Array.from(this.selectedPrepPaths),
      extraInstruction: this.extraInstruction,
    });

    const charCount = assembled.text.length;
    const estTokens = Math.ceil(charCount / 1.5);

    const actionSec = root.createDiv({ cls: 'nf-section' });
    const stats = actionSec.createDiv({ cls: 'nf-stats-bar' });
    stats.createEl('span', { text: `总字数：${charCount} 字` });
    stats.createEl('span', { text: `约 ${estTokens} Tokens` });

    if (assembled.warnings.length > 0) {
      for (const w of assembled.warnings) {
        actionSec.createEl('div', { text: `提示：${w}`, cls: 'nf-muted' });
      }
    }

    const copyBtn = actionSec.createEl('button', {
      text: `一键复制第 ${ch} 章交接包`,
      cls: 'nf-btn nf-btn-primary nf-btn-block',
    });
    copyBtn.addEventListener('click', async () => {
      const latest = await this.plugin.assembleContext({
        chapterNum: ch,
        summaryCount: this.summaryCount,
        checks: this.assembleChecks,
        prepPaths: Array.from(this.selectedPrepPaths),
        extraInstruction: this.extraInstruction,
      });
      await navigator.clipboard.writeText(latest.text);
      new Notice(`已复制第 ${ch} 章交接包（共 ${latest.text.length} 字）`);
    });

    const togglePreviewBtn = actionSec.createEl('button', {
      text: this.showPreview ? '收起交接包预览' : '预览拼装文本',
      cls: 'nf-btn nf-btn-block',
    });
    togglePreviewBtn.addEventListener('click', async () => {
      this.showPreview = !this.showPreview;
      await this.render();
    });

    if (this.showPreview) {
      actionSec.createEl('div', { text: assembled.text, cls: 'nf-preview-box' });
    }
  }

  // --------------------------
  // Tab 2：动态状态账本
  // --------------------------
  async renderLedgerTab(root) {
    const ch = this.chapterNum;
    const template = await this.plugin.loadLedgerTemplate();
    const snapshots = await this.plugin.loadLedgerSnapshots();
    if (!root.isConnected) return;

    // 查找前序快照（优先 N-1，其次最大小于 N 的章）
    let prevCh = null;
    for (const k of Array.from(snapshots.keys()).sort((a, b) => b - a)) {
      if (k < ch) {
        prevCh = k;
        break;
      }
    }
    const prevData = prevCh !== null ? snapshots.get(prevCh) : null;
    const currExisting = snapshots.get(ch) || null;

    // 首次进入本章表单时自动载入已有快照或继承上章
    if (this.ledgerFormChapter !== ch) {
      const summary = await this.plugin.readChapterSummary(ch);
      if (!root.isConnected) return;
      this.ledgerFormChapter = ch;
      const seed = currExisting || prevData || {};
      this.ledgerFormValues = {};
      for (const group of template.groups || []) {
        this.ledgerFormValues[group.name] = {};
        for (const f of group.fields || []) {
          this.ledgerFormValues[group.name][f.key] =
            String(seed[group.name]?.[f.key] ?? '');
        }
      }
      this.ledgerSummaryText = summary;
    }

    // 模板预设切换条
    const presetSec = root.createDiv({ cls: 'nf-section' });
    const presetRow = presetSec.createDiv({ cls: 'nf-row' });
    presetRow.createEl('span', { text: '字段模板预设', cls: 'nf-muted' });
    const presetSelect = presetRow.createEl('select', { cls: 'dropdown' });
    presetSelect.createEl('option', { value: '', text: '切换预设（覆盖模板JSON）…' });
    for (const key of Object.keys(LEDGER_PRESETS)) {
      presetSelect.createEl('option', {
        value: key,
        text: LEDGER_PRESETS[key].presetName,
      });
    }
    presetSelect.addEventListener('change', async (e) => {
      const val = e.target.value;
      if (!val || !LEDGER_PRESETS[val]) return;
      await this.plugin.saveLedgerTemplate(LEDGER_PRESETS[val]);
      this.ledgerFormChapter = null;
      new Notice(`已切换账本模板为：${LEDGER_PRESETS[val].presetName}`);
      await this.render();
    });

    // 上半区：前序快照只读对照
    const refSec = root.createDiv({ cls: 'nf-section' });
    refSec.createEl('div', {
      text: prevCh !== null ? `写作对照：第 ${prevCh} 章末状态` : '写作对照：暂无前序快照',
      cls: 'nf-section-title',
    });
    if (!prevData) {
      refSec.createEl('div', {
        text: '尚未记录前序章节状态，可在下方填写并保存本章快照。',
        cls: 'nf-empty',
      });
    } else {
      for (const groupName of Object.keys(prevData)) {
        const gBox = refSec.createDiv({ cls: 'nf-ledger-group' });
        gBox.createEl('div', { text: groupName, cls: 'nf-ledger-group-title' });
        const grid = gBox.createDiv({ cls: 'nf-kv-grid' });
        const fields = prevData[groupName] || {};
        for (const k of Object.keys(fields)) {
          grid.createEl('div', { text: `${k}：`, cls: 'nf-kv-key' });
          grid.createEl('div', { text: String(fields[k] ?? '') || '—', cls: 'nf-kv-val' });
        }
      }
    }

    // 下半区：本章记账表单
    const editSec = root.createDiv({ cls: 'nf-section' });
    const editHeader = editSec.createDiv({ cls: 'nf-section-title' });
    editHeader.createEl('span', { text: `定稿记账：第 ${ch} 章末快照` });
    const inheritBtn = editHeader.createEl('button', {
      text: '继承上章',
      cls: 'nf-btn nf-btn-sm',
    });
    inheritBtn.addEventListener('click', async () => {
      if (!prevData) {
        new Notice('没有可继承的前序快照');
        return;
      }
      for (const group of template.groups || []) {
        if (!this.ledgerFormValues[group.name]) this.ledgerFormValues[group.name] = {};
        for (const f of group.fields || []) {
          this.ledgerFormValues[group.name][f.key] =
            String(prevData[group.name]?.[f.key] ?? '');
        }
      }
      new Notice(`已继承第 ${prevCh} 章数值`);
      await this.render();
    });

    // 实时变动预览容器
    const deltaBox = editSec.createDiv({ cls: 'nf-delta-box' });
    const updateDeltaPreview = () => {
      deltaBox.empty();
      const deltas = computeDeltas(prevData, this.ledgerFormValues);
      if (deltas.length === 0) {
        deltaBox.createEl('div', { text: '对比前序快照：暂无数值变动', cls: 'nf-muted' });
      } else {
        deltaBox.createEl('div', {
          text: `检测到 ${deltas.length} 项变动：`,
          cls: 'nf-ledger-group-title',
        });
        for (const d of deltas) {
          deltaBox.createEl('div', {
            text: `• ${d.key}：${d.oldVal} → ${d.newVal}`,
            cls: 'nf-delta-line',
          });
        }
      }
    };

    for (const group of template.groups || []) {
      const gDiv = editSec.createDiv({ cls: 'nf-ledger-group' });
      gDiv.createEl('div', { text: group.name, cls: 'nf-ledger-group-title' });
      if (!this.ledgerFormValues[group.name]) this.ledgerFormValues[group.name] = {};

      for (const f of group.fields || []) {
        const row = gDiv.createDiv({ cls: 'nf-field-row' });
        row.createEl('label', { text: f.key, cls: 'nf-field-label' });
        const input = row.createEl('input', {
          type: 'text',
          cls: 'nf-input',
          attr: { placeholder: f.placeholder || '' },
        });
        input.value = this.ledgerFormValues[group.name][f.key] || '';
        input.addEventListener('input', (e) => {
          this.ledgerFormValues[group.name][f.key] = e.target.value;
          updateDeltaPreview();
        });
      }
    }

    updateDeltaPreview();

    // 本章事实摘要输入框
    const sumLabelRow = editSec.createDiv({ cls: 'nf-row' });
    sumLabelRow.createEl('span', { text: '本章事实摘要（建议 80–150 字）', cls: 'nf-field-label' });
    const sumCounter = sumLabelRow.createEl('span', {
      text: `${this.ledgerSummaryText.replace(/\s+/g, '').length} 字`,
      cls: 'nf-muted',
    });

    const sumArea = editSec.createEl('textarea', {
      cls: 'nf-textarea',
      attr: { placeholder: '记录本章纯事实推进（地点、事件、结果与关键信息），供后续章节交接使用。' },
    });
    sumArea.value = this.ledgerSummaryText;
    sumArea.addEventListener('input', (e) => {
      this.ledgerSummaryText = e.target.value;
      sumCounter.setText(`${this.ledgerSummaryText.replace(/\s+/g, '').length} 字`);
    });

    const saveBtn = editSec.createEl('button', {
      text: `保存第 ${ch} 章快照与摘要`,
      cls: 'nf-btn nf-btn-primary nf-btn-block',
    });
    saveBtn.addEventListener('click', async () => {
      const summary = this.ledgerSummaryText.trim();
      const data = JSON.parse(JSON.stringify(this.ledgerFormValues));
      saveBtn.disabled = true;
      try {
        await this.plugin.saveChapterSnapshot(ch, data);
        if (summary || await this.plugin.readChapterSummary(ch)) {
          await this.plugin.saveChapterSummary(ch, summary);
        }
        new Notice(`已保存第 ${ch} 章状态快照与摘要`);
        await this.render();
      } catch (error) {
        new Notice(`保存未完成：${error.message}`);
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  // --------------------------
  // Tab 3：网文级成稿质检器
  // --------------------------
  async renderQualityTab(root) {
    const draftInfo = await this.plugin.getActiveDraftText();
    if (!draftInfo) {
      const emptySec = root.createDiv({ cls: 'nf-section' });
      emptySec.createEl('div', {
        text: '请先在主编辑区打开一篇 Markdown 正文草稿。',
        cls: 'nf-empty',
      });
      return;
    }

    const rules = await this.plugin.loadQualityRules();
    const blacklist = await this.plugin.loadBlacklist();
    const report = runQualityCheck(draftInfo.text, rules, blacklist);

    // 1. 精准网文字数卡片
    const wordSec = root.createDiv({ cls: 'nf-section nf-word-card' });
    const inRange =
      report.wordCount >= report.rules.minWords && report.wordCount <= report.rules.maxWords;
    wordSec.createEl('div', {
      text: String(report.wordCount),
      cls: `nf-word-number ${inRange ? 'is-ok' : 'is-bad'}`,
    });

    let statusText = '字数达标，可直接进入精修或净稿';
    if (report.wordCount < report.rules.minWords) {
      statusText = `还差 ${report.rules.minWords - report.wordCount} 字达标`;
    } else if (report.wordCount > report.rules.maxWords) {
      statusText = `超出上限 ${report.wordCount - report.rules.maxWords} 字`;
    }
    wordSec.createEl('div', { text: statusText, cls: 'nf-word-status' });
    wordSec.createEl('div', {
      text: `目标：${report.rules.minWords}–${report.rules.maxWords} 字（${
        report.rules.includePunctuation ? '含标点' : '不含标点'
      }，已剔除标题/空格/空行）`,
      cls: 'nf-word-meta',
    });

    // 2. 脏格式与泄密拦截
    const dirtySec = root.createDiv({ cls: 'nf-section' });
    const dirtyHeader = dirtySec.createDiv({ cls: 'nf-section-title' });
    dirtyHeader.createEl('span', { text: '脏格式与泄密拦截' });
    dirtyHeader.createEl('span', {
      text: report.dirtyHits.length === 0 ? '通过' : `${report.dirtyHits.length} 处`,
      cls: `nf-badge ${report.dirtyHits.length === 0 ? 'nf-badge-ok' : ''}`,
    });

    if (report.dirtyHits.length === 0) {
      dirtySec.createEl('div', { text: '未检测到粗斜体、标题符或后台标注残留。', cls: 'nf-empty' });
    } else {
      const list = dirtySec.createDiv({ cls: 'nf-hit-list' });
      for (const hit of report.dirtyHits) {
        const item = list.createDiv({ cls: 'nf-hit-item' });
        item.createEl('span', { text: `[${hit.label}] ${hit.text}`, cls: 'nf-hit-text' });
        item.addEventListener('click', () => {
          this.plugin.selectRangeInEditor(draftInfo.file, hit.start, hit.end);
        });
      }

      const hasBoldOrItalic = report.dirtyHits.some(
        (h) => h.type === 'bold' || h.type === 'italic'
      );
      if (hasBoldOrItalic) {
        const fixBtn = dirtySec.createEl('button', {
          text: '一键清除正文粗斜体符号',
          cls: 'nf-btn nf-btn-block',
        });
        fixBtn.addEventListener('click', async () => {
          const ok = await this.plugin.cleanBoldInActiveEditor(
            draftInfo.file,
            report.rules.excludeFirstTitleLine
          );
          if (ok) {
            new Notice('已清除正文中的 Markdown 粗斜体符号（支持 Ctrl+Z 撤销）');
            await this.render();
          }
        });
      }
    }

    // 3. 去 AI 味黑名单
    const blSec = root.createDiv({ cls: 'nf-section' });
    const blHeader = blSec.createDiv({ cls: 'nf-section-title' });
    blHeader.createEl('span', { text: '去 AI 味黑名单扫描' });
    const totalBlCount = report.blacklistHits.reduce((acc, item) => acc + item.count, 0);
    blHeader.createEl('span', {
      text: totalBlCount === 0 ? '干净' : `${totalBlCount} 次`,
      cls: `nf-badge ${totalBlCount === 0 ? 'nf-badge-ok' : 'nf-badge-warn'}`,
    });

    if (report.blacklistHits.length === 0) {
      blSec.createEl('div', { text: '未命中任何黑名单套话词。', cls: 'nf-empty' });
    } else {
      const list = blSec.createDiv({ cls: 'nf-hit-list' });
      for (const hit of report.blacklistHits) {
        const item = list.createDiv({ cls: 'nf-hit-item' });
        item.createEl('span', { text: hit.word, cls: 'nf-hit-text' });
        item.createEl('span', { text: `×${hit.count}`, cls: 'nf-badge nf-badge-warn' });
        item.addEventListener('click', () => {
          const prevIdx = this.blacklistCycleIndex.get(hit.word) || 0;
          const match = hit.matches[prevIdx % hit.matches.length];
          this.blacklistCycleIndex.set(hit.word, (prevIdx + 1) % hit.matches.length);
          this.plugin.selectRangeInEditor(draftInfo.file, match.start, match.end);
        });
      }
    }

    // 4. 长段落预警
    const paraSec = root.createDiv({ cls: 'nf-section' });
    const paraHeader = paraSec.createDiv({ cls: 'nf-section-title' });
    paraHeader.createEl('span', {
      text: `长段落预警（>${report.rules.maxParagraphLength}字）`,
    });
    paraHeader.createEl('span', {
      text: report.longParagraphs.length === 0 ? '良好' : `${report.longParagraphs.length} 段`,
      cls: `nf-badge ${report.longParagraphs.length === 0 ? 'nf-badge-ok' : 'nf-badge-warn'}`,
    });

    if (report.longParagraphs.length === 0) {
      paraSec.createEl('div', { text: '段落长度节奏良好，适合手机阅读。', cls: 'nf-empty' });
    } else {
      const list = paraSec.createDiv({ cls: 'nf-hit-list' });
      for (const p of report.longParagraphs) {
        const item = list.createDiv({ cls: 'nf-hit-item' });
        item.createEl('span', { text: `第${p.paraIndex}段：${p.preview}`, cls: 'nf-hit-text' });
        item.createEl('span', { text: `${p.length}字`, cls: 'nf-badge nf-badge-warn' });
        item.addEventListener('click', () => {
          this.plugin.selectRangeInEditor(draftInfo.file, p.start, p.end);
        });
      }
    }

    // 5. 一键净稿复制
    const exportSec = root.createDiv({ cls: 'nf-section' });
    exportSec.createEl('div', { text: '一键净稿导出（平台直贴）', cls: 'nf-section-title' });

    const keepRow = exportSec.createEl('label', { cls: 'nf-check-item' });
    const keepCb = keepRow.createEl('input', { type: 'checkbox' });
    keepCb.checked = this.keepTitleOnClean;
    keepCb.addEventListener('change', () => {
      this.keepTitleOnClean = keepCb.checked;
    });
    keepRow.createEl('span', { text: '净稿保留首行章名' });

    const blankRow = exportSec.createEl('label', { cls: 'nf-check-item' });
    const blankCb = blankRow.createEl('input', { type: 'checkbox' });
    blankCb.checked = this.blankLineOnClean;
    blankCb.addEventListener('change', () => {
      this.blankLineOnClean = blankCb.checked;
    });
    blankRow.createEl('span', { text: '段落间保留空行' });

    const copyCleanBtn = exportSec.createEl('button', {
      text: '一键复制净稿到剪贴板',
      cls: 'nf-btn nf-btn-primary nf-btn-block',
    });
    copyCleanBtn.addEventListener('click', async () => {
      const latest = await this.plugin.getActiveDraftText();
      if (!latest) return;
      const clean = buildCleanDraft(latest.text, report.rules, {
        keepTitle: this.keepTitleOnClean,
        blankLineBetweenParagraphs: this.blankLineOnClean,
      });
      await navigator.clipboard.writeText(clean);
      new Notice(`净稿已复制（正文 ${report.wordCount} 字，已清洗格式与多余空行）`);
    });

    const rescanBtn = exportSec.createEl('button', {
      text: '手动重新扫描',
      cls: 'nf-btn nf-btn-block',
    });
    rescanBtn.addEventListener('click', async () => {
      await this.render();
    });
  }
}

// ==========================
// 主插件类：NovelForgePlugin
// ==========================

class NovelForgePlugin extends Plugin {
  async onload() {
    this.lastMarkdownFile = null;
    this.lastMarkdownLeaf = null;

    this.registerView(VIEW_TYPE_NOVELFORGE, (leaf) => new NovelForgeView(leaf, this));

    this.addRibbonIcon('book-open', '打开网文工坊侧边栏', () => {
      this.activateView();
    });

    this.addCommand({
      id: 'novelforge-open-sidebar',
      name: '打开网文工坊右侧边栏',
      callback: () => this.activateView(),
    });

    this.addCommand({
      id: 'novelforge-init-vault',
      name: '初始化网文标准书库（不覆盖已有文件）',
      callback: async () => {
        await this.initNovelVault();
        this.refreshOpenViews(false);
      },
    });

    this.addCommand({
      id: 'novelforge-copy-clean-draft',
      name: '一键复制当前章节净稿',
      callback: async () => {
        const draft = await this.getActiveDraftText();
        if (!draft) {
          new Notice('请先打开一篇正文草稿');
          return;
        }
        const rules = await this.loadQualityRules();
        const clean = buildCleanDraft(draft.text, rules, {
          keepTitle: false,
          blankLineBetweenParagraphs: true,
        });
        await navigator.clipboard.writeText(clean);
        new Notice('净稿已复制到剪贴板');
      },
    });

    // 追踪最近聚焦的 Markdown 编辑器，解决点击侧边栏丢失焦点的问题
    this.registerEvent(
      this.app.workspace.on('active-leaf-change', (leaf) => {
        if (leaf && leaf.view instanceof MarkdownView && leaf.view.file) {
          this.lastMarkdownLeaf = leaf;
          this.lastMarkdownFile = leaf.view.file;
          this.refreshOpenViews(true);
        }
      })
    );

    this.registerEvent(
      this.app.workspace.on('file-open', (file) => {
        if (file && file.extension === 'md') {
          this.lastMarkdownFile = file;
          const activeLeaf = this.app.workspace.getActiveViewOfType(MarkdownView)?.leaf;
          if (activeLeaf) this.lastMarkdownLeaf = activeLeaf;
          this.refreshOpenViews(true);
        }
      })
    );

    this.registerEvent(
      this.app.workspace.on('editor-change', () => {
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_NOVELFORGE)) {
          if (leaf.view instanceof NovelForgeView) {
            leaf.view.scheduleQualityRefresh();
          }
        }
      })
    );
  }

  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_NOVELFORGE);
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_NOVELFORGE)[0];
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      await leaf.setViewState({ type: VIEW_TYPE_NOVELFORGE, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  refreshOpenViews(syncChapter) {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_NOVELFORGE)) {
      if (leaf.view instanceof NovelForgeView) {
        if (syncChapter) leaf.view.syncChapterFromActiveFile();
        leaf.view.render();
      }
    }
  }

  // ---- 文件与编辑器辅助 ----

  getCurrentDraftFile() {
    const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (activeView && activeView.file) {
      this.lastMarkdownFile = activeView.file;
      this.lastMarkdownLeaf = activeView.leaf;
      return activeView.file;
    }
    if (this.lastMarkdownFile) {
      const stillExists = this.app.vault.getAbstractFileByPath(this.lastMarkdownFile.path);
      if (stillExists instanceof TFile) return stillExists;
    }
    const activeFile = this.app.workspace.getActiveFile();
    if (activeFile && activeFile.extension === 'md') return activeFile;
    return null;
  }

  findMarkdownLeafForFile(file) {
    if (
      this.lastMarkdownLeaf &&
      this.lastMarkdownLeaf.view instanceof MarkdownView &&
      this.lastMarkdownLeaf.view.file &&
      this.lastMarkdownLeaf.view.file.path === file.path
    ) {
      return this.lastMarkdownLeaf;
    }
    const leaves = this.app.workspace.getLeavesOfType('markdown');
    for (const leaf of leaves) {
      if (leaf.view instanceof MarkdownView && leaf.view.file && leaf.view.file.path === file.path) {
        return leaf;
      }
    }
    return null;
  }

  async getActiveDraftText() {
    const file = this.getCurrentDraftFile();
    if (!file) return null;
    const leaf = this.findMarkdownLeafForFile(file);
    if (leaf && leaf.view instanceof MarkdownView && leaf.view.editor) {
      return { file, text: leaf.view.editor.getValue(), editor: leaf.view.editor };
    }
    const text = await this.app.vault.read(file);
    return { file, text, editor: null };
  }

  selectRangeInEditor(file, startOffset, endOffset) {
    const leaf = this.findMarkdownLeafForFile(file);
    if (!leaf || !(leaf.view instanceof MarkdownView)) {
      new Notice('未找到已打开的对应编辑器窗口');
      return;
    }
    const editor = leaf.view.editor;
    const fromPos = editor.offsetToPos(startOffset);
    const toPos = editor.offsetToPos(endOffset);
    this.app.workspace.setActiveLeaf(leaf, { focus: true });
    editor.setSelection(fromPos, toPos);
    editor.scrollIntoView({ from: fromPos, to: toPos }, true);
  }

  async cleanBoldInActiveEditor(file, excludeFirstTitleLine) {
    const leaf = this.findMarkdownLeafForFile(file);
    if (!leaf || !(leaf.view instanceof MarkdownView)) {
      new Notice('未找到可编辑的正文窗口');
      return false;
    }
    const editor = leaf.view.editor;
    const raw = editor.getValue();
    const startOffset = locateBodyStart(raw, excludeFirstTitleLine);
    const head = raw.slice(0, startOffset);
    const body = raw.slice(startOffset);
    const cleanedBody = stripBoldAndItalic(body);
    if (cleanedBody === body) return false;
    editor.setValue(head + cleanedBody);
    return true;
  }

  async ensureFolder(folderPath) {
    const existing = this.app.vault.getAbstractFileByPath(folderPath);
    if (!existing) {
      await this.app.vault.createFolder(folderPath);
    }
  }

  async ensureFile(filePath, defaultContent) {
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (!existing) {
      await this.app.vault.create(filePath, defaultContent);
      return true;
    }
    return false;
  }

  async readFileSafe(filePath) {
    const file = this.app.vault.getAbstractFileByPath(filePath);
    if (file instanceof TFile) {
      return await this.app.vault.read(file);
    }
    return null;
  }

  async writeFileSafe(filePath, content) {
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (existing instanceof TFile) {
      await this.app.vault.modify(existing, content);
    } else {
      await this.app.vault.create(filePath, content);
    }
  }

  // ---- 模块 0：初始化书库 ----

  async initNovelVault() {
    const folders = [
      PATHS.PREP_DIR,
      PATHS.OUTLINE_DIR,
      PATHS.LEDGER_DIR,
      PATHS.DRAFT_DIR,
      PATHS.SUMMARY_DIR,
      PATHS.CONFIG_DIR,
    ];
    for (const dir of folders) {
      await this.ensureFolder(dir);
    }

    const initialSnapshotMap = new Map();
    const initData = {};
    for (const g of LEDGER_PRESETS.general.groups) {
      initData[g.name] = {};
      for (const f of g.fields) {
        initData[g.name][f.key] = '';
      }
    }
    initialSnapshotMap.set(0, initData);

    let createdCount = 0;
    const filesToCreate = [
      [PATHS.RULES_DOC, DEFAULT_RULES_MD],
      [PATHS.PREP_INDEX, DEFAULT_PREP_INDEX_MD],
      [PATHS.OUTLINE_VOL1, DEFAULT_OUTLINE_VOL1_MD],
      [PATHS.LEDGER_TEMPLATE, JSON.stringify(LEDGER_PRESETS.general, null, 2)],
      [PATHS.LEDGER_SNAPSHOTS, serializeLedgerSnapshots(initialSnapshotMap)],
      [PATHS.DRAFT_CH1, DEFAULT_DRAFT_CH1_MD],
      [PATHS.QUALITY_RULES, JSON.stringify(DEFAULT_QUALITY_RULES, null, 2)],
      [PATHS.AI_BLACKLIST, DEFAULT_BLACKLIST_TEXT],
    ];

    for (const [path, content] of filesToCreate) {
      const created = await this.ensureFile(path, content);
      if (created) createdCount++;
    }

    new Notice(
      createdCount > 0
        ? `网文标准书库初始化完成（新建 ${createdCount} 个模板文件，已有文件未改动）`
        : '网文标准书库已存在，未覆盖任何已有文件'
    );
  }

  // ---- 配置与文件读取 ----

  getPrepFiles() {
    return this.app.vault
      .getMarkdownFiles()
      .filter((f) => f.path.startsWith(`${PATHS.PREP_DIR}/`))
      .sort((a, b) => a.path.localeCompare(b.path, 'zh-CN'));
  }

  async loadQualityRules() {
    const text = await this.readFileSafe(PATHS.QUALITY_RULES);
    if (!text) return Object.assign({}, DEFAULT_QUALITY_RULES);
    try {
      return Object.assign({}, DEFAULT_QUALITY_RULES, JSON.parse(text));
    } catch (e) {
      return Object.assign({}, DEFAULT_QUALITY_RULES);
    }
  }

  async loadBlacklist() {
    const text = await this.readFileSafe(PATHS.AI_BLACKLIST);
    const source = text !== null ? text : DEFAULT_BLACKLIST_TEXT;
    return source
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith('#'));
  }

  async loadLedgerTemplate() {
    const text = await this.readFileSafe(PATHS.LEDGER_TEMPLATE);
    if (!text) return LEDGER_PRESETS.general;
    try {
      const parsed = JSON.parse(text);
      if (parsed && Array.isArray(parsed.groups)) return parsed;
    } catch (e) {
      // ignore
    }
    return LEDGER_PRESETS.general;
  }

  async saveLedgerTemplate(templateObj) {
    await this.ensureFolder(PATHS.LEDGER_DIR);
    await this.writeFileSafe(PATHS.LEDGER_TEMPLATE, JSON.stringify(templateObj, null, 2));
  }

  async loadLedgerSnapshots() {
    const text = await this.readFileSafe(PATHS.LEDGER_SNAPSHOTS);
    return parseLedgerSnapshots(text || '');
  }

  async saveChapterSnapshot(chapterNum, data) {
    await this.ensureFolder(PATHS.LEDGER_DIR);
    const vault = this.app.vault;
    const path = PATHS.LEDGER_SNAPSHOTS;
    let file = vault.getAbstractFileByPath(path);
    if (!file) {
      try {
        await vault.create(path, updateLedgerChapter('', chapterNum, data));
        return;
      } catch (error) {
        file = vault.getAbstractFileByPath(path);
        if (!file) throw error;
      }
    }
    if (!(file instanceof TFile)) throw new Error('账本路径已被文件夹占用');
    await vault.process(file, text => updateLedgerChapter(text, chapterNum, data));
  }

  async readChapterSummary(chapterNum) {
    const exactPath = `${PATHS.SUMMARY_DIR}/第${padChapter(chapterNum)}章_摘要.md`;
    const exact = await this.readFileSafe(exactPath);
    if (exact !== null) return exact.trim();

    // 兼容其他命名的摘要文件
    const files = this.app.vault
      .getMarkdownFiles()
      .filter((f) => f.path.startsWith(`${PATHS.SUMMARY_DIR}/`));
    for (const f of files) {
      if (parseChapterNumber(f.basename) === chapterNum) {
        return (await this.app.vault.read(f)).trim();
      }
    }
    return '';
  }

  async saveChapterSummary(chapterNum, summaryText) {
    await this.ensureFolder(PATHS.SUMMARY_DIR);
    const path = `${PATHS.SUMMARY_DIR}/第${padChapter(chapterNum)}章_摘要.md`;
    await this.writeFileSafe(path, summaryText);
  }

  async findOutlinesForChapters(chapterNumbers) {
    const wanted = new Set(chapterNumbers);
    const found = new Map();
    const outlineFiles = this.app.vault
      .getMarkdownFiles()
      .filter((f) => f.path.startsWith(`${PATHS.OUTLINE_DIR}/`))
      .sort((a, b) => a.path.localeCompare(b.path, 'zh-CN'));

    for (const file of outlineFiles) {
      const content = await this.app.vault.read(file);
      const map = sliceOutlineSections(content);
      for (const ch of wanted) {
        if (!found.has(ch) && map.has(ch)) {
          found.set(ch, map.get(ch));
        }
      }
      if (found.size === wanted.size) break;
    }
    return found;
  }

  // ---- 上下文交接包装配 ----

  async assembleContext({ chapterNum, summaryCount, checks, prepPaths, extraInstruction }) {
    const sections = [];
    const warnings = [];

    sections.push(`# 【正文写作交接包：第${padChapter(chapterNum)}章】`);

    if (checks.rules) {
      const rulesText = await this.readFileSafe(PATHS.RULES_DOC);
      if (rulesText) {
        sections.push(`## 一、本书创作铁律（最高优先级）\n\n${rulesText.trim()}`);
      } else {
        warnings.push(`未找到 ${PATHS.RULES_DOC}`);
      }
    }

    if (checks.ledger) {
      const snapshots = await this.loadLedgerSnapshots();
      let targetCh = null;
      for (const k of Array.from(snapshots.keys()).sort((a, b) => b - a)) {
        if (k < chapterNum) {
          targetCh = k;
          break;
        }
      }
      if (targetCh !== null) {
        sections.push(
          `## 二、当前状态账本基线\n\n${formatSnapshotForPrompt(targetCh, snapshots.get(targetCh))}`
        );
      } else {
        warnings.push(`未找到第 ${chapterNum} 章之前的状态账本快照`);
      }
    }

    if (checks.summaries) {
      const summaryParts = [];
      const startCh = Math.max(1, chapterNum - summaryCount);
      for (let c = startCh; c < chapterNum; c++) {
        const s = await this.readChapterSummary(c);
        if (s) {
          summaryParts.push(`### 第${padChapter(c)}章摘要\n${s}`);
        }
      }
      if (summaryParts.length > 0) {
        sections.push(`## 三、近期章节事实摘要\n\n${summaryParts.join('\n\n')}`);
      } else if (chapterNum > 1) {
        warnings.push(`未找到第 ${startCh}–${chapterNum - 1} 章的事实摘要`);
      }
    }

    if (checks.outline) {
      const outlines = await this.findOutlinesForChapters([chapterNum, chapterNum + 1]);
      const currOutline = outlines.get(chapterNum);
      const nextOutline = outlines.get(chapterNum + 1);
      if (currOutline) {
        let block = `## 四、本章细纲与下章自然衔接\n\n${currOutline}`;
        if (nextOutline) {
          block += `\n\n### 下一章开头参考（仅用于章尾自然过渡，严禁提前剧透或硬卡点）\n${getPreviewLines(
            nextOutline,
            2
          )}`;
        }
        sections.push(block);
      } else {
        warnings.push(`在 ${PATHS.OUTLINE_DIR}/ 中未匹配到「## 第${padChapter(chapterNum)}章」细纲`);
      }
    }

    if (prepPaths && prepPaths.length > 0) {
      const prepParts = [];
      for (const p of prepPaths) {
        const content = await this.readFileSafe(p);
        if (content) {
          const name = p.split('/').pop();
          prepParts.push(`### 附档：${name}\n${content.trim()}`);
        }
      }
      if (prepParts.length > 0) {
        sections.push(`## 五、临时参考筹备档案\n\n${prepParts.join('\n\n')}`);
      }
    }

    const extra = (extraInstruction || '').trim();
    sections.push(
      `## 写作交付指令\n\n请严格依据以上铁律、状态账本与第${padChapter(
        chapterNum
      )}章细纲，直接输出第${padChapter(chapterNum)}章纯正文成稿。${
        extra ? `\n\n补充要求：${extra}` : ''
      }`
    );

    return {
      text: sections.join('\n\n---\n\n'),
      warnings,
    };
  }
}

module.exports = NovelForgePlugin;
