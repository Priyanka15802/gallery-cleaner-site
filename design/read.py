#!/usr/bin/env python3
"""Makes public/read/: one page per language, on which somebody who grew up with it
reads every line of the app and tells us which ones sound wrong.

    python3 design/read.py ../gallery-cleaner

Needs Pillow. The lines, pictures and store texts come from the app's repository, so run
it again after its words have changed. A number stays with its line for good, also when
lines come and go, so that an answer to an older page is still understood: the numbers
are kept in design/read_numbers.json, and a new line gets the next free one. The line's
name in the app stands in the page as the id of its number.
"""
import html
import json
import pathlib
import re
import shutil
import sys

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "public" / "read"
NUMBERS = HERE / "read_numbers.json"
APP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "../gallery-cleaner").resolve()

LANGUAGES = {
    "hi": ("Hindi", "हिन्दी"),
    "mr": ("Marathi", "मराठी"),
    "gu": ("Gujarati", "ગુજરાતી"),
    "bn": ("Bengali", "বাংলা"),
    "ta": ("Tamil", "தமிழ்"),
    "te": ("Telugu", "తెలుగు"),
}

# The page's parts, in the order in which a person meets them: title, the beginnings of
# the names of the lines, and the pictures that show them.
PARTS = [
    ("The first screens", ["welcome", "permission"], ["welcome", "permission", "permission_some"]),
    ("While it looks through the photos", ["shelvesTitle", "scan", "behind", "first", "notice"], ["scan_start", "scan", "scan_notice", "scan_warm"]),
    ("The shelves", ["newSince", "shelf", "nothing", "calm", "devotionalNote", "notSureNote", "protectedNote", "copiesNote", "festival"], ["shelves", "nothing_found"]),
    ("Looking at the pictures and choosing", ["review", "notSureTick", "image", "why", "reason", "guard", "swipe"], ["review", "review_not_sure_groups", "large_view", "review_copies", "swipe"]),
    ("Moving pictures to the bin", ["confirm", "cancel", "move", "all", "someFailed", "done", "kept", "rating", "share", "more"], ["confirm", "done", "done_more", "review_eleven", "everything", "done_kept", "share_card"]),
    ("The bin", ["bin", "backToShelves", "tryAgain"], ["bin"]),
    ("Where the space is, old screenshots, posters, news, videos", ["space", "screenshots", "posters", "news", "video"], ["space", "screenshots", "posters", "news", "videos"]),
    ("Their own photos: those that look alike, and blurred ones", ["fromChats", "own", "alike", "blurred"], ["year_line", "alike_ticked", "blurred"]),
    ("The year in forwards", ["year"], ["year", "year_card"]),
    ("Pro, which costs money once", ["pro"], ["pro"]),
    ("Settings, reminders and privacy", ["settings", "reminder", "privacy", "erase"], ["settings"]),
    ("How it works, and how to get fewer forwards", ["how", "source"], ["how", "source"]),
]

