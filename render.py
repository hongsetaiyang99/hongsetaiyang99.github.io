"""Render the public pages from their shared layout and page bodies."""
from html import escape
import json
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = ROOT
PAGES = {
    "index": ("首页", "", "同赴白星，并肩归航。认识红色太阳，探索舰队与白星战史。"),
    "corporation": ("集团档案", "CORPORATION PROFILE", "认出我们的星徽，翻开红色太阳一路航行留下的公开战史。"),
    "branch": ("白虹贯日", "AFFILIATED CORPORATION", "红色太阳分团的白星档案。查看集团成绩、代表性对局和完整战报。"),
    "fleet": ("舰队图鉴", "FLEET HANGAR", "从 1 级到 7 级，对照三种舰船的俯视图，看看舰体如何随等级变化。"),
    "guide": ("白星入门", "WHITE STAR FIELD GUIDE", "跟随一份圣物，从小行星带出发，最终穿过星门。"),
    "archive": ("白星战报", "WHITE STAR ARCHIVE", "按对手、月份或胜负翻查红色太阳的白星记录。"),
    "history": ("集团简史","CORPORATION HISTORY","从创团时的几位舰长，到主团与分团并肩航行。以下记事据团内成员回忆整理。"),
    "journal": ("团刊","CORPORATION JOURNAL","红色太阳成员写下的游戏随笔与观察。"),
    "ideology": ("论 Hades’ Star 的意识形态","ESSAY","团刊 · 玩家随笔"),
    "members": ("贡献成员","CREW ARCHIVE","特别鸣谢每一位曾让集团向前航行的成员。点击名字，打开个人档案。"),
    "member": ("成员档案","CREW PROFILE","红色太阳集团贡献成员档案"),
    "join": ("加入集团", "JOIN RED SUN", "在 Hades’ Star 中找到红色太阳，与舰队同赴下一场白星。"),
}
SHIPS = [
    ("battleship", "战列舰", "护航", "细长中脊与向两侧展开的尾翼", "沿舰身中央的两道长槽一直延伸至宽尾，两侧护板向外展开。从俯视图看，它是三艘船里最长的一艘。", "对方舰船逼近运输航线时，战列舰可以掩护装载点。队友需要知道你能守住哪一段航程，以及何时必须离开。", "保护运输航线", "i-ship"),
    ("miner", "采矿舰", "采集", "双叉舰首与深色圆舱", "从深色圆舱往前看，两侧是分开的叉形结构，中间由一块短桥连接。舰体短而紧凑，两条叉臂之间留有明显缺口。", "采矿舰从小行星带收集氢，再把氢送往行星，加快圣物生成。哪颗行星能持续收到补给，会影响运输舰的下一站。", "把氢送往行星", "i-mine"),
    ("transport", "运输舰", "回收", "狭长框架与深色长舱", "两道外侧框架环绕深色长舱，末端嵌着一块浅蓝圆盘。侧舷内收，俯视轮廓近似一个窄长方框。", "运输舰必须在行星上完成装载，再经星门跃出白星。给它留出返航时间，船舱里的圣物才能计入集团比分。", "带着圣物跃出", "i-cargo"),
]
def read(name):
    return (SRC / (name + ".html")).read_text()

def link_to_match(record):
    return "archive.html?" + escape(urlencode({"match": record[0], "opponent": record[1]}), quote=True)

def card(ship):
    key, name, role, _, _, _, task, _ = ship
    return f'''<a class="ship-card" href="fleet.html#{key}"><div class="ship-stage"><img loading="lazy" src="assets/{key}-restored.webp" alt="{name}高清舰影"></div><div class="card-copy"><small>{key.upper()}</small><h3>{name}</h3><p>{task}</p></div><span class="card-open" aria-hidden="true">＋</span></a>'''

