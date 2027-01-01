"""Publish /en/ with shared artwork, matching URLs, and no translation service."""
from html import escape, unescape
from hashlib import sha256
from pathlib import Path
import json
import re
import shutil
from copy import deepcopy

from sections import roster, inline_data, index_article

HERE = Path(__file__).parent
import fieldguide
COPY = json.loads((HERE / 'en.json').read_text())
COPY.update(fieldguide.COPY)
COPY.update({
    '量子星':'Quantum Star', '/ 量子星':'/ Quantum Star',
    '量子星 · 红色太阳 | Hades’ Star':'Quantum Star · Sol Ruber | Hades’ Star',
    '查看队友的行动和冰行星槽位需求，或从游戏窗口观测成员状态。':'Check crew activity and Ice Planet slot requests, or observe member status in the game window.',
    '请开启 JavaScript。':'Please enable JavaScript.',
    '百科':'Wiki', '星际百科':'Star Library', '/ 星际百科':'/ Star Library',
    '星际百科 · 红色太阳 | Hades’ Star':'Star Library · Sol Ruber | Hades’ Star',
    '从第一颗黄星到白星战场，查阅游戏机制、等级表与历代改动。':'Explore game mechanics, level tables and past rules, from your first Yellow Star to the White Star battlefield.',
    '模组':'Modules', '/ 模组':'/ Modules',
    '星海拾影':'Gallery', '/ 星海拾影':'/ Gallery',
    '星海拾影 · 红色太阳 | Hades’ Star':'Gallery · Sol Ruber | Hades’ Star',
    '分享游戏截图和模组图':'Share screenshots and module cards',
    '翻翻旧版的星图，晒晒刚打完的那一局，或是给队友看看你的模组。':'Revisit old star maps, share a moment from your last match or show your crew your modules.',
    '模组 · 红色太阳 | Hades’ Star':'Modules · Sol Ruber | Hades’ Star',
    '记录舰船和模组等级，生成一张可以发给队友的配装图。':'Track your ships and modules and share a snapshot with your crew.',
    '请开启 JavaScript 使用模组工具。':'Enable JavaScript to use the skills editor.'
})
FIELDS = re.compile(r'\b(content|alt|title|aria-label|placeholder|data-name|data-label)="([^"]*)"')
TOKENS = re.compile(r'<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>|<[^>]*>|[^<]+',re.S)


def translate(value):
    if value in COPY:
        return COPY[value]
    # These values also appear in account captions and service ribbons.
    if value.endswith(' 的账号'):
        return 'Alt of ' + value[:-4]
    if m := re.fullmatch(r'对手 Elo (.+) · 我方 Elo (.+)',value):
        return f'Rival Elo {m[1]} · Our change {m[2]}'
    if ' · ' in value:
        return ' · '.join(translate(v) for v in value.split(' · '))
    for prefix in ('全部 ', '已填写 ', '待填写 '):
        if value.startswith(prefix) and value[len(prefix):].isdigit():
            return COPY[prefix.strip()] + ' ' + value[len(prefix):]
    if re.fullmatch(r'\d+ 个账号', value):
        return value.split()[0] + ' accounts'
    if m := re.fullmatch(r'共 (\d+) 个账号，(\d+) 份成员档案。同一人的不同账号共用一份档案。', value):
        return f'{m[1]} accounts, {m[2]} players. Alts share a profile with the main account.'
    if m := re.fullmatch(r'集团 (\d+) 级',value):
        return 'Corp Lv. ' + m[1]
    return value


def player_data(people):
    # Keep IDs, account names, search aliases, role keys and group keys intact.
    for player in people:
        for key in ('bio','groupNote','nameNote','epithet'):
            if key in player:
                player[key] = translate(player[key])
        player['contributions'] = ['Founded Sol Ruber' if s == '创立红色太阳' else translate(s)
                                   for s in player.get('contributions',[])]
        for link in player.get('history',[]):
            link[1] = 'Founded Sol Ruber' if link[1] == '创立红色太阳' else translate(link[1])
        player['searchNames'] = player.get('searchNames',[]) + player['aliases']
        for i, alias in enumerate(player['aliases']):
            for note in ('（小号）','（主号）','（原名大雷音寺）','原名：','以及其余号','Thomas 小号'):
                alias = alias.replace(note,COPY[note])
            player['aliases'][i] = alias
    return people