# What we are least sure about. Each: what it is about, the lines it is in (the first one
# is shown as it stands in the app today), and what else it could be. From the readings in
# docs/input/<language>.md of the app's repository.
QUESTIONS = {
    "hi": [
        ("The bin, where pictures wait for 30 days before they are gone. Does your phone's gallery use another word?", ["binTitle", "reviewMove"], []),
        ("The word for a group of pictures that belong together. Would your mother know what is meant?", ["reviewEmpty"], []),
        ("The shelf with bills, papers and your own photos, which the app never touches", ["shelfProtected"], ["सुरक्षित रखी तस्वीरें"]),
        ("Touching a picture to choose it", ["reviewHint"], ["छूकर → दबाकर", "छूकर → टैप करके"]),
        ("A button. It keeps one picture for good, and the app never picks it again", ["reviewKeep"], []),
        ("A button. It deletes for good what is in the bin. Is that clear before you press it?", ["binEmptyNow"], ["बिन अभी ख़ाली करें"]),
        ("A button that takes back the last step", ["swipeUndo"], []),
        ("What it costs", ["proOnce"], []),
        ("The name of a card with the year's numbers, to share with the family", ["yearTitle"], []),
        ("Our motto, under the name of the app", ["=taglineHi"], []),
    ],
    "mr": [
        ("A picture that somebody forwarded", ["reviewTickOne"], ["ही इमेज → हे चित्र", "ही इमेज → हा फोटो"]),
        ("A group of pictures that belong together", ["reviewEmpty"], ["शेल्फमध्ये → कप्प्यामध्ये"]),
        ("Touching a picture to choose it", ["reviewHint"], ["स्पर्श करून → टॅप करून", "स्पर्श करून → दाबून"]),
        ("The shelf that you should look through yourself, because the app is not sure. Does it sound short with people?", ["shelfNotSure"], ["एकदा पाहून घ्या", "तुम्ही पाहून ठरवा"]),
        ("A button. After it, nothing is chosen any more", ["reviewUntickAll"], ["सगळ्यांची निवड रद्द करा", "सगळ्यांवरची खूण काढा"]),
        ("A button that takes back the last step", ["swipeUndo"], ["पूर्ववत करा", "आधीसारखे करा"]),
        ("One quiet notice after a festival", ["remindersTitle"], ["सणानंतर आठवण करून देणे", "सणानंतरची सूचना"]),
        ("The shelf with bills, papers and your own photos, which the app never touches", ["shelfProtected"], ["जपून ठेवलेल्या इमेज", "सुरक्षित ठेवलेले फोटो"]),
        ("Mother's Day, Father's Day, Friendship Day", ["@mothers_day", "@fathers_day", "@friendship_day"], ["मदर्स डे, फादर्स डे, फ्रेंडशिप डे"]),
        ("“Look” in the whole app: पाहा, as now, or the spoken बघा?", ["scanNothingPicked"], ["पाहा → बघा"]),
        ("Our motto, under the name of the app", ["=taglineMr"], ["फॉरवर्ड साफ, आठवणी जपून."]),
    ],
    "gu": [
        ("The bin, where pictures wait for 30 days before they are gone. What does your phone's gallery call it?", ["binTitle", "reviewMove"], ["રિસાઇકલ બિન"]),
        ("Touching a picture to choose it", ["reviewHint"], ["અડકીને → ટચ કરીને", "અડકીને → દબાવીને"]),
        ("A group of pictures that belong together", ["reviewEmpty"], ["ખાનામાં → શેલ્ફમાં"]),
        ("The same picture, saved more than once. Or does કોપી sound like a school notebook?", ["shelfCopies"], ["એકસરખી તસવીરો"]),
        ("What it costs", ["proOnce"], ["પૈસા ફક્ત એક જ વાર ભરવાના.", "એક જ વાર ચુકવણી."]),
        ("1 January. The Gujarati New Year after Diwali is another day", ["@new_year"], []),
        ("14 January", ["@makar_sankranti"], ["ઉત્તરાયણ (મકરસંક્રાંતિ)"]),
        ("The two Eids", ["@eid_al_fitr", "@eid_al_adha"], ["રમઝાન ઈદ, બકરી ઈદ"]),
        ("The shelf with pictures of faith. Is it right for every faith, not only for one?", ["shelfDevotional", "reasonDevotionalText"], []),
        ("A real photo, taken with a camera", ["guardFaceInPhoto"], ["સાચો → અસલી"]),
        ("A button. It deletes for good what is in the bin. Is that clear before you press it?", ["binEmptyNow"], ["બિન ખાલી કરો"]),
        ("A button that takes back the last step", ["swipeUndo"], ["પૂર્વવત્ કરો"]),
        ("Our motto, under the name of the app", ["=taglineGu"], ["ફોરવર્ડ સાફ, યાદો સલામત."]),
    ],
    "bn": [
        ("The bin, where pictures wait for 30 days before they are gone. What does your phone's gallery call it?", ["binTitle", "reviewMove"], ["রিসাইকেল বিন"]),
        ("A group of pictures that belong together", ["reviewEmpty"], ["তাকে → ভাগে"]),
        ("The shelf with quotes and verses. Does বাণী sound too holy?", ["shelfQuotes"], ["ভালো কথা ও শায়েরি", "উক্তি ও শায়েরি"]),
        ("The shelf with bills, papers and your own photos, which the app never touches", ["shelfProtected"], ["যত্নে রাখা ছবি"]),
        ("1 January. Would people think of Poila Baishakh?", ["@new_year"], ["ইংরেজি নববর্ষ"]),
        ("14 January", ["@makar_sankranti"], ["পৌষ সংক্রান্তি"]),
        ("Holi, and the last day of Durga Puja", ["@holi", "@dussehra"], ["দোলযাত্রা", "বিজয়া দশমী"]),
        ("Numbers: should the app write 30 or ৩০?", ["binHintPick"], ["৩০ দিন"]),
        ("A button that means “no, leave it”", ["cancel"], ["না, থাক", "বাতিল করুন"]),
        ("What it costs", ["proOnce"], ["শুধু একবার টাকা দিলেই হবে।"]),
        ("One quiet notice after a festival", ["remindersDetail"], ["নোটিস → নোটিফিকেশন", "নোটিস → বিজ্ঞপ্তি"]),
        ("Our motto, under the name of the app. Can স্মৃতি থাক be heard as “never mind the memories”?", ["=taglineBn"], ["ফরওয়ার্ড সাফ, স্মৃতি থাকুক কাছে।"]),
    ],
    "ta": [
        ("The bin, where pictures wait for 30 days before they are gone. What does your phone's gallery call it?", ["binTitle", "reviewMove"], ["மறுசுழற்சித் தொட்டி"]),
        ("A button. After it, nothing is ticked any more. Can it be heard as “take everything”?", ["reviewUntickAll"], ["எல்லா டிக்கையும் எடுத்துவிடவும்", "டிக் அனைத்தையும் அகற்றவும்"]),
        ("Pro, the part that costs money. Does it read as “bro”?", ["proTitle"], ["ப்ரோ → Pro"]),
        ("What it costs", ["proOnce"], ["ஒருமுறை பணம் கட்டினால் போதும்.", "ஒருமுறை பணம் செலுத்தினால் போதும்."]),
        ("A button that takes back the last step", ["swipeUndo"], ["பழையபடி"]),
        ("A button: keep this picture", ["swipeKeep"], ["வைக்கவும்", "வேண்டும்"]),
        ("The first sentence anybody reads", ["welcomeLine"], ["கேலரி முழுக்க ஃபார்வர்டுகள். வாங்க, சுத்தம் செய்யலாம்."]),
        ("The shelf with quotes and verses", ["shelfQuotes"], ["தத்துவங்கள்", "நல்ல வார்த்தைகள்"]),
        ("A group of pictures that belong together", ["reviewEmpty"], ["இந்தப் பிரிவில் → இந்த வகையில்"]),
        ("The shelf with pictures of faith. Is it right for every faith, not only for one?", ["shelfDevotional"], ["இறை வழிபாடு"]),
        ("1 January. Would people think of the Tamil New Year in April?", ["@new_year"], ["ஆங்கிலப் புத்தாண்டு"]),
        ("The end of Navaratri", ["@dussehra"], ["ஆயுத பூஜை", "சரஸ்வதி பூஜை"]),
        ("The word for “app”. Does ஆப்பு make anybody smile for the wrong reason?", ["permissionBlocked"], ["ஆப் → செயலி"]),
    ],
    "te": [
        ("A picture that somebody forwarded", ["spaceChats"], ["చిత్రాలు → ఫోటోలు", "చిత్రాలు → ఇమేజ్‌లు"]),
        ("The bin, where pictures wait for 30 days before they are gone. What does your phone's gallery call it?", ["binTitle"], ["రీసైకిల్ బిన్"]),
        ("The button that moves pictures to the bin. Does it sound like throwing, also for a picture of God?", ["reviewMove"], ["బిన్‌కు పంపండి"]),
        ("A group of pictures that belong together", ["reviewEmpty"], ["షెల్ఫ్‌లో → అరలో"]),
        ("The shelf that you should look through yourself, because the app is not sure. Does it sound short with people?", ["shelfNotSure"], ["ఒకసారి చూడండి"]),
        ("The shelf with quotes and verses", ["shelfQuotes"], ["సూక్తులు", "కొటేషన్లు"]),
        ("Why a picture is on the shelf of faith", ["reasonDevotionalText"], ["భక్తి వాక్యాలు", "ప్రార్థన"]),
        ("1 January. Would people think of Ugadi?", ["@new_year"], ["న్యూ ఇయర్"]),
        ("Teachers' Day", ["@teachers_day"], ["గురుపూజోత్సవం"]),
        ("A button that means “no, leave it”", ["cancel"], ["రద్దు చేయండి"]),
        ("A button that takes back the last step", ["swipeUndo"], ["వెనక్కి"]),
        ("A picture of a paper", ["guardDocument"], ["ఇది ఒక డాక్యుమెంట్‌లా ఉంది."]),
        ("How do you spell it: ఖచ్చితంగా or కచ్చితంగా?", ["notSureNote"], ["కచ్చితంగా"]),
        ("Our motto, under the name of the app", ["=taglineTe"], ["ఫార్వర్డ్‌లు పక్కకు, జ్ఞాపకాలు పదిలం."]),
    ],
}

