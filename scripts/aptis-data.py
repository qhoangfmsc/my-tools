#!/usr/bin/env python3
"""Ghép dữ liệu học cho tool Ôn Aptis từ các nguồn mở đã tải sẵn.

Cách chạy:  python3 -I scripts/aptis-data.py <thư mục tải về> src/tools/aptis/shared/data
Thư mục tải về gồm words/ (NGSL_12_lemmatized_for_teaching.csv, NGSL_12_stats.csv,
NGSL_12_with_English_definitions.xlsx, NAWL_12_stats.csv, NAWL_12_lemmatized_for_teaching.csv,
NAWL_12_with_en_definitions.csv, en_US.txt, morphy.tsv, vi.jsonl, eng.bz2, vie.bz2, links.bz2)
và voa/ (01.html … 52.html kèm 01.url …). Nguồn và giấy phép: shared/data/SOURCES.md.
"""
import bz2
import csv
import html
import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

TOTAL_WORDS = 3000
# Từ loại, nghĩa và câu ví dụ soạn tay cho những từ mà nguồn mở thiếu hoặc sai (xem scripts/aptis-curated.json).
CURATED = json.loads((Path(sys.argv[0]).resolve().parent / 'aptis-curated.json').read_text(encoding='utf-8'))
BLOCK = re.compile(r'(?i)\b(kill|killed|die|died|death|suicide|murder|sex|rape|drug|damn|hell|shit|fuck|stupid|idiot|gun|blood)\b')
source, target = Path(sys.argv[1]), Path(sys.argv[2])
words_dir, voa_dir = source / 'words', source / 'voa'


def read(name):
    return (words_dir / name).read_text(encoding='utf-8-sig', errors='replace')


def lemmas(name):
    """headword -> mọi dạng biến đổi."""
    out = {}
    for line in read(name).splitlines():
        if not line.strip() or line.startswith('##'):
            continue
        parts = [p.strip() for p in line.split(',') if p.strip()]
        head = parts[0].lower() if parts[0] != 'I' else 'i'
        if head == 'a' and 'an' in parts:
            parts = ['a', 'an']
        out[head] = [p.lower() for p in parts]
    return out


def ranked(name):
    return [row[0].strip().lower() for row in list(csv.reader(read(name).splitlines()))[1:] if row and row[0].strip()]


def ngsl_definitions():
    ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
    book = zipfile.ZipFile(words_dir / 'NGSL_12_with_English_definitions.xlsx')
    shared = [''.join(t.text or '' for t in si.iter(ns + 't')) for si in ET.fromstring(book.read('xl/sharedStrings.xml'))]
    out = {}
    for row in ET.fromstring(book.read('xl/worksheets/sheet1.xml')).iter(ns + 'row'):
        cells = [shared[int(c.find(ns + 'v').text)] if c.get('t') == 's' else (c.findtext(ns + 'v') or '') for c in row.findall(ns + 'c')]
        if len(cells) >= 2:
            out[cells[0].strip().lower()] = cells[1].strip()
    return out


ngsl_forms = lemmas('NGSL_12_lemmatized_for_teaching.csv')
nawl_forms = lemmas('NAWL_12_lemmatized_for_teaching.csv')
definitions = ngsl_definitions()
for row in list(csv.reader(read('NAWL_12_with_en_definitions.csv').splitlines()))[1:]:
    if len(row) >= 2:
        definitions.setdefault(row[0].strip().lower(), row[1].strip())

headwords = []
for name, forms in (('NGSL_12_stats.csv', ngsl_forms), ('NAWL_12_stats.csv', nawl_forms)):
    for word in ranked(name):
        if word not in headwords and re.fullmatch(r"[a-z][a-z'-]*", word) and len(headwords) < TOTAL_WORDS:
            headwords.append(word)
forms = {w: ngsl_forms.get(w) or nawl_forms.get(w) or [w] for w in headwords}

