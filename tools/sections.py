"""Build the roster and journal index into the HTML. No client-side data requests."""
import json
import re
import unicodedata
from html import escape
from html.parser import HTMLParser

RANKS = ['首席干事', '干事', '高级成员', '成员']
GROUPS = ['红色太阳', '白虹贯日']


def inline_data(key, data):
    encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    return f'<script type="application/json" id="{key}">{encoded}</script>'


def name_key(value):
    return ''.join(c for c in unicodedata.normalize('NFKC', value).lower()
                   if not (c.isspace() or '\u0f00' <= c <= '\u0fff' or unicodedata.category(c).startswith('P')))


def excerpt(person, account):
    bio = person.get('bio') or ' · '.join(person.get('contributions', [])) or person.get('groupNote', '')
    if account:
        parts = re.split(r'(?<=[。！？])|\n', bio)
        for index, sentence in enumerate(parts):
            if name_key(account) in name_key(sentence):
                return ''.join(parts[index:])
        bio = person.get('groupNote') or bio
    return bio.replace('\n', ' ')


def roster(people):
    groups = {g: [] for g in GROUPS}
    filled = 0
    for person in people:
        name = person['name']
        aliases = person['aliases']
        caption = person.get('epithet', '')
        complete = any(s.strip() for s in person.get('contributions', []))
        posts = [person['service']] if person.get('service') else []
        posts.extend(person.get('otherServices', []))
        for post in posts or [{}]:
            filled += complete
            account = post.get('account')
            group = post.get('group') or person['groups'][0]
            notes = ([f'{name} 的账号'] if account else
                     ([f'「{caption}」'] if caption else []) + aliases)
            if not post and len(person['groups']) > 1:
                notes.append(' · '.join(person['groups']))
            other = escape(' · '.join(notes))
            alias = f'<span class="card-alias" title="{other}">{other}</span>' if other else ''
            band = ''
            rank = 2 * len(RANKS)
            if post:
                role = post['role']
                state = post.get('state', '现役')
                rank = RANKS.index(role) + (len(RANKS) if post.get('state') else 0)
                title = escape(' · '.join(filter(None, [account, group, state, role])))
                band = f'<span class="service-band" data-role="{escape(role)}" title="{title}">{escape(state)} · {escape(role)}</span>'
            terms = '|'.join(map(name_key, [name, caption, *aliases, *person.get('searchNames', [])]))
            status = 'filled' if complete else 'pending'
            label = '贡献已填写' if complete else '贡献待填写'
            text = escape(excerpt(person, account))
            card = (f'<a class="member-card" href="member.html?id={person["id"]}" data-status="{status}" data-names="{escape(terms)}">'
                    f'<strong>{escape(account or name)}</strong>{alias}'
                    f'<span aria-hidden="true" class="card-excerpt fades">{text}</span>'
                    f'<span class="crew-status {status}">{label}</span>{band}</a>')
            groups[group].append((rank, card))
    blocks = []
    for group, cards in groups.items():
        cards.sort(key=lambda pair: pair[0])
        links = '\n'.join(card for rank, card in cards)
        blocks.append(f'<section class="crew-group" data-team-name="{group}"><h2>{group}<small>{len(cards)} 个账号</small></h2><div class="member-grid">{links}</div></section>')
    total = sum(map(len, groups.values()))
    return {'ROSTER': ''.join(blocks), 'TOTAL': str(total), 'FILLED': str(filled),
            'PENDING': str(total - filled), 'PROFILES': str(len(people))}


class ArticleText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.skip = False

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'svg'):
            self.skip = True
        if tag in ('p', 'h2', 'h3', 'li', 'td', 'th', 'br', 'caption', 'figcaption'):
            self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'svg'):
            self.skip = False

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def index_article(html):
    parser = ArticleText()
    parser.feed(html.split('<article ', 1)[1].split('>', 1)[1].split('</article>', 1)[0])
    return ' '.join(''.join(parser.parts).split())