SAMPLE = {
    "number": "26", "count": "26", "size": "11 MB", "year": "2026", "chats": "27,134", "total": "300", "done": "165",
    "place": "3", "price": "₹199", "date": "14/1/2027", "app": "Tidymento", "name": "(name)", "words": "…",
}
SPECIAL = {
    "firstInAll": {"number": "32,896"},
    "firstFromChats": {"number": "32,896"},
    "firstFromChatsSize": {"number": "32,896", "size": "3.9 GB"},
    "yearMornings": {"number": "1,240"},
    "yearMorningsMine": {"number": "1,240"},
    "yearAll": {"number": "1,860"},
    "yearAllMine": {"number": "1,860"},
    "reviewTimes": {"number": "6", "count": "6"},
}


def parse(text, at=0, inside=False):
    """The little language of the app's lines: words, {gaps}, and {n, plural, …}."""
    out, plain = [], ""
    while at < len(text):
        c = text[at]
        if c == "}" and inside:
            break
        if c != "{":
            plain += c
            at += 1
            continue
        if plain:
            out.append(plain)
            plain = ""
        head = re.compile(r"\{\s*(\w+)\s*(?:,\s*(plural|select)\s*,)?").match(text, at)
        name, kind = head.group(1), head.group(2)
        at = head.end()
        if not kind:
            at = text.index("}", at) + 1
            out.append((name,))
            continue
        cases = {}
        while True:
            while text[at].isspace():
                at += 1
            if text[at] == "}":
                at += 1
                break
            label = re.compile(r"[=\w]+").match(text, at)
            at = text.index("{", label.end()) + 1
            cases[label.group(0)], at = parse(text, at, True)
            at += 1
        out.append((name, kind, cases))
    if plain:
        out.append(plain)
    return (out, at) if inside else out