ipa = {}
for line in read('en_US.txt').splitlines():
    word, _, sounds = line.partition('\t')
    ipa.setdefault(word.lower(), sounds.split(',')[0].strip())

# ---------- Nghĩa tiếng Việt (Wiktionary tiếng Việt) ----------
POS = {'noun': 'n', 'verb': 'v', 'adj': 'adj', 'adv': 'adv', 'pron': 'pron', 'prep': 'prep', 'conj': 'conj', 'det': 'det', 'article': 'det', 'num': 'num', 'intj': 'intj'}
senses = defaultdict(dict)
sense_examples = defaultdict(lambda: defaultdict(list))  # câu ví dụ của Wiktionary, gắn đúng từ loại
with open(words_dir / 'vi.jsonl', encoding='utf-8') as file:
    for line in file:
        entry = json.loads(line)
        word, pos = entry.get('word', ''), POS.get(entry.get('pos'))
        if entry.get('lang_code') != 'en' or not pos or word != word.lower():
            continue
        glosses = []
        for sense in entry.get('senses', []):
            for sample in sense.get('examples') or []:
                en, vi = (sample.get('text') or '').strip(), (sample.get('translation') or '').strip()
                if en and vi and 3 <= len(en.split()) <= 14 and len(en) <= 90 and len(vi) <= 140 and not BLOCK.search(en) and '\n' not in vi + en:
                    sense_examples[word][pos].append((en[0].upper() + en[1:] + ('' if en[-1] in '.?!' else '.'), vi[0].upper() + vi[1:] + ('' if vi[-1] in '.?!' else '.')))
            text = (sense.get('glosses') or [''])[0]
            text = re.sub(r'\([^()]*\)', '', text)
            text = re.sub(r'\s+', ' ', text).strip(' .;,:')
            # Bỏ mục chỉ trỏ sang dạng khác ("Số nhiều của ...").
            if text and len(text) <= 70 and not re.search(r'(?i)(số nhiều|quá khứ|phân từ|ngôi thứ|cách viết|dạng) .*của', text):
                glosses.append(text[0].lower() + text[1:])
        if glosses:
            old = senses[word].get(pos, [])
            senses[word][pos] = old + [g for g in glosses if g not in old]


# Định nghĩa NGSL mơ hồ hoặc luật đoán trượt: chốt tay từ loại chính cho các từ thông dụng hay bị nhầm.
PRIMARY = {'right': 'adj', 'even': 'adv', 'first': 'adj', 'last': 'adj', 'present': 'n', 'toward': 'prep', 'far': 'adj', 'other': 'adj', 'old': 'adj', 'over': 'prep',
           'record': 'n', 'difference': 'n', 'film': 'n', 'link': 'n', 'despite': 'prep', 'due': 'adj', 'level': 'n', 'fit': 'adj', 'bar': 'n', 'except': 'prep', 'very': 'adv',
           'much': 'adv', 'each': 'det', 'back': 'n', 'light': 'adj', 'close': 'adj', 'still': 'adv', 'just': 'adv', 'fine': 'adj', 'kind': 'n'}


def primary_pos(word, definition):
    """Từ loại chính của từ khi học: theo định nghĩa tiếng Anh của NGSL, vì định nghĩa, nghĩa tiếng Việt
    và câu ví dụ phải cùng nói về một nghĩa. Không đoán được thì lấy từ loại đứng đầu trong từ điển."""
    if word in CURATED:
        return CURATED[word][0]
    have = senses.get(word, {})
    d = definition.lower().strip()
    guess = PRIMARY.get(word)
    if guess:
        return guess if guess in have else next(iter(have), None)
    if re.match(r'(to|in) (a|an) .*(degree|extent|way|manner)|^(in|with|by) (a|an|the)? ?[a-z ]*(way|manner)|^very\b|^(at|for) (a|an|the)? ?[a-z ]*(time|moment)\b|^(often|usually|really|only)\b', d):
        guess = 'adv'
    elif d.startswith('to '):
        guess = 'v'
    elif re.match(r'^(having|relating to|related to|describing|of or|of a|of an|able|full of|without|being|with a|not |showing|used to describe|connected|suitable|likely|very |most |more )', d):
        guess = 'adj'
    elif re.match(r'^(a|an|the|someone|somebody|something|one who|person|people|place|state|act|group|amount|thing|part|time|period|number|set|way|type|kind|idea|activity|action|fact|quality|condition|process|piece|area|use|result|use of|feeling|situation|system)\b', d):
        guess = 'n'
    elif re.match(r'^(used|a word)\b', d):
        guess = next((p for p in ('prep', 'conj', 'pron', 'det', 'adv', 'intj', 'num') if p in have), None)
    return guess if guess in have else next(iter(have), None)