def script(source):
    # Localize literal labels only. Game IDs, score feeds and particle glyphs
    # must never be translated. Expressions with counts need English word order.
    source = source.replace("[...'红活团']", '[..."红活团"]')
    source = source.replace("const name = '红色太阳';", 'const name = "红色太阳";')
    source = source.replace("Array.from(scenes[scene][1],", "Array.from(({1:\"红色太阳\",3:\"白虹贯日\",4:\"神圣群星帝国\"})[scene] || scenes[scene][1],")
    source = source.replace("'共 '+hits+' 篇'", "hits+(hits===1?' article':' articles')")
    source = source.replace("'共 '+count+' 个账号，'+seen.size+' 份成员档案。同一人的不同账号共用一份档案。'",
                            "count+(count===1?' account':' accounts')+', '+seen.size+(seen.size===1?' player':' players')+'. Alts share a profile with the main account.'")
    source = source.replace("(allTeams.length-success)+' 个集团暂用已保存战绩'",
                            "'Saved results for '+(allTeams.length-success)+(allTeams.length-success===1?' corp':' corps')")
    source = source.replace("n+' 个账号'", "n+(n===1?' account':' accounts')")
    source = source.replace(" + level + ' 级'", " + 'Level ' + level").replace("(index + 1) + ' 级'", "'Level ' + (index + 1)")
    source = source.replace("if(person.epithet) $('#crew-caption').textContent='「'+person.epithet+'」';",
                            "if(person.epithet) $('#crew-caption').textContent=person.epithet;")
    source = source.replace("person.aliases.join('、')","person.aliases.join(', ')")
    source = source.replace("badge.dataset.role=role;","badge.dataset.role=postKey[role] || role;")
    source = source.replace("'zh-CN'", "'en-US'").replace("'assets/","'../assets/")
    return re.sub(r"'([^'\n]*[一-鿿][^'\n]*)'", lambda m: "'" + COPY.get(m[1],m[1]) + "'", source)


def token(match):
    raw = match[0]
    if raw.startswith('<script'):
        if 'application/json' in raw:
            return raw
        return script(raw)
    if raw.startswith('<'):
        return FIELDS.sub(lambda m: m[1]+'="'+escape(translate(unescape(m[2])))+'"', raw)
    val = raw.strip()
    if not val:
        return raw
    plain = unescape(val)
    result = translate(plain)
    if result == plain:
        return raw
    return raw.replace(val,escape(result,quote=False))


def localized(page, src, players, search):
    if page == 'members':
        src = re.sub(r'(<div id="member-grid">).*?(</section></div>)',
                     lambda m:m[1]+roster(players)['ROSTER']+'</div>', src, count=1, flags=re.S)
    if page == 'handbook':
        src = re.sub(r'<!--guide-->.*?<!--/guide-->', '<!--guide-->', src, flags=re.S)
    src = TOKENS.sub(token,src)
    if page == 'handbook':
        src = src.replace('<!--guide-->', fieldguide.article(en=True))
    src = src.replace('lang="zh-CN"', 'lang="en"').replace('content="zh_CN"', 'content="en_US"')
    src = re.sub(r'((?:src|href)="|url\()(assets/|[\w-]+\.css)',r'\1../\2',src)
    src = src.replace('src="quantum.js?', 'src="../quantum.js?')
    src = src.replace('src="skills.js?', 'src="../skills.js?')
    src = src.replace('src="gallery.js?', 'src="../gallery.js?')
    # Copy the searchable, in-game name even when the English brand changes.
    src = src.replace(f'class="copy-target">{COPY["红色太阳"]}<','class="copy-target" lang="zh-CN">红色太阳<')
    src = src.replace('</b><small>SOL RUBER CORP.</small>', '</b><small>HADES’ STAR</small>')
    if page == 'member':
        players = deepcopy(players)
        for p in players:
            p['groups'] = [translate(g) for g in p['groups']]
            for post in [p.get('service',{}),*p.get('otherServices',[])]:
                for k in ('role','group','state'):
                    if k in post:
                        post[k] = translate(post[k])
        src = re.sub(r'<script [^>]*id="crew-data".*?</script>',lambda m:inline_data('crew-data',players),src,flags=re.S)
    if page == 'index':
        src = src.replace('<small>played</small>', '')
    if page == 'journal':
        src = re.sub(r'<script [^>]*id="journal-index".*?</script>',lambda m:inline_data('journal-index',search),src,flags=re.S)
    if page == 'constellation':
        src = src.replace('</style>', 'body{font-family:var(--sans)} h1,h1.song{letter-spacing:0;font:700 clamp(15px,4vw,21px)/1.15 var(--display)} p{line-height:1.45;font-size:clamp(12px,3vw,14px)} nav{flex:none}</style>')
    return src


