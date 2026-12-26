"""Put "what is on now" into the TV menu.

usage: now.py MENU_IN GUIDE_TABLE GUIDE_DIR MENU_OUT
GUIDE_TABLE maps a stream address to "<guide>:<channel id>"; GUIDE_DIR holds ru.xml.gz and gr.xml.gz.
A channel without guide data keeps its normal description, so a missing guide never breaks the menu.
"""
import datetime as D
import gzip
import html
import json
import os
import re
import sys
import time

AHEAD = 4 * 3600  # seconds of schedule to look at
LINE = 31  # characters that fit on one line of a tile


def clean(title):
    title = re.sub(r'^\s*\[K\d*\]\s*', '', html.unescape(title)).replace('┊', '·')
    return re.sub(r'\s+', ' ', title).strip()


def short(text):
    return text if len(text) <= LINE else text[:LINE - 1].rstrip(' .,:;-(') + '…'


def read_guide(path, wanted, now):
    """channel id -> [(start, stop, title)] for programmes that end after now and start soon."""
    found = {}
    with gzip.open(path, 'rt', encoding='utf-8', errors='replace') as f:
        text = f.read()
    for m in re.finditer(r'<programme ([^>]*)>(.*?)</programme>', text, re.S):
        a = dict(re.findall(r'(\w+)="([^"]*)"', m[1]))
        if a.get('channel') not in wanted:
            continue
        try:
            start, stop = (D.datetime.strptime(a[k], '%Y%m%d%H%M%S %z').timestamp() for k in ('start', 'stop'))
        except (KeyError, ValueError):
            continue
        title = re.search(r'<title[^>]*>([^<]*)', m[2])
        if title and stop > now and start < now + AHEAD and clean(title[1]):
            found.setdefault(a['channel'], []).append((start, stop, clean(title[1])))
    return {k: sorted(v) for k, v in found.items()}


def main(menu_in, table, guide_dir, menu_out):
    now = time.time()
    menu = json.load(open(menu_in, encoding='utf-8'))
    ids = json.load(open(table, encoding='utf-8'))
    guides = {}
    for g in ('ru', 'gr'):
        try:
            guides[g] = read_guide(os.path.join(guide_dir, g + '.xml.gz'), {v[3:] for v in ids.values() if v.startswith(g + ':')}, now)
        except (OSError, EOFError) as e:
            print('guide', g, 'not usable:', e)
            guides[g] = {}
    done = 0
    for cat in menu['menu']:
        for item in (cat['data'] if isinstance(cat.get('data'), dict) else {}).get('items', []):
            key = ids.get(item['action'][len('video:'):])
            shows = guides[key[:2]].get(key[3:], []) if key else []
            if not shows or shows[0][0] > now or shows[0][2].casefold() == item['title'].casefold():
                continue
            start, stop, title = shows[0]
            after = next((s for s in shows[1:] if s[0] >= stop - 60), None)
            # three states: this programme, then the next one, then the plain description,
            # so the TV never shows an old programme even if this script stops running
            if after:
                item['live'] = {'type': 'schedule', 'from': int(after[0] * 1000), 'to': int(after[1] * 1000),
                                'coming': {'titleFooter': short(title)}, 'running': {'titleFooter': short(after[2])},
                                'over': {'titleFooter': item['titleFooter']}}
            else:
                item['live'] = {'type': 'schedule', 'from': int(start * 1000), 'to': int(stop * 1000),
                                'running': {'titleFooter': short(title)}, 'over': {'titleFooter': item['titleFooter']}}
            done += 1
    if not any(guides.values()):
        print('no guide data at all: menu stays as it is')
    json.dump(menu, open(menu_out, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print('channels with a programme:', done)


if __name__ == '__main__':
    main(*sys.argv[1:])