def meaning(word, definition=''):
    """Chỉ nghĩa của từ loại chính (từ loại khác dễ gây nhầm khi mới học), gọn: nghĩa đầu, thêm nghĩa hai nếu ngắn."""
    main = primary_pos(word, definition)
    if word in CURATED:
        return f'({main}) {CURATED[word][1]}'
    glosses = senses.get(word, {}).get(main, [])
    if not glosses:
        return ''
    text = glosses[0]
    if len(glosses) > 1 and len(text) + len(glosses[1]) <= 48:
        text += '; ' + glosses[1]
    return f'({main}) {text}'


# ---------- Dạng của động từ: V1 V2 V3 V-ing ----------
IRREGULAR = {}
for row in """arise arose arisen|awake awoke awoken|bear bore borne|beat beat beaten|become became become|begin began begun|bend bent bent|bet bet bet|bind bound bound|bite bit bitten|bleed bled bled|blow blew blown|break broke broken|breed bred bred|bring brought brought|build built built|burst burst burst|buy bought bought|cast cast cast|catch caught caught|choose chose chosen|cling clung clung|come came come|cost cost cost|creep crept crept|cut cut cut|deal dealt dealt|dig dug dug|do did done|draw drew drawn|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feed fed fed|feel felt felt|fight fought fought|find found found|flee fled fled|fly flew flown|forbid forbade forbidden|forget forgot forgotten|forgive forgave forgiven|freeze froze frozen|get got got|give gave given|go went gone|grow grew grown|hang hung hung|have had had|hear heard heard|hide hid hidden|hit hit hit|hold held held|hurt hurt hurt|keep kept kept|know knew known|lay laid laid|lead led led|leave left left|lend lent lent|let let let|light lit lit|lose lost lost|make made made|mean meant meant|meet met met|pay paid paid|put put put|quit quit quit|read read read|ride rode ridden|ring rang rung|rise rose risen|run ran run|say said said|see saw seen|seek sought sought|sell sold sold|send sent sent|set set set|shake shook shaken|shine shone shone|shoot shot shot|show showed shown|shrink shrank shrunk|shut shut shut|sing sang sung|sink sank sunk|sit sat sat|sleep slept slept|slide slid slid|speak spoke spoken|speed sped sped|spend spent spent|spin spun spun|split split split|spread spread spread|spring sprang sprung|stand stood stood|steal stole stolen|stick stuck stuck|strike struck struck|swear swore sworn|sweep swept swept|swim swam swum|swing swung swung|take took taken|teach taught taught|tear tore torn|tell told told|think thought thought|throw threw thrown|wake woke woken|wear wore worn|win won won|wind wound wound|write wrote written|hang hung hung|forecast forecast forecast|broadcast broadcast broadcast""".split('|'):
    base, v2, v3 = row.split()
    IRREGULAR[base] = (v2, v3)
PREFIXES_V = ('over', 'under', 'up', 'out', 're', 'mis', 'with', 'for', 'be')
IRREGULAR['get'] = ('got', 'got / gotten')


