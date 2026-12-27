"""Render the public pages from their shared layout and page bodies."""
from html import escape
from sections import inline_data, roster, index_article
from hashlib import sha256
import json
import re
import shutil
import subprocess
from math import cos, pi
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "content"
OUT = ROOT / "_site"
PAGES = {
    "index": ("首页", "", "同赴白星，并肩归航。认识红色太阳，探索舰队与白星战史。"),
    "corporation": ("红色太阳", "CORPORATION PROFILE", "认出我们的星徽，翻开红色太阳一路航行留下的公开战史。"),
    "branch": ("白虹贯日", "AFFILIATED CORPORATION", "红色太阳分团的白星档案。查看集团成绩、代表性对局和完整战报。"),
    "empire": ("神圣群星帝国", "HOLY STELLAR EMPIRE", "2026 年 6 月 25 日，天津八开拓者创立了神圣群星帝国。次月，帝国迎来了第一场有记录的白星。"),
    "little": ("小红色太阳", "LITTLE RED SUN", "2021 年下半年，TaoTao 创办了小红色太阳。这是我们最早的小团。"),
    "event": ("红色太阳·红活团", "RED STAR EVENTS", "2026 年 8 月 17 日，斩锋和乌拉尔军区（EF-2 的一个小号）共同创立了红活团，方便大家一起参加红星活动，简称「红活」。"),
    "fleet": ("舰队图鉴", "FLEET HANGAR", "从 1 级到 7 级，查看三种舰船的外形、升级费用和各项性能。"),
    "guide": ("白星入门", "WHITE STAR FIELD GUIDE", "跟随一份圣物，从小行星带出发，最终穿过星门。"),
    "archive": ("白星战报", "WHITE STAR ARCHIVE", "选择集团，按月份、对手或战果查找白星记录。"),
    "history": ("集团简史","CORPORATION HISTORY","从创团时的几位舰长，到主团与分团并肩航行。以下记事据团内成员回忆整理。"),
    "notices": ("集团公告", "BULLETIN", "游戏更新、白星出战安排与团内通知。"),
    "memories": ("老版本回忆", "FROM THE ALBUM", "还记得以前的白星吗？点开照片，看看那时的舰队和星门。"),
    "journal": ("团刊","CORPORATION JOURNAL","红色太阳成员写下的游戏随笔与观察。"),
    "first-red-star": ("第一次红活的回顾与复盘", "RED STAR · 54", "从 150 万分的目标到半小时抄一次记录，移民者回顾红色太阳第一次参加红星活动的经历。"),
    "red-star-56": ("第 56 季红活记录", "RED STAR · 56", "19 个账号，205 次出战，2,429,454 分。查看各账号的积分占比、总次数及分级明细。"),
    "review-2026": ("回顾 2026", "YEAR IN REVIEW", "从年初的 8 级到年底的 12 级，回看红色太阳与白虹贯日的白星、红活和量子星。"),
    "ice-planet": ("量子星的冰行星", "QUANTUM STAR", "冰行星的 80 个神器槽位怎么分？提前商量预留数量，最后 40 分钟开放剩余空位。"),
    "ideology": ("论 Hades’ Star 的意识形态","ESSAY","团刊 · 玩家随笔"),
    "members": ("贡献成员","CREW ARCHIVE","特别鸣谢每一位曾让集团向前航行的成员。点击名字，打开个人档案。"),
    "member": ("成员档案","CREW PROFILE","红色太阳集团贡献成员档案"),
    "join": ("加入集团", "JOIN RED SUN", "在 Hades’ Star 中找到红色太阳，与舰队同赴下一场白星。"),
}
PROFILES = {
    "branch": ("白虹的航迹", "白虹贯日是红色太阳的分团。公开战史从 2026 年 7 月 1 日开始，那天分团以 19 比 12 战胜「红日初升，其道大光」。"),
    "little": ("最早的小团", "小红色太阳成立得早，公开战报却要从 2024 年翻起。那年 1 月，我们第一次在记录里见到它，对手是 korea。到了 8 月，小团又遇上了逐光起航。2026 年 9 月，TaoTao 收回了小红色太阳。"),
    "empire": ("从首胜到四连胜", "首战对阵新星工程分团，帝国以 19 比 0 拿下了开门红。下一场却以 2 比 29 负于 Ainz ooal gown。接下来，帝国从对阵青鸾殿的那一场开始，一连赢了四场，直到与共联·世界打成平局。"),
    "event": ("红活之外的六连胜", "成立六天后，红活团就在白星里以 35 比 3 战胜烽烟与黎明。到 9 月 19 日，六战全胜，累计带回 197 份圣物，对手合计带回 22 份。能打出这么大的分差，离不开 EF-2 和他众多小号的鼎力支持。"),
}

