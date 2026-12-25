"""Builds mobile/src/courses/danish/vocabulary.json from the word lists next to this file.

    uv run --with wordfreq tool/da/build_vocab.py <da.jsonl>

A line is `danish=english;other english|other forms`. Genders and forms that a
line leaves out come from the Danish Wiktionary extract at
https://kaikki.org/dictionary/Danish/. `_ word` is a noun without an article.
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

from wordfreq import zipf_frequency

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'mobile/src/courses/danish/vocabulary.json'
POS = {'noun': 'noun', 'verb': 'verb', 'adjective': 'adj'}
ARTICLES = {'c': 'en', 'n': 'et', 'p': ''}
# The forms worth knowing, in the order they are taught, by their tags.
FORMS = {
    'noun': [['definite singular'], ['indefinite plural'], ['definite plural']],
    'verb': [['present'], ['past'], ['participle past', 'perfect']],
    'adj': [['neuter'], ['plural positive', 'attributive plural'],
            ['comparative'], ['attributive superlative']],
}
SKIP = {'genitive', 'passive', 'participle'}

entries = defaultdict(list)
for line in open(sys.argv[1]):
    e = json.loads(line)
    entries[e['word'], e['pos']].append(e)


def gender(entry):
    for t in entry.get('head_templates', []):
        if g := t['args'].get('g'):
            return g
    return ''


def lookup(word, pos, article, english):
    """The entry with this gender, best the one that has this meaning."""
    found = entries[word, POS[pos]]
    if article:
        found = [e for e in found if ARTICLES.get(gender(e)) == article] or found
    means = lambda e: any(re.search(rf'\b{re.escape(english)}\b', g)
                          for s in e['senses'] for g in s.get('glosses', []))
    return next(filter(means, found), found[0] if found else None)


def tagged(entry, wanted, word):
    for tags in wanted:
        tags = set(tags.split())
        for f in entry.get('forms', []):
            has = set(f.get('tags', []))
            form = f['form'].split()[-1] if f['form'] else ''
            if (tags <= has and not (SKIP - tags) & has and form != word
                    and re.fullmatch(r'[a-zæøåé]{3,}', form)):
                return form


def forms(entry, word):
    found = [tagged(entry, wanted, word) for wanted in FORMS[entry['pos']]]
    if entry['pos'] == 'noun' and found[1] and not found[2]:
        found[2] = re.sub('ere$', 'er', found[1]) + 'ne'
    return [f for f in dict.fromkeys(found) if f]


ids = {}
if OUT.exists():
    ids = {(w['target'], w['pos']): w['id'] for w in json.loads(OUT.read_text())}
words = []
for level in ('a1', 'a2', 'b1'):
    batch = []
    for line in (HERE / f'words_{level}.txt').read_text().splitlines():
        if line.startswith('# '):
            pos = line[2:]
            continue
        if not line:
            continue
        line, _, extra = line.partition('|')
        word, english = line.split('=')
        known = english.split(';')
        article = None
        if pos == 'noun' and (m := re.match(r'(en|et|_) (.*)', word)):
            article, word = m[1].strip('_'), m[2]
        head, _, rest = word.partition(' ') if pos == 'verb' else (word, '', '')
        entry = lookup(head, pos, article, known[0]) if pos in POS else None
        others = extra.split(',') if extra else forms(entry, head) if entry else []
        if pos == 'noun':
            if article is None:
                article = ARTICLES.get(gender(entry)) if entry else None
            if article is None:
                sys.exit(f'No gender for "{word}"')
            word = f'{article} {word}'.strip()
        if pos == 'verb':
            word = f'at {word}'
            others = [f'{f} {rest}'.strip() for f in others]
            known = [f'to {k}' for k in known]
        batch.append({'target': word, 'forms': others, 'known': known,
                      'level': level, 'pos': pos})
    # wordfreq ignores case, which would rank "I" (you all) as high as "i" (in).
    counted = lambda w: 'jer' if w['target'] == 'I' else re.sub(
        r'^(en|et|at) ', '', w['target'])
    words += sorted(batch, key=lambda w: -zipf_frequency(counted(w), 'da'))

free = max(ids.values(), default=0)
for w in words:
    key = w['target'], w['pos']
    if key not in ids:
        free += 1
        ids[key] = free
    w['id'] = ids[key]
assert len({w['id'] for w in words}) == len(words), 'a word is listed twice'
OUT.write_text(json.dumps([{'id': w.pop('id'), **w} for w in words],
                          ensure_ascii=False, indent=1) + '\n')
print(len(words), 'words')