def verb_forms(word, variants):
    """[V1, V2, V3, V-ing] của một động từ; bất quy tắc tra bảng, còn lại tự chia (ưu tiên dạng có sẵn trong danh sách từ)."""
    ing = next((f for f in variants if f != word and f.endswith('ing') and f.startswith(word[:max(2, len(word) - 2)])), None)
    if not ing:
        ing = word[:-2] + 'ying' if word.endswith('ie') else word[:-1] + 'ing' if word.endswith('e') and not word.endswith('ee') else word + 'ing'
    irregular = IRREGULAR.get(word)
    if not irregular:
        for prefix in PREFIXES_V:
            if word.startswith(prefix) and word[len(prefix):] in IRREGULAR and len(word) > len(prefix) + 2:
                irregular = tuple(prefix + f if i == 0 or ' ' not in f else f for i, f in enumerate(IRREGULAR[word[len(prefix):]]))
                break
    if irregular:
        return [word, irregular[0], irregular[1], ing]
    done = next((f for f in variants if f != word and f.endswith('ed') and f.startswith(word[:max(2, len(word) - 2)])), None)
    if not done:
        done = word + 'd' if word.endswith('e') else word[:-1] + 'ied' if re.search(r'[^aeiou]y$', word) else word + 'ed'
    return [word, done, done, ing]


# ---------- Họ từ (MorphyNet) ----------
SUFFIXES = {'er', 'or', 'ist', 'ion', 'ation', 'tion', 'ment', 'ness', 'ity', 'ance', 'ence', 'al', 'ial', 'ful', 'less', 'able', 'ible', 'ive', 'ative', 'ous', 'y', 'ly', 'ic', 'ical', 'ize', 'ise', 'en', 'ee', 'ant', 'ent', 'hood', 'ship', 'th', 'ency', 'ancy', 'ability'}
PREFIXES = {'un', 'in', 'im', 'il', 'ir', 'dis', 'mis', 're', 'non'}
TAGS = {'N': 'n', 'V': 'v', 'J': 'adj', 'R': 'adv'}
# Độ thông dụng đếm trên kho câu Tatoeba: dùng để loại thành viên họ từ quá hiếm.
seen_in_corpus = Counter()
for line in bz2.open(words_dir / 'eng.bz2', 'rt', encoding='utf-8'):
    seen_in_corpus.update(re.findall(r"[a-z]+", line.rstrip('\n').rsplit('\t', 1)[-1].lower()))
MIN_COUNT = 8
# Cặp có liên hệ hình thái nhưng nghĩa đã tách xa, dạy chung dễ gây hiểu nhầm.
UNRELATED = {('import', 'important'), ('import', 'importance'), ('new', 'news'), ('hard', 'hardly'), ('late', 'lately'), ('apart', 'apartment'), ('depart', 'department'), ('bus', 'business'), ('busy', 'business'), ('organ', 'organize'), ('organ', 'organization'), ('sever', 'several'), ('gener', 'general'), ('per', 'person'), ('person', 'personnel'), ('off', 'officer'), ('mess', 'message'), ('pass', 'passion'), ('car', 'carer'), ('numb', 'number'), ('corn', 'corner'), ('butt', 'butter'), ('moth', 'mother'), ('broth', 'brother'), ('sum', 'summer'), ('wint', 'winter'), ('flow', 'flower'), ('let', 'letter'), ('mat', 'matter'), ('ear', 'early'), ('on', 'only'), ('even', 'event'), ('even', 'evening'), ('rat', 'rather'), ('quart', 'quarter'), ('count', 'country'), ('count', 'county'), ('part', 'party'), ('stud', 'study'), ('hum', 'human'), ('plan', 'planet'), ('us', 'user')}

