"""Builds the grammar lessons and speaking sentences of mobile/src/courses/danish/ from
grammar_{a1,a2,b1}.txt and speaking.txt next to this file.

    python3 tool/da/build_lessons.py

## id | title | subtitle        a lesson
# heading                       a section, then its text
- dansk = english               an example
? question | right | wrong | [wrong] | why
"""
import json
import random
from pathlib import Path

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'mobile/src/courses/danish/grammar'

for old in OUT.glob('*.json'):
    old.unlink()
index = []
for level in ('a1', 'a2', 'b1'):
    for block in (HERE / f'grammar_{level}.txt').read_text().split('## ')[1:]:
        head, *lines = block.strip().split('\n')
        id, title, subtitle = head.split(' | ')
        sections, exercises = [], []
        for line in lines:
            kind, _, text = line.partition(' ')
            if kind == '#':
                sections.append({'heading': text, 'body': '', 'examples': []})
            elif kind == '-':
                target, known = text.split(' = ')
                sections[-1]['examples'].append(
                    {'target': target, 'known': known})
            elif kind == '?':
                prompt, *options, why = text.split(' | ')
                assert 2 <= len(options) == len(set(options)), line
                assert '___' in prompt, line
                right = options[0]
                random.Random(prompt).shuffle(options)
                exercises.append({
                    'prompt': prompt, 'options': options,
                    'correct_index': options.index(right), 'explanation': why})
            elif line:
                section = sections[-1]
                section['body'] = f"{section['body']}\n{line}".strip()
        lesson = {'id': id, 'title': title, 'subtitle': subtitle, 'level': level}
        file = f'{len(index) + 1:02}_{id}.json'
        index.append({'id': id, 'file': file, 'title': title,
                      'subtitle': subtitle, 'level': level})
        (OUT / file).write_text(json.dumps(
            {**lesson, 'sections': sections, 'exercises': exercises},
            ensure_ascii=False, indent=2) + '\n')
(OUT / 'index.json').write_text(
    json.dumps(index, ensure_ascii=False, indent=2) + '\n')
print(len(index), 'lessons')

sentences = []
for line in (HERE / 'speaking.txt').read_text().splitlines():
    if line.startswith('# '):
        level = line[2:]
    elif line:
        sentences.append({'level': level, 'text': line})
(OUT.parent / 'speaking_sentences.json').write_text(
    json.dumps(sentences, ensure_ascii=False, indent=1) + '\n')
print(len(sentences), 'sentences')