def fill(tree, gaps, case=None):
    text = ""
    for part in tree:
        if isinstance(part, str):
            text += part
        elif len(part) == 1:
            text += gaps.get(part[0], "…")
        else:
            cases = part[2]
            text += fill(cases.get(case) or cases.get("other"), gaps, case)
    return text


def plural(tree):
    for part in tree:
        if isinstance(part, tuple) and len(part) == 3 and part[1] == "plural":
            return part[2]
    return None


def shown(key, text, more):
    """The line as a person sees it: once, or once for each number that changes it."""
    tree = parse(text)
    gaps = {**SAMPLE, **more, **SPECIAL.get(key, {})}
    cases = plural(tree)
    if not cases:
        return [fill(tree, gaps)]
    seen = []
    for case in cases:
        own = dict(gaps)
        if case.startswith("="):
            own.update(number=case[1:], count=case[1:])
        line = fill(tree, own, case)
        if line not in seen:
            seen.append(line)
    return seen


def festivals(text):
    return dict(re.findall(r"(\w+)\{([^{}]*)\}", text.split("select,", 1)[1]))


e = html.escape


def page(lang):
    english, own = LANGUAGES[lang]
    l10n = APP / "apps/app/lib/l10n"
    here = json.loads((l10n / f"app_{lang}.arb").read_text(encoding="utf-8"))
    there = json.loads((l10n / "app_en.arb").read_text(encoding="utf-8"))
    brand = json.loads((APP / "brand/brand.json").read_text(encoding="utf-8"))
    days, days_en = festivals(here["festivalName"]), festivals(there["festivalName"])
    keys = [k for k in there if not k.startswith("@")]

    def gaps(lines, names):
        shelves = ", ".join(lines[k] for k in ["shelfFestivals", "shelfBirthdays", "shelfQuotes", "shelfDevotional"])
        return {"shelves": shelves, "name": names["diwali"]}

    mine, theirs = gaps(here, days), gaps(there, days_en)

    def line(key, table, more):
        if key == "privacyContact":
            more = {**more, "name": SAMPLE["name"]}
        return shown(key, table[key], more)

    # Which line stands where, and its number.
    left, order = list(keys), []
    for title, starts, pictures in PARTS:
        found = [k for k in left if any(k == s or (k.startswith(s) and not k[len(s) : len(s) + 1].islower()) or (k.startswith(s) and s in ("reminder", "video")) for s in starts)]
        found = [k for k in found if k != "festivalName"]
        left = [k for k in left if k not in found]
        order.append((title, pictures, found))
    left = [k for k in left if k != "festivalName"]
    assert not left, f"no place for {left}"
    number = json.loads(NUMBERS.read_text(encoding="utf-8"))
    for _, _, found in order:
        for k in found:
            number.setdefault(k, max(number.values(), default=0) + 1)
    NUMBERS.write_text(json.dumps(number, indent=0) + "\n", encoding="utf-8")

    def words(ref):
        if ref.startswith("="):
            return brand[ref[1:]]
        if ref.startswith("@"):
            return days[ref[1:]]
        return line(ref, here, mine)[-1]

    questions = []
    for i, (about, refs, others) in enumerate(QUESTIONS[lang], 1):
        now = "<br />".join(f'<b lang="{lang}">{e(words(r))}</b>' for r in dict.fromkeys(refs))
        choice = ""
        if others:
            rows = "".join(f'<li lang="{lang}">{e(o)}</li>' for o in others)
            choice = f'<p class="or">Or would you say:</p><ul class="or">{rows}</ul>'
        questions.append(f'<li id="q{i}" data-n="Q{i}"><p>{e(about)}</p><p class="now">{now}</p>{choice}</li>')

    parts = []
    pics = OUT / "pictures" / lang
    pics.mkdir(parents=True, exist_ok=True)
    for title, pictures, found in order:
        shots = []
        for name in pictures:
            source = APP / f"apps/app/test/pictures/{name}_{lang}_1x.png"
            picture = Image.open(source).convert("RGB")
            picture.save(pics / f"{name}.webp", quality=82, method=6)
            shots.append(
                f'<img src="pictures/{lang}/{name}.webp" width="{picture.width}" height="{picture.height}" loading="lazy" alt="This part of the app in {english}" />'
            )
        rows = []
        for k in found:
            text = "<br />".join(e(t) for t in line(k, here, mine))
            meant = "<br />".join(e(t) for t in line(k, there, theirs))
            rows.append(f'<li id="{k}" data-n="{number[k]}"><p lang="{lang}">{text}</p><p class="en">{meant}</p></li>')
        parts.append(
            f'<h2>{e(title)}</h2>\n<div class="shots" tabindex="0" role="group" aria-label="Pictures: {e(title)}">{"".join(shots)}</div>\n'
            f'<ol class="lines">\n' + "\n".join(rows) + "\n</ol>"
        )
        if title == "The shelves":
            rows = "".join(f'<li id="festival-{k}" data-n="F{i}"><p lang="{lang}">{e(v)}</p><p class="en">{e(days_en[k])}</p></li>' for i, (k, v) in enumerate(days.items(), 1))
            parts.append(f'<h3>The names of the festivals</h3>\n<ol class="lines days">\n{rows}\n</ol>')

    last = []
    store = APP / f"store/words/{lang}/google"
    if store.is_dir():
        rows, i = [], 0
        for name in ["title", "short_description", "full_description", "pro_title", "pro_description"]:
            text = (store / f"{name}.txt").read_text(encoding="utf-8").strip()
            text = re.sub(r"\{(\w+)\}", lambda m: str(brand.get(m.group(1), "…")), text)
            for block in re.split(r"\n\s*\n", text):
                i += 1
                rows.append(f'<li id="store-{i}" data-n="S{i}"><p lang="{lang}">{e(block.strip()).replace(chr(10), "<br />")}</p></li>')
        last.append(
            "<h2>If you have ten more minutes: the text in the app store</h2>\n"
            "<p>People read this before they decide whether to take the app. The first part counts most.</p>\n"
            f'<ol class="lines">\n' + "\n".join(rows) + "\n</ol>"
        )
    if lang == "hi":
        last.append('<h2>And our website</h2>\n<p>It is in Hindi too: <a href="../hi/index.html" lang="hi">tidymento.app</a>. If a sentence sounds wrong there, copy it and send it.</p>')

    minutes = "about 20 minutes"
    title = f"Does our {english} sound right?"
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <!-- This line stays: the page is for the people we ask, not for searches. Made by design/read.py. -->
    <meta name="robots" content="noindex" />
    <title>{title} | Tidymento</title>
    <meta name="description" content="Read our app in {english} and tell us which words sound wrong." />
    <link rel="canonical" href="https://tidymento.app/read/{lang}.html" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Tidymento" />
    <meta property="og:title" content="{title}" />
    <meta property="og:description" content="Read our app in {english} and tell us which words sound wrong." />
    <meta property="og:url" content="https://tidymento.app/read/{lang}.html" />
    <meta property="og:image" content="https://tidymento.app/share-en.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="../icon-180.png" type="image/png" sizes="180x180" />
    <link rel="apple-touch-icon" href="../icon-180.png" />
    <link rel="stylesheet" href="../site.css" />
    <link rel="stylesheet" href="read.css" />
  </head>
  <body>
    <a class="skip" href="#main">Skip to the text</a>
    <header class="top">
      <div class="wrap">
        <span class="brand"><img src="../icon-180.png" alt="" width="40" height="40" />Tidymento</span>
        <span class="lang" lang="{lang}">{own}</span>
      </div>
    </header>
    <main id="main" class="wrap">