children, parents = defaultdict(list), defaultdict(list)
for line in read('morphy.tsv').splitlines():
    cells = line.split('\t')
    if len(cells) != 6:
        continue
    base, derived, _, tag, affix, kind = cells
    if tag not in TAGS or base != base.lower() or derived != derived.lower() or not re.fullmatch(r'[a-z]+', derived):
        continue
    if kind == 'suffix':
        ok = affix in SUFFIXES and derived.startswith(base[:max(3, len(base) - 2)])
    else:
        ok = affix in PREFIXES and derived == affix + base and affix != 're'
    # Chỉ giữ từ có cả nghĩa tiếng Việt lẫn phiên âm: loại được phần lớn từ hiếm.
    if ok and derived in senses and derived in ipa and len(base) >= 3 and seen_in_corpus[derived] >= MIN_COUNT and (base, derived) not in UNRELATED:
        children[base].append((derived, TAGS[tag]))
        parents[derived].append(base)

listed = set(headwords)


def family(word):
    root = word
    for _ in range(2):
        root = next((p for p in parents.get(root, []) if p in listed and len(p) < len(root)), root)
    found, queue = {}, [(root, 0)]
    while queue:
        base, depth = queue.pop(0)
        for derived, pos in children.get(base, []):
            if derived not in found and derived != root:
                found[derived] = pos
                if depth < 1:
                    queue.append((derived, depth + 1))
    if len(found) < 2:
        return None
    members = sorted(found, key=lambda w: -seen_in_corpus[w])[:7]
    root_pos = primary_pos(root, definitions.get(root, '')) or 'n'

    def first(w, pos):
        return (senses.get(w, {}).get(pos) or next(iter(senses.get(w, {}).values()), ['']))[0]

    return [[root, root_pos, first(root, root_pos)]] + [[w, found[w], first(w, found[w])] for w in members]


# ---------- Câu ví dụ song ngữ (Tatoeba) ----------
links = defaultdict(list)
for line in bz2.open(words_dir / 'links.bz2', 'rt', encoding='utf-8'):
    a, b = line.split('\t')
    links[a].append(b.strip())
vie = {c[0]: c[2] for c in (l.rstrip('\n').split('\t') for l in bz2.open(words_dir / 'vie.bz2', 'rt', encoding='utf-8')) if len(c) >= 3}
pairs = []
for line in bz2.open(words_dir / 'eng.bz2', 'rt', encoding='utf-8'):
    cells = line.rstrip('\n').split('\t')
    if len(cells) < 3 or cells[0] not in links:
        continue
    text = cells[2]
    other = next((vie[i] for i in links[cells[0]] if i in vie), None)
    if other and 3 <= len(text.split()) <= 14 and len(text) <= 90 and not BLOCK.search(text) and '"' not in text:
        pairs.append((text, other))
# Câu toàn từ thông dụng và vừa phải (khoảng 7 từ) lên trước.
common = {f for list_ in (ngsl_forms, nawl_forms) for variants in list_.values() for f in variants} | set(ngsl_forms) | {'tom', 'mary', "i'm", "don't", "it's", 'has', 'had', 'was', 'were', 'did', 'does'}
unknown = lambda text: sum(t not in common for t in re.findall(r"[a-z']+", text.lower()))
pairs.sort(key=lambda p: (unknown(p[0]), abs(len(p[0].split()) - 7), p[0]))
by_token = defaultdict(list)
for en, vi in pairs:
    for token in set(re.findall(r"[a-z']+", en.lower())):
        if len(by_token[token]) < 200:
            by_token[token].append((en, vi))

used = set()
SUBJECT = set("i you we they he she it who tom mary to not don't doesn't didn't can could will would shall should may might must let please and or never always just also".split())
DETERMINER = set("the a an my your his her our their its this that these those some any no every each another much many more most few little several both all what which whose".split())
LINKING = set("is are was were am be been being 's 're 'm very so too quite really more most not feel feels felt look looks looked seem seems seemed become becomes became get gets got stay stays remain remains sound sounds taste tastes smell smells".split())


