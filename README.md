# 红色太阳 · RED SUN

这里是《Hades’ Star》玩家集团 **红色太阳** 和分团 **白虹贯日** 的网站仓库。我们把每一场白星的比分记在战报里，也把比分讲不完的故事写进团刊。

**[进入官网](https://hongsetaiyang99.github.io/)**　·　[加入集团](https://hongsetaiyang99.github.io/join.html)　·　[集团简史](https://hongsetaiyang99.github.io/history.html)　·　[贡献成员](https://hongsetaiyang99.github.io/members.html)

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

## 本地预览

仓库根目录的 HTML 已经生成。下载仓库后，在根目录运行以下命令，用浏览器打开 [本地首页](http://localhost:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## 修改与发布

正文在 [src](src) 目录，共用页头、导航和页脚在 [src/layout.html](src/layout.html)。直接改根目录的生成页面，下次运行脚本时改动会被覆盖。

| 修改内容 | 对应文件 |
| --- | --- |
| 简史时间线 | [src/history.html](src/history.html) |
| 团刊目录和文章 | [src/journal.html](src/journal.html) · [年终回顾示例](src/review-2026.html) |
| 成员档案 | [members.json](members.json) · [维护说明](MEMBERS.md) |
| 首页星图 | [constellation.html](constellation.html) |
| 舰船参数与页面清单 | [render.py](render.py) |
| 通用样式、团刊样式 | [style.css](style.css) · [journal.css](journal.css) |

新增团刊文章时，在 `src` 下新建正文文件，把文件名去掉扩展名后加入 `render.py` 的 `PAGES` 和 `ARTICLES`，再把文章链接加到 `src/journal.html`。

用 Python 3.9 或更高版本和 Pandoc 3 重新生成页面。提交前检查改动，将模板、关联资源和生成的 HTML 一起提交到 `main`，在 [Actions](https://github.com/hongsetaiyang99/hongsetaiyang99.github.io/actions) 查看 GitHub Pages 部署结果。

```sh
python3 render.py
git status --short
git diff --check
```

### 在团刊里写 LaTeX

把独立公式写在正文模板的段落之间，用 `\[` 和 `\]` 包起来。下面两行取自《回顾 2026》。

```latex
\[P(x)=\left[\max\left(0,\cos\frac{\pi x}{6}\right)\right]^4\]
\[A(t)=0.10+0.90P(t-7)+0.55P(t-1.5)\]
```

生成脚本调用 Pandoc 把公式排成 MathML，读者无需安装 LaTeX。[年终回顾的示意图](https://hongsetaiyang99.github.io/review-2026.html#activity) 由脚本里的 `activity` 函数绘制。修改模型时，记得同步更新公式、曲线和标注。

## 战报从哪里来

[TSL](https://ws.tsl.rocks/) 提供比分、常规和竞技评分、白星加成。[Hades’ Star Wiki](https://hadesstar.wiki/) 提供集团及对手 Elo 和单场变化。TSL 和 Wiki 的 Elo 初始分分别为 1,200 和 1,500。两个来源收录时间可能不同，新比分有时会先于 Elo 出现。

[同步任务](.github/workflows/results.yml) 按每五分钟一次的计划检查数据，有变化时更新 `records.js`。实际时间取决于任务排队和数据源。首页、五个集团档案和战报页在前台显示时每分钟检查一次更新。团刊文章保留撰稿时的数字。

维护同步逻辑时，用 Node.js 运行 `node --test tests/scores.test.cjs`。在本地服务器上打开 [手机布局检查](http://localhost:8000/tests/layout.html) 可以查看不同宽度下的指南、舰船、星图和战报。