def navigation(current):
    def link(slug, label=None):
        active = ' aria-current="page"' if slug == current else ''
        return f'<a href="{slug}.html"{active}><span>{label or PAGES[slug][0]}</span></a>'
    def menu(title, keys):
        active = ' class="active"' if current in keys else ''
        items = ''.join(link(k, "红色太阳" if k == "corporation" else None) for k in keys)
        return f'<details{active}><summary><span>{title}</span></summary><div>{items}</div></details>'
    return ''.join([link("index"), menu("集团档案", ["corporation", *PROFILES]),
                    link("fleet"), link("guide"), link("archive"),
                    menu("团内故事", ["notices", "history", "journal", "memories", "members"])])

def body(key):
    if key not in PROFILES:
        return read("home" if key == "index" else key)
    title, story = PROFILES[key]
    name, english, _ = PAGES[key]
    return (read("branch").replace("@@CORP@@", key).replace("@@GROUP@@", name)
            .replace("@@PROFILE_TITLE@@", title).replace("@@PROFILE_STORY@@", story)
            .replace("@@PROFILE_TAG@@", "WHITE RAINBOW" if key == "branch" else english))

SHIPS = [
    ("battleship", "战列舰", "护航", "细长中脊与向两侧展开的尾翼", "沿舰身中央的两道长槽一直延伸至宽尾，两侧护板向外展开。它是三艘船里最长的一艘。", "对方舰船逼近运输航线时，战列舰可以掩护装载点。队友需要知道你能守住哪一段航程，以及何时必须离开。", "保护运输航线", "i-ship"),
    ("miner", "采矿舰", "采集", "双叉舰首与深色圆舱", "从深色圆舱往前看，两侧是分开的叉形结构，中间由一块短桥连接。舰体短而紧凑，两条叉臂之间留有明显缺口。", "采矿舰从小行星带收集氢，再把氢送往行星，加快圣物生成。哪颗行星能持续收到补给，会影响运输舰的下一站。", "把氢送往行星", "i-mine"),
    ("transport", "运输舰", "回收", "狭长框架与深色长舱", "两道外侧框架环绕深色长舱，末端嵌着一块浅蓝圆盘。侧舷内收，俯视轮廓近似一个窄长方框。", "运输舰必须在行星上完成装载，再经星门跃出白星。给它留出返航时间，船舱里的圣物才能计入集团比分。", "带着圣物跃出", "i-cargo"),
]
def read(name):
    if name in ARTICLES or name == "journal":
        folder = SRC / "journal"
    elif name in {"layout", "hero", "join-band", "archive-table"}:
        folder = SRC / "shared"
    elif name in {"corporation", "branch"}:
        folder = SRC / "groups"
    else:
        folder = SRC
    return (folder / (name + ".html")).read_text()

def link_to_match(record):
    return "archive.html?" + escape(urlencode({"match": record[0], "opponent": record[1]}), quote=True)