def fits(pos, tokens, i):
    """Từ ở vị trí i của câu có đang đóng vai từ loại pos không (đoán theo từ đứng trước)."""
    before = tokens[i - 1] if i else ''
    before2 = tokens[i - 2] if i > 1 else ''
    if pos == 'v':
        return before in SUBJECT or (tokens[i].endswith(('ed', 'ing')) and before not in DETERMINER) or before.endswith("n't")
    if pos == 'n':
        return before in DETERMINER or before in ('of', 'for', 'with', 'in', 'on', 'at')
    if pos == 'adj':
        return before in LINKING or before in DETERMINER or (before2 in LINKING and before in ('a', 'an', 'the'))
    if pos == 'adv':
        return before not in DETERMINER and before not in SUBJECT
    if pos == 'prep':
        return before not in SUBJECT and before not in DETERMINER
    return True


def examples(word, pos, count=3):
    """Tối đa count câu dùng đúng từ ở đúng từ loại; ưu tiên câu chưa dùng cho từ khác."""
    chosen = []
    for reuse in (False, True):
        for token in [word] + forms[word]:
            for pair in by_token.get(token, []):
                if len(chosen) == count:
                    break
                if pair in chosen or pair[1] in [c[1] for c in chosen] or (not reuse and pair[0] in used):
                    continue
                words_in = re.findall(r"[a-z']+", pair[0].lower())
                at = [k for k, t in enumerate(words_in) if t == token]
                if at and (not pos or fits(pos, words_in, at[0])):
                    chosen.append(pair)
        if len(chosen) == count:
            break
    # Thiếu thì bổ sung câu của Wiktionary cho đúng từ loại đang học (có ghi sẵn nghĩa tiếng Việt).
    if pos and len(chosen) < count:
        pattern = re.compile(r'\b(' + '|'.join(map(re.escape, [word] + forms[word])) + r')\b', re.I)
        for pair in sense_examples.get(word, {}).get(pos, []):
            if len(chosen) < count and pattern.search(pair[0]) and pair not in chosen and pair[1] not in [c[1] for c in chosen]:
                chosen.append(pair)
    for pair in CURATED.get(word, [0, 0, []])[2]:
        if len(chosen) < count and pair not in chosen and pair[1] not in [c[1] for c in chosen]:
            chosen.append(tuple(pair))
    used.update(p[0] for p in chosen)
    return [list(p) for p in chosen]


# Từ chức năng đã học trong bài ngữ pháp, không đưa vào hàng đợi từ mới.
FUNCTION = set('the be and of to a in have it you he for they not that we on with this i do as at she but from by will or say go so all if one would about can which there more who when your some them me what its his no our us my him her their an is are was were than then these those such into onto upon shall should may might must could'.split())

words = []
for word in headwords:
    item = {'w': word, 'f': forms[word][1:8]}
    definition = definitions.get(word, '')
    pos = primary_pos(word, definition)
    shown = examples(word, pos)
    for key, value in (('i', ipa.get(word, '')), ('v', meaning(word, definition)), ('d', definition), ('x', shown[0] if shown else None), ('e', shown[1:]), ('m', family(word))):
        if value:
            item[key] = value
    if pos == 'v':
        item['t'] = verb_forms(word, forms[word])
    if word in FUNCTION:
        item['s'] = 1
    if word not in ngsl_forms:
        item['a'] = 1  # từ học thuật (NAWL), xếp sau mọi từ thông dụng
    words.append(item)

# ---------- Giáo trình VOA Let's Learn English – Level 1 ----------


def plain(fragment):
    fragment = re.sub(r'<script.*?</script>|<style.*?</style>', '', fragment, flags=re.S)
    fragment = re.sub(r'</(p|h\d|div|li|tr)>|<br\s*/?>', '\n', fragment)
    text = html.unescape(re.sub(r'<[^>]+>', '', fragment)).replace('\xa0', ' ').replace('​', '')
    return [re.sub(r'\s+', ' ', l).strip() for l in text.split('\n') if l.strip()]