def version(path):
    return sha256(path.read_bytes()).hexdigest()[:12]


def publish(out, pages, articles, people):
    dest = out/'en'
    dest.mkdir(exist_ok=True)
    shutil.copyfile(HERE/'languages.css',out/'languages.css')
    shutil.copyfile(HERE/'navigation.js',out/'navigation.js')
    navigation = 'navigation.js?v='+version(out/'navigation.js')
    css = 'languages.css?v='+version(out/'languages.css')
    shutil.copyfile(out/'records.js',dest/'records.js')
    scripts = {}
    for path in (HERE.parent/'scripts').glob('*.js'):
        translated = script(path.read_text())
        if path.name == 'members.js':
            roles = {COPY[r]:r for r in ['首席干事','干事','高级成员','成员']}
            translated = 'const postKey='+json.dumps(roles,ensure_ascii=False)+';\n'+translated
        target = dest/path.name
        target.write_text(translated)
        scripts[path.name] = version(target)
    players = player_data(deepcopy(people))
    search = {}
    for page in sorted([*pages,'constellation'], key=lambda p:p=='journal'):
        name = page+'.html'
        original = (out/name).read_text()
        en = localized(page, original, players, search)
        if page in articles:
            search[name] = index_article(en)
        if page == 'constellation':
            for folder, doc, prefix in ((out, original, ''), (dest, en, '../')):
                stylesheet = f'<link rel="stylesheet" href="{prefix}{css}">'
                (folder/name).write_text(doc.replace('</head>', stylesheet+'</head>'))
            continue
        en = re.sub(r'src="([\w-]+\.js)(?:\?v=\w+)?"',lambda m:'src="'+m[1]+'?v='+scripts[m[1]]+'"' if m[1] in scripts else m[0],en)
        for is_en,doc,folder in ((False,original,out),(True,en,dest)):
            prefix = '../' if is_en else ''
            other = ('../' if is_en else 'en/') + name
            lang,label,title = ('zh-CN','中文','切换到中文') if is_en else ('en','EN','Switch to English')
            button = f'<a class="language" href="{other}" hreflang="{lang}" lang="{lang}" aria-label="{title}" title="{title}">{label}</a>'
            doc = doc.replace('<div class="nav-actions">','<div class="nav-actions">'+button)
            head = f'<link rel="alternate" hreflang="{lang}" href="{other}"><link rel="stylesheet" href="{prefix}{css}">'
            if page == 'index' and not is_en:
                doc = doc.replace('<head>', '''<head>
<script>
try {
  if (location.pathname.endsWith('/') && localStorage.getItem('rs-language') === 'en')
    location.replace('en/' + location.search + location.hash);
} catch {}
</script>''')
            doc = doc.replace('</head>',head+'</head>')
            if not is_en and page in ('ideology','journal'):
                doc = doc.replace('论 Hades’ Star 的意识形态<','论 <span class="game-name" lang="en">Hades’ Star</span> 的意识形态<')
            doc = doc.replace('</body>', f'<script defer src="{prefix}{navigation}"></script></body>')
            (folder/name).write_text(doc)
