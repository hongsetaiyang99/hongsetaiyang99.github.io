"""Render season 56 from the original account totals and difficulty counts."""
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEVELS = ['<R6', 'R6'] + [f'{kind}{n}' for n in range(7, 13) for kind in ('R', 'DR')]


def bar(key, value, scale):
    return f'<i class="rs-{key}" style="width:{100*value/scale:.5f}%"></i>'


def red_star_charts():
    # Source columns: account, level, points, displayed share (%), total runs, runs by difficulty.
    rows = json.loads((ROOT / 'content/journal/red-star-56.json').read_text())
    roster = json.loads((ROOT / 'data/members.json').read_text())
    profiles = {alias: p['id'] for p in roster for alias in p['aliases']}
    profiles.update({p['name']: p['id'] for p in roster})
    counts = [sum(row[5].get(k, 0) for row in rows) for k in LEVELS]
    if (counts != [7,8,76,37,2,29,3,26,0,1,0,22,0,1] or len(rows) != 19
            or sum(row[2] for row in rows) != 2429454 or sum(row[4] for row in rows) != 205):
        raise ValueError('Check season 56 totals against the original tally')
    options = ['积分占比', '总次数', '分级次数']
    controls = ''.join(
        f'<input type="radio" name="rs-mode" id="rs-mode-{i}" {"checked" if i == 0 else ""}>'
        f'<label for="rs-mode-{i}">{option}</label>' for i, option in enumerate(options))
    lines = []
    for name, level, score, pct, total, split in rows:
        if (set(split) - set(LEVELS) or sum(split.values()) - split.get('<R6', 0) != total
                or round(score * 100 / 2429454, 2) != pct):
            raise ValueError(f'Check season 56 record for {name}')
        person = escape(name)
        if name in profiles:
            person = f'<a href="member.html?id={profiles[name]}">{person}</a>'
        segments, labels = [], []
        for i, k in enumerate(LEVELS):
            if k in split:
                segments.append(bar(str(i), split[k], 42))
                labels.append(f'<span><i class="rs-{i}"></i>{escape(k)} × {split[k]}</span>')
        lines.append(f'''<li>
<div class="rs-line"><b>{person}</b><span class="rs-view rs-score">{score:,} 分 · {pct:.2f}%</span>
<span class="rs-view rs-count">{total} 次</span><span class="rs-view rs-detail">等级 {level} · 明细 {sum(split.values())} 次</span></div>
<div class="rs-track" aria-hidden="true"><span class="rs-view rs-score">{bar('points', score, 2429454)}</span>
<span class="rs-view rs-count">{bar('runs', total, 42)}</span>
<span class="rs-view rs-detail">{''.join(segments)}</span></div>
<div class="rs-view rs-detail rs-legend">{''.join(labels)}</div></li>''')
    chart = f'''<fieldset class="rs-chart"><legend>19 个账号的红活贡献</legend>
{controls}
<p class="rs-note">按积分从高到低排列。切换视图可对照同一账号，带下划线的名字可打开成员档案。</p>
<ol>{''.join(lines)}</ol>
<p class="rs-note">积分占比按原表保留两位小数，合计 99.99%。次数图以本季最高的 42 次为满格。分级明细还包含低于 R6 的记录。</p>
</fieldset>'''
    bars = ''.join(f'<li><b>{escape(k)}</b><span class="rs-track" aria-hidden="true">{bar(str(i), n, 76)}</span><strong>{n}</strong></li>'
                   for i, (k, n) in enumerate(zip(LEVELS, counts)))
    levels = f'''<figure class="rs-levels"><figcaption>各级红星出战次数 <small>单位 · 次</small></figcaption>
<ul>{bars}</ul>
<p class="rs-note">原表的总次数只计 R6 及以上，共 205 次。分级记录另列了 7 次低于 R6 的出战，分别是 Jupiter 1 次、冥犬轰炸舰 5 次、Eason 1 次，合计 212 次。R 代表普通红星，DR 代表暗红星。</p></figure>'''
    return {'RED_STAR_CHARTS': chart, 'RED_STAR_LEVELS': levels}