def hull_series(key, name):
    label = "战斗舰" if key == "battleship" else name
    cards = []
    for level in range(1, 8):
        tag = f'<span>LV. {level:02}</span>'
        if key == "transport" and level == 7:
            cards.append(f'<div class="hull-slot pending" aria-label="运输舰 7 级，待补图"><b>待补图</b>{tag}</div>')
        else:
            cards.append(f'<button type="button" class="hull-slot" data-level="{level}" aria-label="放大{label} {level} 级"><img loading="lazy" src="assets/{key}-lv{level}.png" alt="{label} {level} 级">{tag}</button>')
    return f'''<section class="hull-series" data-series="{key}" data-label="{label}">
    <div class="hull-heading"><h3>{label} · 1–7 级</h3><small>点击舰船查看大图</small></div>
    <div class="hull-grid">{''.join(cards)}</div></section>'''

def entry(ship):
    key, name, role, shape, description, job, _, icon = ship
    return f'''<article id="{key}" class="ship-entry"><div class="ship-view" data-ship="{key}" data-name="{name}"><div class="display-strip"><span>{key.upper()}</span><a href="assets/{key}-restored.webp" target="_blank" rel="noopener" aria-label="打开{name}完整高清图">查看完整高清图</a></div><div class="ship-stage"><img loading="lazy" src="assets/{key}-restored.webp" alt="{name}高清舰影"></div><div class="mode-switch" role="group" aria-label="{name}图像版本"><button type="button" data-mode="hd" aria-pressed="true">高清舰影</button><button type="button" data-mode="game" aria-pressed="false">俯视原图</button></div></div>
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

def mast(key, title, english, description):
    level = {"branch": "@@BRANCH_LEVEL@@", "corporation": "@@MAIN_LEVEL@@"}.get(key, "")
    return f'''<section class="page-mast mast-{key}"><div class="wrap"><a class="breadcrumb" href="index.html">首页</a><span class="crumb-current"> / {title}</span><div class="kicker"><i></i>{english}</div><h1>{title}</h1>{level}<p>{description}</p></div></section>'''

def main():
    layout = read("layout")
    records_text = (OUT / "records.js").read_text().splitlines()[0]
    records = json.loads(records_text.removeprefix("const matches = ").removesuffix(";"))
    for key, (name, english, description) in PAGES.items():
        nav = []
        for slug, (label, _, _) in PAGES.items():
            if slug in ("join","member","ideology"):
                continue
            active = ' aria-current="page"' if {"member":"members","ideology":"journal"}.get(key,key) == slug else ""
            nav.append(f'<a href="{slug}.html"{active}>{label}</a>')
        title = ("红色太阳 RED SUN" if key == "index" else name + " · 红色太阳") + " | Hades’ Star"
        values = {
            "TITLE": title, "DESCRIPTION": description, "PAGE": key, "FILE": "" if key == "index" else key+".html",
            "NAV": "".join(nav), "JOINCURRENT": 'aria-current="page"' if key == "join" else "",
            "PRELOAD": '<link rel="preload" as="image" href="assets/battleship-restored.webp">' if key == "index" else "",
            "CONTENT": read("home" if key == "index" else key),
            "PAGE_HERO": mast(key,name,english,description), "HERO":read("hero"), "JOIN_BAND":read("join-band"),
            "MAIN_LEVEL":levels(12,7,5), "BRANCH_LEVEL":levels(10,5,4),
            "SHIP_CARDS": '<div class="ship-cards">' + "".join(map(card,SHIPS)) + "</div>",
            "SHIP_ENTRIES": "".join(map(entry,SHIPS)), "RECENT":"".join(map(recent, records[:3])),
            "ARCHIVE_TABLE":read("archive-table").replace("<h2>白星战报</h2>", "<h2>战报检索</h2>"),
        }
        html = layout
        for placeholder, value in values.items():
            html = html.replace("@@"+placeholder+"@@", value)
        if key in ("fleet", "guide"):
            html = html.replace("</head>", '<link rel="stylesheet" href="hangar.css">\n</head>')
        if "@@" in html:
            raise ValueError(f"Unresolved content in {key}")
        (OUT / (key+".html")).write_text(html)
if __name__ == "__main__":
    main()
