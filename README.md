# 红色太阳 · RED SUN

这里是《Hades’ Star》玩家集团 **红色太阳** 和分团 **白虹贯日** 的网站仓库。我们把每一场白星的比分记在战报里，也把比分讲不完的故事写进团刊。

**[进入官网](https://hongsetaiyang99.github.io/)**　·　[加入集团](https://hongsetaiyang99.github.io/join.html)　·　[集团简史](https://hongsetaiyang99.github.io/history.html)　·　[贡献成员](https://hongsetaiyang99.github.io/members.html)

## 改网站，先看这里

| 想做什么 | 直接打开 |
| :--- | :--- |
| 写团史、补时间线 | [集团简史](content/history.html) |
| 添加成员、更改简介或小号 | [成员名单](data/members.json) · [填写示例和团史链接](data/README.md) |
| 发团刊、改文章 | [文章文件夹](content/journal/) · [团刊目录](content/journal/journal.html) |
| 改首页、集团档案和等级 | [首页](content/home.html) · [主团与分团模板](content/groups/) · [等级和分团故事](tools/render.py) |
| 换舰船图片、改图鉴 | [各级舰船](assets/ships/) · [高清图](assets/art/) · [图鉴](content/fleet.html) · [参数表](tools/render.py) |
| 查白星战报和同步情况 | [比分与 Elo](data/records.js) · [自动同步记录](https://github.com/hongsetaiyang99/hongsetaiyang99.github.io/actions/workflows/results.yml) |
| 调整首页粒子、导航和配色 | [粒子星图](content/constellation.html) · [公共布局](content/shared/layout.html) · [导航逻辑](scripts/app.js) · [全站样式](styles/style.css) |

### 每个文件夹放什么

| 目录 | 用途 |
| :--- | :--- |
| [content/](content/) | 网页正文。分团档案在 [groups](content/groups/)，团刊在 [journal](content/journal/)，各页共用的页头、页脚和战报表在 [shared](content/shared/) |
| [data/](data/) | 成员资料、填写指南和自动更新的战报 |
| [assets/](assets/) | [舰船等级图](assets/ships/)、[集团标志与插画](assets/art/)、[字体及授权](assets/fonts/) |
| [styles/](styles/) | 全站、舰队图鉴和团刊的 CSS 样式 |
| [scripts/](scripts/) | 浏览器里的交互，包括菜单、成员搜索、战报筛选和舰船大图 |
| [tools/](tools/) | [网页生成器](tools/render.py) 和 [战报同步程序](tools/sync-results.cjs) |
| [tests/](tests/) | 战报数据测试和手机布局检查 |
| [.github/workflows/](.github/workflows/) | [网站发布](.github/workflows/pages.yml) 和 [战报定时同步](.github/workflows/results.yml) |

改完正文或资料，提交到 `main` 即可。[查看发布进度](https://github.com/hongsetaiyang99/hongsetaiyang99.github.io/actions/workflows/pages.yml)。网页成品在发布时生成，原有页面网址不变。

## 原画与授权

[《Hades’ Star》概念与宣传原画](https://gabrielbjorkstiernstrom.artstation.com/projects/AK3m5)由 **Gabriel Björk Stiernström** 创作，**John Kanaan** 担任美术指导。[查看 18 幅原画的使用范围和页面对照表](assets/ART-LICENSE.md)。原画保留所有权利，本站不另行授予图片使用许可。

## 从这里开始

| 想了解什么 | 去哪里看 |
| --- | --- |
| 主团与分团的战绩和等级 | [红色太阳](https://hongsetaiyang99.github.io/corporation.html) · [白虹贯日](https://hongsetaiyang99.github.io/branch.html) |
| 圣物怎样从行星运回集团 | [白星入门](https://hongsetaiyang99.github.io/guide.html) |
| 舰船从 1 级到 7 级的外形、成本和性能 | [舰队图鉴](https://hongsetaiyang99.github.io/fleet.html) |
| 更多集团档案 | [小红色太阳](https://hongsetaiyang99.github.io/little.html) · [神圣群星帝国](https://hongsetaiyang99.github.io/empire.html) · [红色太阳·红活团](https://hongsetaiyang99.github.io/event.html) |
| 对手、比分和 Elo 变化 | [白星战报](https://hongsetaiyang99.github.io/archive.html) |
| 团员自己的故事和讨论 | [团刊](https://hongsetaiyang99.github.io/journal.html) |

### 2026 年 12 月团刊

- [回顾 2026](https://hongsetaiyang99.github.io/review-2026.html)　从年初的 8 级到年底的 12 级，还有一条随寒暑假起伏的曲线。
- [量子星的冰行星](https://hongsetaiyang99.github.io/ice-planet.html)　80 个神器槽位怎么分，什么时候开放余位？

## 本地预览与维护

在仓库根目录运行以下命令。生成网页需要 Python 3.9 或更高版本和 Pandoc 3，战报测试使用 Node.js 20 或更高版本。

```sh
python3 tools/render.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory _site
```

打开 [本地首页](http://localhost:8000/) 或 [手机布局检查](http://localhost:8000/tests/layout.html)。修改后重新运行生成命令。`_site/` 只放生成结果，不需要提交。

### 新增团刊文章

1. 在 [content/journal/](content/journal/) 新建正文文件，可参考 [回顾 2026](content/journal/review-2026.html)。
2. 在 [tools/render.py](tools/render.py) 的 `PAGES` 和 `ARTICLES` 里登记文件名，省略 `.html`。
3. 在 [团刊目录](content/journal/journal.html) 加上文章链接。链接沿用发布后的文件名，例如 `review-2026.html`。

### 在团刊里写 LaTeX

把独立公式写在正文模板的段落之间，用 `\[` 和 `\]` 包起来。下面两行取自《回顾 2026》。

```latex
\[P(x)=\left[\max\left(0,\cos\frac{\pi x}{6}\right)\right]^4\]
\[A(t)=0.10+0.90P(t-7)+0.55P(t-1.5)\]
```

生成脚本用 Pandoc 保留可访问的 MathML。站内现有公式还附带 Computer Modern 矢量排版，电脑和手机都能离线显示。修改公式后，先确认源码可信，再在装有 pdfLaTeX 和 PyMuPDF 的本机运行 `python3 tools/formula_art.py`，将生成的 `assets/art/display-*.svg` 文件一同提交。没有对应矢量图时，页面会直接显示 MathML。[年终回顾的示意图](https://hongsetaiyang99.github.io/review-2026.html#activity) 由脚本里的 `activity` 函数绘制。修改模型时，记得同步更新公式、曲线和标注。

## 战报从哪里来

[TSL](https://ws.tsl.rocks/) 提供比分、常规和竞技评分、白星加成。[Hades’ Star Wiki](https://hadesstar.wiki/) 提供集团及对手 Elo 和单场变化。TSL 和 Wiki 的 Elo 初始分分别为 1,200 和 1,500。两个来源收录时间可能不同，新比分有时会先于 Elo 出现。

[同步任务](.github/workflows/results.yml) 按每五分钟一次的计划检查数据，有变化时更新 [data/records.js](data/records.js) 并发布网站。实际时间取决于任务排队和数据源。首页、五个集团档案和战报页在前台显示时每分钟检查一次更新。团刊文章保留撰稿时的数字。

维护同步逻辑时，用 Node.js 运行 `node --test tests/scores.test.cjs`。
