"""Static, bilingual reader for a dated CC BY-SA snapshot of Hades' Star Wiki.
Source title and revision IDs live with the sanitized article HTML in wiki-data.json.gz.
English source text is preserved. Editorial introductions and navigation are separate.
"""
from pathlib import Path
from html import escape as esc, unescape
from urllib.parse import quote
import gzip, json, re, hashlib

ROOT = Path(__file__).parent
DB = json.loads(gzip.decompress((ROOT/'wiki-data.json.gz').read_bytes()))
PAGES = DB['pages']
ZH = json.loads(gzip.decompress((ROOT/'wiki-zh.json.gz').read_bytes()))
assert ZH.keys() == PAGES.keys(), 'English and Chinese wiki snapshots must match'
TOPICS = [
    ('模组与神器','Modules & artifacts'), ('恒星与战场','Stars & combat'),
    ('舰船与空间站','Ships & stations'), ('星系与经济','Economy & exploration'),
    ('冥犬舰队','Cerberus'), ('集团与成长','Corporations & progression'),
    ('版本与社区','Updates & community')
]
# Page ID, topic, display title, reading guide
CAT = """91 0 模组总览 模组按槽位和用途分类。先确认舰种，再查解锁所需的神器与蓝图。
102 0 神器与蓝图 在红星的垂死行星上装载神器，带回研究站研究或分解。查装载时间、吨位和各类蓝图的分布。
2515 0 已移除的模组 有些模组被取消，有些能力并入了新系统。这里保留原有机制、等级表和替代方式。
2624 0 旧版模组全表 从神器需求表查起，按支援、运输、采矿、武器和护盾核对 2023.1 以前的配装。
837 0 武器模组 比较单体与多目标武器的射程、伤害和升温时间，留意不同战场的独立数值。
838 0 护盾模组 同样的吸收量，配上不同的持续时间和恢复方式，能扛住的火力也不同。
839 0 战斗模组 从电磁脉冲到远程炸弹，按名称查生效范围、持续时间和冷却。
2516 0 无人机模组 诱饵、维修、火箭和炮塔各有用途。看等级时也要看部署后能留场多久。
835 0 运输模组 查货仓拓展、货运计算机和调度，也能找到白星专用的圣物无人机。
836 0 采矿模组 比较采矿效率、矿藏富集与创世纪，另有神器强化和氢气火箭的数值。
2891 0 旗舰模组 集团旗舰的专用装备，涵盖武器、机动、无人机和范围技能。
844 0 模组合订本 将六大类模组放在同一页，适合连续查表。各节来自不同页面，更新时间可能不同。
2450 0 小型神器 教程红星里能找到的特殊神器，单独记录其获取和研究方式。
2380 1 白星 两个集团围绕行星争夺圣物。矿船投氢，运输船装载并带回星门，战列舰掩护航线。结算看成功带出的数量。
124 1 恒星类型 从黄星建设到红星、白星、蓝星与量子星，先看各个战场需要达成什么目标。
2375 1 黄星 你的常驻星系。殖民行星、架设空间站，逐步向尚未扫描的扇区扩张。
2378 1 红星 进入倒计时中的星系，清理冥犬，安排运输船在超新星爆发前带走神器。
2386 1 蓝星 战场逐圈收缩。检查安全区、航路和对手位置，争取留到最后。
2111 1 旧白星奖励表 从当时的红星扫描等级和胜负查信用点与氢气奖励，适合核对老战报。
2893 1 白星圣物 译自西班牙语，简述采矿船投氢及运输船收取圣物的过程。
2897 1 红星活动 集团如何参加红星活动，分数从哪里来，榜单如何计算。
2469 1 蓝星赛季榜 早期蓝星赛季的排名记录与统计，包含第 25、26 季。
2431 1 扫描界面提示 汇集恒星扫描时出现的游戏提示，可按战场查阅。
101 2 舰船总览 对照运输船、采矿船、战列舰与集团旗舰的等级、属性和模组槽位。
100 2 空间站 从造船厂到短距扫描仪，查各类空间站的建造与升级需求。
2740 2 旧版舰船档案 保留 2023.1 以前的船体和槽位资料，可与新版舰船总览对照。
944 2 运输船 货物与神器的搬运主力。此页记录早期载重、升级与运输方式。
946 2 采矿船 从小行星采集氢气，查各级采矿船的容量与采集能力。
2466 2 集团旗舰 集团共同建造的白星舰只，记录早期的建造、控制和技能规则。
2357 2 旧版配装方案 玩家按任务整理的配装实例，部分组合涉及已经移除的模组。
379 2 短距扫描仪布局 用不同的建造顺序覆盖相邻扇区，比较扫描范围和开图成本。
83 3 行星 查各类行星的升级需求、资源上限与殖民费用。
99 3 资源 信用点和氢气分别花在哪里，又能从哪些活动中获得。
1031 3 扇区 星图由六边形扇区组成。查扫描、扇区位置与探索顺序。
579 3 垂死行星 无法殖民的行星。按所在星系查看行星等级和可带走的物资。
2440 3 小行星带 采矿船获取氢气的地点，另见富矿小行星。
2490 3 富矿小行星 红星中的特殊矿点，采集前先判断航程和剩余时间。
2057 3 旧版养矿法 老玩家如何通过留矿与富集维持氢气产量，供回顾旧经济系统。
223 3 奖励货物 行星和贸易站会生成特殊货物，送达后可获得额外奖励。
2282 3 水晶 水晶的用途、获取方式与加速功能。
2491 3 行星名称 按行星种类整理的命名资料，方便找回记忆里的星球。
126 4 冥犬舰船总览 按敌舰名称查看走位、武器、护盾与应对方式，包括航母和冥犬基地。
2406 4 行星驻军 先查行星类型和扇区，再看开图时可能遇到的敌舰编队。
973 4 哨兵 火力与船体强度并不成正比。留意它与守卫舰的相对位置。
974 4 守卫 常与哨兵同处一个扇区，较厚的船体容易吸走火力。
975 4 拦截舰 进入扇区前先看触发条件，避免把追兵引向运输船。
976 4 巨像 持续照射会让激光伤害越来越高，交战前注意护盾和脱离路线。
977 4 歼星舰 优先确认它要驶向哪颗行星，以及抵达后还剩多少拦截时间。
978 4 凤凰 区域护盾能保护周边敌舰，进场前要一起估算护盾与护航舰的火力。
2426 4 九头蛇 击毁后还会分裂。安排火力时要给后续的小型船体留出时间。
2429 4 幽灵 成群跃入星系的高速敌舰，留意离它们最近的友方船只。
2444 4 轰炸舰 在远处就能形成威胁，先确认火箭的来向与覆盖范围。
2445 4 风暴 沿扇区环行并发射远程弹药。查它的航迹与射击方式。
2446 4 冥犬基地 黄星探索途中遇到的固定据点，收录各级基地和驻防资料。
651 5 集团 加入、创建和管理集团，以及一起参加集团活动的方式。
1035 5 集团职级 不同职级对应哪些管理权限，谁可以邀请、晋升和组织行动。
551 5 集团协作 玩家写给新成员的经验，谈分工、沟通和团队习惯。
288 5 玩家等级 查看经验等级、帝国实力和集团实力等指标分别如何计算。
1354 5 任务目标 按要求核对任务条件与完成奖励，包含旧版任务资料。
179 5 荣誉徽章 个人档案上的特殊标记，按徽章核对取得条件。
309 5 成就 早期成就及各阶段的达成条件与奖励。
2929 5 全能徽章 依照年度清单逐项核对徽章的完成条件。
2513 6 暗星云更新 2023.1 前后的分界。对照红星、暗红星、蓝星与白星的规则变化。
2597 6 暗星云过渡期资料 更新准备期的工作稿，新旧数值并存，部分条目尚未写完。
2 6 百科首页与更新记录 保留原站入口、游戏简介和首页收录的更新说明。
131 6 游玩技巧 社区玩家整理的起步与运营经验，部分建议沿用早期规则。
1575 6 玩家术语 聊天和攻略里常用的英文缩写及其含义。
2368 6 玩法索引 早期按模组分类编排的简短目录。
1071 6 其他语言资料 原站整理的多语言入口及翻译说明。
947 6 玩家建议 社区提出的舰船、模组与玩法设想，未必在游戏中实现。
2903 6 橙星构想 玩家虚构的恒星与玩法设定，属于同人创作。"""
META = {k:(int(g),zh,desc) for k,g,zh,desc in (s.split(' ',3) for s in CAT.splitlines())}
TERMS = {name.lower():zh for name,zh,*_ in json.loads((ROOT/'guide-data.json').read_text())['modules']}
TERMS.update({p['title'].lower():META[k][1] for k,p in PAGES.items() if k in META and META[k][0]==4})
TERMS.update(dict(line.lower().split('|') for line in """Time Warp|时间扭曲
Remote Repair|远程维修
Unity|团结
Sanctuary|庇护所
Impulse|冲刺
Alpha Rocket|阿尔法火箭
Salvage|回收
Suppress|压制
Alpha Drone|阿尔法无人机
Shipment Autopilot|自动货运
Trade Boost|贸易加成
Offload|卸货
Shipment Beam|货物传送
Entrust|委托
Recall|召回
Mining Autopilot|自动采矿
Hydrogen Bay Extension|氢气舱扩展
Mining Drone|采矿无人机
Mining Unity|联合采矿
Delta Shield|德尔塔护盾
Area Shield|区域护盾
Passive Shield|被动护盾
Weak Battery|弱型火炮
Orbs|球体
Blue Crystals|蓝色水晶
Tetrahedrons|四面体
Blueprints per Artifact|单件神器蓝图数
Blueprint Distribution|蓝图分布
Broad Information|基本信息
Comprehensive Overview|等级总表
Artifact Requirement Table|神器需求表
Module Overview|模组概览
Removed Trade Modules|已移除的贸易模组
Removed Support Modules|已移除的支援模组
Removed Mining Modules|已移除的采矿模组
Removed Shield Modules|已移除的护盾模组
Support|支援
Trade|贸易
Mining|采矿
Combat|战斗
Weapon|武器
Shield|护盾
Drone|无人机
Transport|运输船
Miner|采矿船
Battleship|战列舰
Corporation Flagship|集团旗舰
Flagship Modules|旗舰模组
Red Stars|红星
Blue Stars|蓝星
Yellow Stars|黄星
White Stars|白星
Dark Red Stars|暗红星
Quantum Stars (NEW UPDATE)|量子星
Time Slowdown|时间减速
Unique Ship Roles|舰船分工
Ship Roles|舰船分工
Relics|圣物
Rewards|奖励
Planets|行星
Jump Gate|星门
Short Range Scanner|短距扫描仪
White Star Scanner|白星扫描仪
Red Star Scanner|红星扫描仪
Research Station|研究站
Shipyard|造船厂
Trade Station|贸易站
Warp Lane Hub|曲速航道枢纽
Level|等级
Unlock Time|解锁时间
Research Time|研究时间
Blueprints|蓝图
Install Price|安装费用
Price|价格
Blueprints Required|所需蓝图
Hull Strength|船体耐久
Activation Cost|启动消耗
Unlock Price|解锁费用
Cooldown|冷却时间
Upgrade Price|升级费用
Speed|速度
Effect Duration|持续时间
Effect Duration (WS)|白星持续时间
Effect Range|生效范围
White Star|白星
Blue Star|蓝星
Red Star|红星
Shield Strength|护盾强度
Explosion Range|爆炸范围
Requirement|要求
Reward (Cred)|信用点奖励
Reward (Hydro)|氢气奖励
Planet Level|行星等级
Icon|图标
Weight|重量
XP Gained|获得经验
Credits Gained|获得信用点
Hydrogen Gained|获得氢气
Blueprints Gained|获得蓝图
Salvage Rewards|分解收益
Crystal Costs|水晶消耗
Tons|吨位
Load Time|装载时间
Research Credits|研究信用点
Research XP|研究经验
Blueprints Granted|获得蓝图
First 3|前 3 份
Relics 4-10|第 4 至 10 份
Duration|持续时间
Hydrogen Cost|氢气消耗
Introduction|简介
General Gameplay|通用规则
UI Improvements|界面变化
Overview|概览
Statistics|统计
Colonizing|殖民
Sector Scanning|扇区扫描
Level Progression Table|升级表
Planet Specific Stats|行星参数
Battle Royale|生存战
Blue Star Rewards|蓝星奖励
XP Levels|经验等级
Empire Power|帝国实力
Corporation Power|集团实力
Carrier|航母""".splitlines()))
OLD = {
'102':'旧版神器分三大类。蓝色水晶出运输和采矿蓝图，球体出护盾和武器蓝图，四面体出支援蓝图。另有教程的小型神器。',
'2380':'旧版行星会自行生成圣物，采矿船投氢能加快生成。带出的圣物还用于提升集团等级，个人奖励与战果和红星扫描等级等因素有关。',
'839':'旧版支援模组能装在不同舰种上。时间扭曲、庇护所和远程维修都可在这里查到。',
'91':'早期模组分贸易、采矿、武器、护盾、支援五类。查表时先看神器种类和等级，再找目标蓝图。',
'835':'这里能查到自动货运、贸易加成、委托和召回等旧贸易模组的等级数据。',
'836':'这里保留了自动采矿、氢气舱扩展和采矿无人机等早期装备资料。',
'838':'早期护盾包括区域护盾等后来移除的装备，适合对照旧战报。',
'837':'查看改版前的武器成长和解锁需求，比较红星与白星的伤害单位。'}
EXTRA = {'839-old':('支援模组','Support Modules'),'835-old':('贸易模组','Trade Modules')}
# Explicitly distinguish a page's revision date from the age of the rules it describes.
def kind(k):
    if k in ('2903','947'):return 2
    if k in ('2597','844'):return 3
    if k.endswith('-old') or k in ('2515','2057','2357') or PAGES[k]['date']<'2023-10-30':return 1
    return 0