def card(ship):
    key, name, role, _, _, _, task, _ = ship
    return f'''<a class="ship-card" href="fleet.html#{key}"><div class="ship-stage"><img loading="lazy" src="assets/{key}-restored.webp" alt="{name}高清舰影"></div><div class="card-copy"><small>{key.upper()}</small><h3>{name}</h3><p>{task}</p></div><span class="card-open" aria-hidden="true"></span></a>'''

# Seven values per attribute, from level 1 to 7. Preserve the precision of in-game rates.
COSTS = {
    "transport": ([250,1000,5000,100000,200000,800000,2000000],
                  [0,2000,60000,300000,1000000,7000000,31500000], "2 分钟"),
    "miner": ([400,800,8000,100000,200000,800000,2000000],
              [0,2000,50000,250000,800000,6000000,24000000], "1 分钟"),
    "battleship": ([500,1000,10000,100000,400000,1000000,2000000],
                   [0,2000,140000,400000,1500000,8000000,28000000], "5 分钟"),
}
SPEEDS = {"transport": [60,24,74,19], "miner": [120,24,74,19], "battleship": [66,25,78,20]}
ATTRIBUTES = {
    "transport": [
        ("基础货物栏位", [1,2,3,4,6,18,60]),
        ("氢气用量 / 100 天文单位", [2,3.6,5.2,6.8,10,24,50]),
    ],
    "miner": [
        ("采矿星区", [1,2,3,4,5,6,7]),
        ("基础氢气容量", [20,200,400,800,1200,1600,2000]),
        ("采矿速度", "7.5 15.0 24.0 48.0 120.0 162.2 187.5".split()),
        ("采矿速度（白星）", "20.0 24.0 30.0 40.0 50.0 54.5 60.0".split()),
        ("采矿速度（红星）", "6.0 7.5 12.0 24.0 60.0 80.0 92.3".split()),
    ],
    "battleship": [
        ("新增模组槽位", ["+ 武器、+ 护盾","+ 战斗","+ 无人机","+ 战斗","+ 战斗","+ 战斗","+ 无人机"]),
        ("船体强度", [4200,5000,6000,7000,8000,9000,10000]),
        ("维修速度", [1.75,2.085,2.5,2.915,3.335,3.75,4.165]),
        ("每日蓝星奖励", [5000,20000,80000,140000,200000,500000,600000]),
    ],
}

def compare_levels(key, label):
    build, upgrade, minutes = COSTS[key]
    attributes = [("生产成本", build), ("升级费用", upgrade),
                  ("升级时间", ["—", minutes, "1 天", "3 天", "7 天", "10 天", "10 天"])] + ATTRIBUTES[key]
    headings = ''.join(f'<th scope="col">{i} 级</th>' for i in range(1,8))
    rows = []
    for title, values in attributes:
        assert len(values) == 7
        cells = ''.join(f'<td>{v:,}</td>' if isinstance(v, int) else f'<td>{escape(str(v))}</td>' for v in values)
        rows.append(f'<tr><th scope="row">{title}</th>{cells}</tr>')
    return f'''<details class="hull-compare"><summary>对比各级参数</summary>
    <div class="compare-scroll" role="region" tabindex="0" aria-label="{label}七级参数对照表">
    <table><thead><tr><th scope="col">{label}</th>{headings}</tr></thead>
    <tbody>{''.join(rows)}</tbody></table></div></details>'''

def hull_series(key, name):
    label = "战斗舰" if key == "battleship" else name
    cards = []
    for level in range(1,8):
        cards.append(f'<button type="button" class="hull-slot" data-level="{level}" aria-label="查看{label} {level} 级参数"><img loading="lazy" src="assets/{key}-lv{level}.png" alt="{label} {level} 级"><span>LV. {level:02}</span></button>')
    speeds = ''.join(f'<span>{star}<b>{v}</b></span>' for star,v in zip(("黄星","红星","白星","蓝星"), SPEEDS[key]))
    return f'''<section class="hull-series" data-series="{key}" data-label="{label}">
    <div class="hull-heading"><h3>{label} · 1–7 级</h3><small>点击查看大图与参数</small></div>
    <div class="hull-grid">{''.join(cards)}</div>
    <div class="hull-speed"><strong>最高速度 <small>天文单位</small></strong>{speeds}</div>
    {compare_levels(key, label)}</section>'''

