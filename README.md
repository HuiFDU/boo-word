# Boo Word · The Three Lost Lights

平安夜，冬风吹灭魔法城堡的三盏灯，小公主被困星塔。你扮演小王子。先帮圣诞老人补全出发清单，再由他和驯鹿送到城门。跟着公主从塔窗送出的三页线索，和 Boo、Lumi 以及四只旅途伙伴一起点亮三盏灯，亲手解开星塔门锁救出公主。

## 开始游玩

解压完整游戏包，直接双击 [dist/index.html](dist/index.html)。游戏离线运行，无需安装依赖。保留 `dist` 的目录结构，浏览器就能从相对路径加载插画、题库和音乐。

1. **Story map** 是游戏首页，三章共 18 题，每章可收集最高 **★★★（三星）** 评价（共 9 颗金星）：
   - **Santa Claus · Missing Letters（字母工坊）**：点击 **🔊 Hear word** 听单词发音，将缺失字母填入发光凹槽（支持鼠标悬停预览、点击选项、数字键 `1–4` 或**直接敲击键盘字母**拼词）。
   - **Magic Castle · Choose the Word（听句子的魔法门）**：悬停选项可在句子横线处实时预览整句；每答对一题点亮一支走廊蜡烛，大厅烛光随之逐级变暖，点亮六支后石门开启。
   - **Star Tower · Read the Clues（星塔书信与互动开门）**：公主送下三页故事线索（支持 **🔊 Read letter** 朗读全文），答对或使用线索技能时 Lumi 会在信中**金色高亮对应证据句**。点亮第三盏灯后进入**星塔门锁互动终幕**：选出月亮银钥匙 → 按住门闩不松手 → 敲两下门，合力推开塔门！
2. **连击提灯与重玩（Replay）**：连续一次答对会提升 **Lumi Spark Streak（连击火花）**，火花粒子与清铃泛音逐级升华。通关章节后重玩会自动打乱选项（第一、二章同时打乱题序），全对通关即可点亮 **★★★**。插画中的圣诞彩球、黄铜钥匙和万圣南瓜还藏有可点击的声光小彩蛋。
3. **智能重试与错题本星章（Mistake book）**：答错时，Boo 将题卡收进错题本；点击 **Try again** 会保留已排错选项的划除标记，连续遇阻时自动点亮专属线索。在错题本中一次答对即可为卡片盖上 **★ Mastered（黄金星章）**，练完仍永久保留收藏卡片，所有错题均盖上星章后顶栏徽章变为 `★`。
   **新练习（Fresh practice）**：错题本中，已配对的题卡（目前 6 张：`letters-1`、`letters-5`、`sentence-1`、`sentence-5`、`reading-3`、`reading-5`）会出题库里全新的同技能题，不再重复原题，且仅在首次答对新题后才盖上“★ Fresh practice mastered”。未配对的题卡仍练习原题，沿用原有星章。以前盖过的星章会保留，显示为“Earlier ★”。练习不会改变主线灯、章节星级或伙伴。
4. 每道题均配有可展开的 **Chinese gloss · 中文点拨**（含自然拼读或词义对比）及童话剧情小标签。完整支持键盘无障碍操作与系统 `prefers-reduced-motion` 减少动效模式。

## Companions 伙伴陪玩与专属技能

答对不同的主线题目达到 1、6、12、18 题，依次解锁四只伙伴。选中的伙伴不仅会出现在地图上，还会**进驻每个答题房间**实时互动，并在每章提供 **2 次专属辅助技能**：

- **小狗 Pip（1 题解锁 · Sniff Out）**：嗅探并划掉 1 个错误干扰项。
- **猫头鹰 Hoot（6 题解锁 · Wise Hint）**：金色高亮题干/原文关键词并悄悄提示解题思路。
- **小兔 Clover（12 题解锁 · Lucky Hop）**：张开幸运护盾保护一次连击火花不中断，并跳过 1 个干扰项。
- **小狐狸 Ember（18 题解锁 · Foxfire Glow）**：狐火全开，同时点亮线索句、展开中文点拨并排除 1 个干扰项。

## 声音与存档

首次打开默认尝试播放原创背景乐《Tiptoe Between the Shelves》，并随三章场景自动切换雪橇铃音、温暖管风琴与星塔八音盒变奏；点击 **🔊** 朗读英语时背景乐会自动轻柔压低音量。若浏览器拦截自动播放，开场会弹出声音选择框。手动静音后刷新仍保留偏好。

章节进度与错题沿用原有本地存储键（`boo-word.v1.solved`、`boo-word.v1.mistakes`），并新增星章、连击与星级记录（`boo-word.v3.*`），旧版存档可直接无缝继承。

新增存档键 `boo-word.v4.fresh` 记录新练习掌握情况，旧存档照常读取。

## 文件

| 文件 | 用途 |
| --- | --- |
| `dist/index.html` | 游戏入口，依次加载题库、音频、伙伴与游戏逻辑 |
| `dist/app.js`、`dist/style.css` | 地图、三星评价、三章差异化交互、互动开门终幕、连击与错题星章系统 |
| `dist/questions.js` | 三章 18 题题库（含发音词、剧情标签、证据句、提示与中文点拨） |
| `dist/companions.js` | 伙伴解锁、图鉴、房间实时陪玩卡片与四项专属辅助技能 |
| `dist/audio.js` | 分章节动态编曲背景乐、连击与机关合成音效及 Web Speech 英语朗读 |
| `dist/assets/` | 19 张 WebP 场景、角色、道具与伙伴插画资源 |
| `validate.cjs` | 在项目目录运行 `node validate.cjs` 校验题库、脚本和插画资源 |

## License and credits

Software and documentation: [MIT](LICENSE). See [asset attribution](ASSETS.md) for the generated WebP illustrations and their separate scope.

The game baseline was built with Codex and ChatGPT. Kiro CLI produced the Mistake Book transfer-practice specs, six new question pairs and the implementation patch. The patch was reviewed, applied and tested separately. See [the Kiro spec](.kiro/specs/mistake-book-transfer/requirements.md).

The optional browser regression test uses Windows Chrome and Node.js 22 or later: node test-mistake-book.cjs. The game itself has no Node.js dependency.


## Playtest and Kiro Crew update

On a desktop in Chrome or Edge, open `dist/index.html`, or [play the hosted game](https://huifdu.github.io/boo-word/dist/). No sign-in or install is required. Use the map to visit Santa's workshop, the Magic Castle, and the Star Tower. Try a wrong answer to see Boo's hint, then retry and revisit the Mistake Book for a new question that practices the same skill.

After the Kiro CLI spec-driven implementation, Kiro Crew was used for a browser playtest and follow-up changes: a skippable pixel-art opening drawn in code, and clearer hints and Chinese vocabulary support layered into the existing question flow. The playtest exercised a wrong answer and retry, fresh practice and reload persistence, all 18 campaign questions, and the final Tower Door. The original game and artwork predate this Kiro pass and were made with Codex and ChatGPT ImageGen.