<div class="text">
<h1>{title}</h1>
<p class="lead">Thank you for helping. Tidymento clears forwarded pictures out of a phone’s gallery. A computer wrote its {english}. We would like it to sound the way you talk at home.</p>
<ol>
  <li><strong>Read.</strong> The pictures show where the words stand in the app. The small line below each one says what it should mean. It takes {minutes}, and you can stop at any time.</li>
  <li><strong>Something sounds wrong, stiff or unclear?</strong> Send its number and how you would say it, in the chat where you got this link. Like this: <span class="example">57: your words</span></li>
  <li><strong>A line that is fine</strong> needs nothing.</li>
</ol>
<p>Think of somebody of 55 who has never read about phones: would they understand it at once, and does it sound friendly?</p>
<p class="note">The numbers and names in the lines are only examples. The app adds the real ones. A grey box in a picture stands for the app’s name or icon.</p>

<h2>Please start with these {len(questions)}</h2>
<p>Here we are not sure ourselves. If you only have five minutes, these help us most. Send “Q3: the second one”, or your own words.</p>
<ol class="lines questions">
{chr(10).join(questions)}
</ol>

{chr(10).join(parts)}

{chr(10).join(last)}

<h2>That was everything</h2>
<p>Thank you! This page keeps nothing and sends nothing. What you write goes only to the person who sent you the link.</p>
</div>
    </main>
    <footer>
      <div class="wrap">
        <p class="note">Tidymento. This page is for the people we asked, and it will be taken away again.</p>
      </div>
    </footer>
  </body>
</html>
""", sum(len(found) for _, _, found in order), len(questions)


def main():
    for lang in LANGUAGES:
        page(lang)  # Stops here, with the old pages in place, if a new line has no part yet.
    if OUT.exists():
        for old in OUT.iterdir():
            if old.name != "read.css":
                shutil.rmtree(old) if old.is_dir() else old.unlink()
    OUT.mkdir(parents=True, exist_ok=True)
    for lang in LANGUAGES:
        text, lines, questions = page(lang)
        (OUT / f"{lang}.html").write_text(re.sub(r"\n{3,}", "\n\n", text), encoding="utf-8")
        print(lang, lines, "lines,", questions, "questions")


main()