def entry(ship):
    key, name, role, shape, description, job, _, icon = ship
    return f'''<article id="{key}" class="ship-entry"><div class="ship-view" data-ship="{key}" data-name="{name}"><div class="display-strip"><span>{key.upper()}</span><a href="assets/{key}-restored.webp" target="_blank" rel="noopener" aria-label="打开{name}完整高清图">查看完整高清图</a></div><div class="ship-stage"><img loading="lazy" src="assets/{key}-restored.webp" alt="{name}高清舰影"></div></div>
    <div class="ship-story"><div class="kicker"><i></i>{key.upper()}</div><h2>{name}</h2><p class="ship-role"><svg class="icon"><use href="#{icon}"/></svg>{role}</p><h3>{shape}</h3><p>{description}</p><h3>白星任务</h3><p>{job}</p></div>{hull_series(key, name)}</article>'''

def recent(record):
    date, opponent, own, rival = record[:4]
    status = "平局" if own == rival else "胜利" if own > rival else "失利"
    elo, delta = record[4:6]
    rating = f"对手 Elo {elo:,} · 我方 Elo {delta:+d}" if elo is not None else "暂无 Wiki 评分"
    tone = "win" if own > rival else "loss"
    return f'''<a class="recent-row" href="{link_to_match(record)}"><time>{date.replace("-", ".")}</time><strong>{escape(opponent)}<small class="match-rating">{rating}</small></strong><b>{own} : {rival}</b><span class="outcome {tone}">{status}</span></a>'''

def levels(corp, first, second):
    return f'<div class="levels"><b>集团 {corp} 级</b><span>旗舰 1 <b>{first} 级</b></span><span>旗舰 2 <b>{second} 级</b></span></div>'

GROUP_LEVELS = {
    "corporation": (12, 7, 5),
    "branch": (10, 5, 4),
    "little": (3, 2, 2),
    "empire": (7, 3, 2),
    "event": (7, 3, 2),
}

def mast(key, title, english, description):
    level = levels(*GROUP_LEVELS[key]) if key in GROUP_LEVELS else ""
    return f'''<section class="page-mast mast-{key}"><div class="wrap"><a class="breadcrumb" href="index.html">首页</a><span class="crumb-current"> / {title}</span><div class="kicker"><i></i>{english}</div><h1>{title}</h1>{level}<p>{description}</p></div></section>'''

ARTICLES = {"first-red-star", "red-star-56", "ideology", "review-2026", "ice-planet"}

def typeset(content):
    """Use local Computer Modern outlines when available, retaining accessible MathML."""
    equations = []
    def convert(match):
        tex = match.group(1).strip()
        equations.append(match.group())
        result = subprocess.run(
            ["pandoc", "-f", "markdown", "-t", "html5", "--mathml", "--wrap=none", "--fail-if-warnings"],
            input="$$" + tex + "$$", encoding="utf-8", stdout=subprocess.PIPE, check=True,
        ).stdout.strip().removeprefix("<p>").removesuffix("</p>")
        if not result.startswith("<math ") or not result.endswith("</math>"):
            raise ValueError("Invalid display formula in template")
        stem = 'display-' + sha256(tex.encode()).hexdigest()[:16]
        art = ROOT / 'assets' / 'art' / (stem + '.svg')
        if art.is_file():
            svg = art.read_text().replace(stem, stem + '-' + str(len(equations)))
            return '<div class="formula typeset">' + svg + '<div class="math-reader">' + result + '</div></div>'
        return '<div class="formula">' + result + '</div>'

    page = re.sub(r"\\\[(.*?)\\\]", convert, content, flags=re.S)
    return page.replace("@@TEX_SOURCE@@", escape("\n".join(equations)))