def label(k,en):
    return (['Wiki edition','Historical','Fan ideas','Mixed versions'] if en else ['Wiki 收录版','历史资料','玩家构想','新旧混录'])[kind(k)]

def title(k,en):
    return EXTRA.get(k,(META[k.split('-')[0]][1],PAGES[k]['title']))[int(en)]

def intro(k):
    i=k.split('-')[0]
    if k.endswith('-old') and i in OLD:return OLD[i]
    return META[i][2]

def filename(k):return 'wiki-'+k+'.html'

def credit(k,en):
    p=PAGES[k]
    url=DB['source']+quote(p['title'].replace(' ','_'))
    text=('Reformatted with a Chinese reading guide by Sol Ruber under the same license. Images belong to their respective owners.' if en else '红色太阳译编，含机器辅助翻译。译文沿用原许可，图片权利归各自作者。')
    return f"""<div class="wk-credit"><a href="{url}">Hades’ Star Wiki</a> · <a href="{url}?action=history">{'Contributors' if en else '作者与历史'}</a> · <a href="{url}?oldid={p['rev']}">{'Revision' if en else '修订'} {p['rev']}</a> · <a href="{DB['license']}">CC BY-SA</a><small>{text}</small></div>"""

def heading(text,en):
    word=TERMS.get(text.lower())
    return text if en or not word else word