def first_source(page, tag_attr):
    match = re.search(tag_attr + r'.*?<source src="([^"]+)"', page, flags=re.S)
    return html.unescape(match.group(1)) if match else ''


SPEAKER = re.compile(r"^((?:[A-Z][A-Za-z.'’]*)(?:(?: and | & | )[A-Z][A-Za-z.'’]*){0,3})\s*:\s*(.+)$")
STOP = re.compile(r'(?i)^(share|start quiz|start the quiz.*|.*\bquiz\b.*|words in this story|new words|writing|learning strategy|now it.s your turn.*|download.*|_{3,})$')
lessons = []
for n in range(1, 53):
    page = (voa_dir / f'{n:02d}.html').read_text(encoding='utf-8')
    url = (voa_dir / f'{n:02d}.url').read_text().strip()
    title = html.unescape(re.search(r'<title>(.*?)</title>', page, flags=re.S).group(1)).strip()
    title = re.sub(r"(?i)^let.s learn english\s*[-–:]?\s*(level 1\s*[-–:]?\s*)?", '', title)
    title = re.sub(r'(?i)^lesson \d+\s*[:\-–]?\s*', '', title).strip() or f'Lesson {n}'
    videos = re.findall(r'<video\b[^>]*data-sdktitle="([^"]*)"[^>]*>\s*<source src="([^"]+)"', page)
    # Vài trang chỉ khai luồng HLS (trình duyệt không phát thẳng được): đổi sang bản MP4 cùng tên.
    mp4 = lambda u: u.replace('voa-video-hls-ns', 'voa-video-ns').replace('_master.m3u8', '.mp4').replace('_hq.mp4', '_mobile.mp4')
    video = {html.unescape(t): mp4(html.unescape(u)) for t, u in videos}
    speaking = next((u for t, u in video.items() if 'speaking' in t.lower()), '')
    pronunciation = next((u for t, u in video.items() if 'pronunc' in t.lower()), '')
    main = next((u for t, u in video.items() if 'speaking' not in t.lower() and 'pronunc' not in t.lower()), '')
    audio = first_source(page, r'<audio class="video-js">')

    body = page[page.find('id="article-content"'):]
    text = plain(body[:body.find('class="media-block-wrap') if 'class="media-block-wrap' in body else len(body)])
    start = next((i for i, l in enumerate(text) if SPEAKER.match(l)), None)
    dialogue, notes = [], []
    if start is not None:
        misses = 0
        for line in text[start:]:
            if STOP.match(line):
                break
            said = SPEAKER.match(line)
            word = re.match(r'^\*+\s*(.+?)\s*[-–]\s*((?:n|v|adj|adv|prep|exp|interj|pron)\b.*)$', line)
            if word:
                notes.append([word.group(1), word.group(2)])
            elif said:
                dialogue.append([said.group(1), said.group(2).replace('*', '')])
                misses = 0
            elif line.startswith('(') or line.startswith('['):
                dialogue.append(['', line.replace('*', '')])
            else:
                misses += 1
                if misses > 3:
                    break
    lessons.append({'n': n, 'title': title, 'url': url, 'audio': audio, 'video': main, 'speaking': speaking, 'pronunciation': pronunciation, 'lines': dialogue, 'notes': notes})

target.mkdir(parents=True, exist_ok=True)
for name, data in (('words.json', words), ('voa.json', lessons)):
    (target / name).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

print('từ:', len(words), '| có nghĩa Việt:', sum('v' in w for w in words), '| phiên âm:', sum('i' in w for w in words),
      '| ví dụ:', sum('x' in w for w in words), '| họ từ riêng:', len({w['m'][0][0] for w in words if 'm' in w}))
print('bài VOA:', len(lessons), '| thiếu hội thoại:', [l['n'] for l in lessons if len(l['lines']) < 5], '| thiếu audio:', [l['n'] for l in lessons if not l['audio']])
print('số dòng:', [len(l['lines']) for l in lessons])