def activity(t):
    def peak(x):
        return max(0, cos(pi*x/6))**4
    return .10 + .90*peak(t-7) + .55*peak(t-1.5)

def activity_plot():
    # Each month label sits at the center of its interval.
    def point(t):
        return f"{50 + (t-.5)*48:.2f},{228 - 180*activity(t):.2f}"
    path = "M" + " L".join(point(.5+i/20) for i in range(241))
    ticks = "".join(f'<text x="{74+48*i}" y="254">{i+1}</text>' for i in range(12))
    grid = "".join(f'<path d="M50 {y}h576" stroke="#c0c5bf" stroke-dasharray="4 5"/>'
                   f'<text x="27" y="{y+5}">{value}</text>'
                   for y, value in [(48,"1"), (138,"0.5"), (228,"0")])
    return f'''<svg class="activity-plot" role="img" viewBox="0 0 646 271" aria-labelledby="plot-title plot-desc">
<title id="plot-title">主团一年中的相对活跃度</title>
<desc id="plot-desc">横轴为一月至十二月。寒假峰值为 0.65，暑假七月达到 1，低谷仍有 0.10。</desc>
<defs><linearGradient id="sun-fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b75e30" stop-opacity=".32"/><stop offset="1" stop-color="#b75e30" stop-opacity=".025"/></linearGradient></defs>
<g fill="#505c62" text-anchor="middle">{grid}{ticks}</g>
<path d="{path} L626 228 H50 Z" fill="url(#sun-fade)"/>
<path d="{path}" fill="none" stroke="#992f1b" stroke-width="3.5" stroke-linejoin="round"/>
<g fill="#992f1b" stroke="#f4f1e9" stroke-width="3"><circle cx="98" cy="111" r="6.5"/><circle cx="362" cy="48" r="6.5"/></g>
<g fill="#772511" font-weight="700"><text x="61" y="88">寒假 · 0.65</text><text x="362" y="27" text-anchor="middle">暑假 · 1</text></g></svg>'''


def copy_static():
    # Keep the original public URLs even though the source files are grouped.
    OUT.mkdir(exist_ok=True)
    for folder, pattern in (("scripts", "*.js"), ("styles", "*.css")):
        for source in (ROOT / folder).glob(pattern):
            shutil.copyfile(source, OUT / source.name)
    for path in ("data/members.json", "data/records.js", "content/constellation.html"):
        shutil.copyfile(ROOT / path, OUT / Path(path).name)
    (OUT / "assets").mkdir(exist_ok=True)
    names = set()
    for source in (ROOT / "assets").glob("*/*"):
        if source.name in names:
            raise ValueError(f"Duplicate asset name: {source.name}")
        names.add(source.name)
        shutil.copyfile(source, OUT / "assets" / source.name)
    (OUT / "tests").mkdir(exist_ok=True)
    shutil.copyfile(ROOT / "tests/layout.html", OUT / "tests/layout.html")