FEATURES = [('2515','drones','已移除模组','Retired modules','时间扭曲、庇护所与旧支援体系','Time Warp, Sanctuary and more'),
            ('102-old','orbital-port','三类旧神器','Legacy artifacts','从球体、水晶、四面体查蓝图','Orbs, crystals and tetrahedrons'),
            ('2380-old','blue-star','白星旧规则','Early White Stars','自然产出圣物的年代','When planets generated relics')]
def directory(en):
    def L(a,b):return b if en else a
    def options(rows):return ''.join(f'<option value="{i}">{esc(s)}</option>' for i,s in rows)
    features=''.join(f'<a href="{filename(k)}" style="--cover:url(assets/hs-{art}.webp)"><small>0{j}　/　{L("旧版档案","ARCHIVE")}</small><b>{L(zh,eng)}</b><span>{L(s,t)} ↗</span></a>' for j,(k,art,zh,eng,s,t) in enumerate(FEATURES,1))
    chips=''.join(f'<button type="button" data-topic="{n}" aria-pressed="false">{t[int(en)]}</button>' for n,t in enumerate(TOPICS))
    count=len(PAGES)
    out=f"""<section class="wrap wk wk-dir">
    <form class="wk-find" role="search" action="wiki.html">
    <label><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    <input type="search" name="q" aria-label="{L('搜索百科','Search library')}" placeholder="{L('搜名称、旧称或正文，如「时间扭曲」','Search names, old terms or text, e.g. Time Warp')}"></label>
    <select name="edition" aria-label="{L('版本','Edition')}">{options([('',L('全部版本','All editions'))]+list(enumerate([label(k,en) for k in ['102','2624','2903','844']])) )}</select></form>
    <div class="wk-topics"><button type="button" data-topic="" aria-pressed="true">{L('全部','All')}</button>{chips}</div>
    <div class="wk-feature">{features}</div>
    <div class="wk-info"><h2>{L('资料目录','Directory')} <span role="status">{count}</span></h2><button type="button" hidden>{L('清除筛选','Clear filters')} ×</button></div>
    <p class="wk-note">{L('收录 71 篇原站条目及 29 份旧版快照。日期为原页修订日，资料可能滞后。正文和表格已译为中文，可切换至英文版对照原文。','71 Wiki entries and 29 earlier snapshots. Dates refer to source revisions. Game rules may have changed.')}</p>
    <p class="wk-empty" hidden>{L('没有找到相关条目。试试英文名，或清除筛选。','No matches. Try another name or clear the filters.')}</p>"""
    index={}
    for n,topic in enumerate(TOPICS):
        out+=f'<section class="wk-group" id="topic-{n}"><h3>{topic[int(en)]}</h3><div>'
        for i,(g,zh,desc) in META.items():
            if g!=n:continue
            for k in [i,i+'-old']:
                if k not in PAGES:continue
                p=PAGES[k]
                display=title(k,en)
                heads=[[slug,' '.join(dict.fromkeys([txt, ZH[k]["toc"][slug]]))] for slug,txt,_ in p['h']]
                sub=' · '.join(t for _,t,d in p['h'][:3]) if en else intro(k)
                if not sub:sub=topic[1]
                out+=f"""<article data-key="{k}" data-kind="{kind(k)}"><a href="{filename(k)}"><small><em>{label(k,en)}</em>　{p['date']}</small><b>{esc(display)}</b><span>{esc(sub)}</span></a><div class="wk-hits" hidden></div></article>"""
                raw=re.sub(r'<[^>]*>',' ',p['html'])
                if not en:
                    raw += ' '+re.sub(r'<[^>]*>', ' ', ZH[k]['body'])
                index[k]=[' '.join([display,title(k,False),p['title'],title(k,True),p['date']]),heads+[[slug,name] for name,slug in p['a']],intro(k)+' '+' '.join(unescape(raw).split())]
        out+='</div></section>'
    js=json.dumps(index,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    return out+credit('2',en)+f'<script id="wk-index" type="application/json">{js}</script></section>'

def entry(k,en):
    def L(a,b):return b if en else a
    i=k.split('-')[0]
    p=PAGES[k]
    old=k.endswith('-old')
    g=META[i][0]
    name=title(k,en)
    branch=TOPICS[g][int(en)]
    hero=f"""<section class="page-mast mast-wiki wk-entry"><div class="wrap">
    <a class="breadcrumb" href="wiki.html">{L('星际百科','Star Library')}</a><span class="crumb-current"> / <a href="wiki.html?topic={g}#topic-{g}">{branch}</a></span>
    <div class="kicker"><i></i>{label(k,en)}　·　{p['date']}</div><h1>{esc(name)}</h1></div></section>"""
    compare=i if old else i+'-old'
    related=[compare] if compare in PAGES else []
    if i in ('2380','2111','2893','2466'):related+=['2380','2380-old','2111','2513#s-white-stars']
    elif i in ('102','2450'):related+=['102','102-old','2450','91']
    elif g==0:related+=['91','2624','2515','102']
    elif g==2:related+=['101','2740','100']
    elif g==4:related+=['126','2406']
    elif g==1:related+=['124','2513']
    else:related+=[a for a in META if META[a][0]==g][:3]
    links=''
    for dest in dict.fromkeys(related):
        a,_,anchor=dest.partition('#')
        if a==k:continue
        txt=title(a,en)
        if a.endswith('-old'):txt+=L(' · 旧版',' · Legacy')
        elif a==compare:txt+=L(' · 收录版',' · Wiki edition')
        links+=f'<a href="{filename(a)}{("#"+anchor) if anchor else ""}">{esc(txt)} ↗</a>'
    toc=''
    if p['h']:
        depth=min(x[2] for x in p['h'])
        for slug,text,d in p['h']:
            toc+=f'<a href="#{slug}" class="wk-d{d-depth}">{esc(text if en else ZH[k]["toc"][slug])}</a>'
        toc=f'<details open><summary>{L("本页目录","On this page")}</summary><div>{toc}</div></details>'
    nav=f'<aside><a class="wk-back" href="wiki.html">← {L("全部条目","All entries")}</a>{toc}</aside>'
    guide='' if en else f'<p>{esc(intro(k))}</p>'
    if i=='2380':
        guide+=L('<p><strong>2023.1 分界</strong>　此前，投氢能加快圣物生成，圣物可用于升级集团。改版后，行星停止自动产出，生成圣物必须投氢，集团升级改用集团经验。</p>', '<p><strong>2023.1 change</strong>　Planets once produced relics automatically. Hydrogen sped up production. Dark Nebula made deposits mandatory and replaced relics with corporation XP for upgrades.</p>')
        guide+=L('<p><strong>老战报里的「回家刷新」</strong>　白星时间放慢约 600 倍，平时 30 秒的航程要走约 5 小时。老版可以回黄星等技能恢复，改版后跳出、换模组或换船都不会重置冷却。查具体技能时，以白星专用数值为准。</p>', '<p><strong>Why older reports mention going home</strong>　A 30-second flight can take five hours in a White Star. Crews once used faster Yellow Star time to recharge. After Dark Nebula, leaving or swapping ships or modules no longer clears cooldowns.</p>')
    if i=='102':
        guide+=L('<p><strong>认准版本</strong>　旧表按神器形状查蓝图。2023.1 后改为运输、采矿、武器、护盾、战斗、无人机六类。白星里要运回星门的是圣物，和红星神器用途不同。</p>', '<p><strong>2023.1 change</strong>　The three shapes gave way to six blueprint families. Artifacts are researched or salvaged. White Star relics are scored at the jump gate.</p>')
        if not old:
            guide+=L('<p><strong>读表举例</strong>　「获得蓝图」按每个符合条件的模组计算。按原站记录，一件 5 级运输神器能给 7 个模组各 10 张，合计 70 张。表内空白表示原站未填。</p>', '<p><strong>Reading the table</strong>　The blueprint count applies to each eligible module. The Wiki lists seven eligible modules for a level 5 transport artifact, giving 7 × 10 = 70 blueprints. Blank cells are unreported.</p>')
    if i in ('2624','2515','91','839'):
        guide+=L('<p><strong>查旧配装</strong>　旧版的支援模组可以跨舰种安装。查原始等级和消耗看「旧版模组全表」，查去向看「已移除的模组」。</p>', '<p>Look up old support slots and level costs in the legacy tables. Removed Modules explains which abilities were retired or replaced.</p>')
        guide+=L('<p>例如，<a href="wiki-2515.html#s-time-warp">时间扭曲</a>曾加速范围内的航行、装载和冷却。<a href="wiki-2515.html#s-sanctuary">庇护所</a>则能在舰船将被摧毁时将其送回母星系。</p>', '<p><a href="wiki-2515.html#s-time-warp">Time Warp</a> sped up travel, loading and cooldowns nearby. <a href="wiki-2515.html#s-sanctuary">Sanctuary</a> sent a ship home when it would otherwise have been destroyed.</p>')
    notice=['',L('历史资料，数值与规则仅供回顾。','Historical rules and values.'),
        L('玩家原创设想，非正式游戏规则。','Community idea, not an official game mode.'),
        L('原页混有多个时期的数据，请对照各分项。','This page mixes data from multiple versions.')][kind(k)]
    if old:notice+=L(' 旧修订中的共用模板和图片可能已更新。',' Shared templates and illustrations may have changed since this revision.')
    if notice:guide+=f'<p class="wk-warning">{notice}</p>'
    guide+=f'<div class="wk-related">{links}</div>'
    body=p['html'] if en else ZH[k]['body']
    language=('es' if i=='2893' else 'en') if en else 'zh-CN'
    return hero,f"""<div class="wrap wk wk-reader">{nav}<article><div class="wk-guide">{guide}</div>{credit(k,en)}
    <div class="wk-body" lang="{language}">{body}</div><div class="wk-related">{links}</div>
    <a class="wk-back" href="wiki.html">← {L('返回星际百科','Back to the library')}</a></article></div>"""

def build(out):
    assert set(META)=={k for k in PAGES if '-' not in k}
    assets={}
    for f in ('wiki.css','wiki.js','AtlasSC.woff2'):
        data=(ROOT/f).read_bytes()
        (out/f).write_bytes(data)
        assets[f]=f+'?v='+hashlib.sha256(data).hexdigest()[:12]
    for en in (False,True):
        dest=out/'en' if en else out
        base='../' if en else ''
        file=dest/'wiki.html'
        template=file.read_text().replace('</head>',f'<link rel="stylesheet" href="{base}{assets["wiki.css"]}"><script defer src="{base}{assets["wiki.js"]}"></script></head>')
        font = '../assets/SpaceGroteskVF.woff2' if en else 'AtlasSC.woff2'
        template=template.replace('<head>',f'<head><link rel="preload" as="font" type="font/woff2" crossorigin href="{font}">')
        assert '<!--wiki-->' in template
        file.write_text(template.replace('<!--wiki-->',directory(en)))
        for k in PAGES:
            hero,content=entry(k,en)
            name=filename(k)
            src=template.replace('wiki.html',name).replace(f'href="{name}" aria-current="page"', 'href="wiki.html" aria-current="page"')
            titletext=esc(title(k,en))+' · '+label(k,en)+' · '
            src=src.replace('<title>', '<title>'+titletext).replace('property="og:title" content="','property="og:title" content="'+titletext)
            desc=esc(title(k,True)+' · '+PAGES[k]['date'] if en else intro(k))
            src=re.sub(r'((?:name="description"|property="og:description") content=")[^"]*"',lambda m:m[1]+desc+'"',src)
            src=re.sub(r'<section class="page-mast mast-wiki">.*?</section>',lambda _:hero,src,count=1,flags=re.S)
            (dest/name).write_text(src.replace('<!--wiki-->',content))