def main():
    copy_static()
    layout = read("layout").replace('<script defer src="members.js?v=11"></script>', '')
    people = json.loads((OUT / "members.json").read_text())
    articles = {}
    # Render articles before their index so search includes generated tables and charts.
    versions = {name: sha256((OUT / name).read_bytes()).hexdigest()[:12]
                for name in ("style.css", "theme.css", "roster.css", "members.js", "app.js", "interface.js", "journal.css", "visual.css", "records.js", "reading.js")}
    records_text = (OUT / "records.js").read_text().splitlines()[0]
    records = json.loads(records_text.removeprefix("const matches = ").removesuffix(";"))
    for key in sorted(PAGES, key=lambda k: k == "journal"):
        name, english, description = PAGES[key]
        current = "journal" if key in ARTICLES else "members" if key == "member" else key
        title = ("红色太阳 RED SUN" if key == "index" else name + " · 红色太阳") + " | Hades’ Star"
        values = {
            "TITLE": title, "DESCRIPTION": description, "PAGE": key, "FILE": "" if key == "index" else key+".html",
            "NAV": navigation(current), "JOINCURRENT": 'aria-current="page"' if key == "join" else "",
            "PRELOAD": '<link rel="preload" as="image" href="assets/hs-red-planet.webp">' if key == "index" else "",
            "CONTENT": body(key),
            "PAGE_HERO": mast(key,name,english,description), "HERO":read("hero"), "JOIN_BAND":read("join-band"),
            "MAIN_LEVEL":levels(*GROUP_LEVELS["corporation"]), "BRANCH_LEVEL":levels(*GROUP_LEVELS["branch"]),
            "SHIP_CARDS": '<div class="ship-cards">' + "".join(map(card,SHIPS)) + "</div>",
            "SHIP_ENTRIES": "".join(map(entry,SHIPS)), "RECENT":"".join(map(recent, records[:3])),
            "ARCHIVE_TABLE":read("archive-table").replace("<h2>白星战报</h2>", "<h2>战报检索</h2>"),
        }
        if key == "notices":
            values["CONTENT"] = typeset(values["CONTENT"])
        if key in ARTICLES:
            bodytext=typeset(values["CONTENT"])
            old_header=re.search(r'<header>(.*?)</header>',bodytext,flags=re.S)[1]
            date=re.search(r'<p class="event-date">(.*?)</p>',old_header,flags=re.S)[1]
            bodytext=re.sub(r'<a class="underlink" href="journal.html">返回团刊</a>\s*<header>.*?</header>', '',bodytext,count=1,flags=re.S)
            values["CONTENT"]=mast(key,name,english,date).replace('href="index.html">首页','href="journal.html">返回团刊')+bodytext
        if key == "red-star-56":
            from red_stars import red_star_charts
            values.update(red_star_charts())
        if key == "review-2026":
            values["CONTENT"] = values["CONTENT"].replace("@@ACTIVITY_PLOT@@", activity_plot())
        html = layout
        if key == 'members':
            values.update(roster(people))
        if key == 'member':
            values['CONTENT'] += inline_data('crew-data', people)
        if key in ('members', 'member'):
            html = html.replace('</head>', '<script defer src="members.js?v=1"></script></head>')
        if key in ('journal', 'memories'):
            html = html.replace('</head>', '<script defer src="reading.js?v=1"></script></head>')
        if key == 'journal':
            values['CONTENT'] += inline_data('journal-index', articles)
        if key == "journal" or key in ARTICLES:
            html = html.replace("</head>", '<link rel="stylesheet" href="journal.css?v=4">\n</head>')
        for placeholder, value in values.items():
            html = html.replace("@@"+placeholder+"@@", value)
        if key in ("fleet", "guide"):
            html = html.replace("</head>", '<link rel="stylesheet" href="hangar.css">\n</head>')
        if key in ("member", "members"):
            html = html.replace("</head>", '<link rel="stylesheet" href="roster.css?v=1">\n</head>')
        html = html.replace("</head>", '<link rel="stylesheet" href="visual.css?v=1">\n</head>')
        for filename, version in versions.items():
            html = re.sub(re.escape(filename) + r'\?v=[a-z0-9]+', f'{filename}?v={version}', html)
        if key == "fleet":
            html = html.replace('href="hangar.css"', 'href="hangar.css?v=4"')
        if "@@" in html:
            raise ValueError(f"Unresolved content in {key}")
        if key in ARTICLES:
            articles[key + '.html'] = index_article(html)
        (OUT / (key+".html")).write_text(html)
if __name__ == "__main__":
    main()
