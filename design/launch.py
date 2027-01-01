#!/usr/bin/env python3
"""Turns the website to the day of the launch: buttons, texts, marks for search engines.

  python3 design/launch.py android                    the Android app is out
  python3 design/launch.py both ADDRESS               both are out; ADDRESS is the App Store page
  python3 design/launch.py android --try FOLDER       the same in a new copy, to look at first

"both" also works later, after "android". Everything is checked before the first file is
written: a sentence that is not found, or a gap that is still open, stops the command. Then
change the table below or fill the gap. With --try, gaps are only named.
"""
import datetime
import json
import re
import shutil
import sys
from pathlib import Path

PLAY = "https://play.google.com/store/apps/details?id=app.tidymento.gallery"
SITE = "https://tidymento.app/"
ROOT = Path(__file__).resolve().parent.parent
GUIDES = ["storage-full", "whatsapp-photos", "deleted-photo", "parents-phone"]
# These say noindex for good, and so does everything in read/.
HIDDEN = {"404.html", "samples.html", "hi/samples.html", "testers.html", "hi/testers.html"}

STATUS = re.compile(r'<p class="status">.*?</p>')
NOTED_STATUS = re.compile(r'<!-- On release day[^\n]*-->\n' + STATUS.pattern)
MONTHS = {
    "en": "January February March April May June July August September October November December".split(),
    "hi": "जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर".split(),
}


def stop(text):
    sys.exit(f"Nothing was changed. {text}")


def button(lang, both, store):
    """Google's badge as Google drew it, and one line on the phones."""
    up, alt, size = {
        "en": ("", "Get it on Google Play", 'width="217" height="84"'),
        "hi": ("../", "इसे Google Play पर पाएं", 'width="191" height="74"'),
    }[lang]
    if lang == "en":
        phones = "For phones with Android 11 or later."
        iphone = (f'For iPhones with iOS 16 or later: <a href="{store}" rel="noreferrer">Tidymento in the App Store</a>.'
                  if both else "The iPhone app is not out yet.")
    else:
        phones = "एंड्रॉइड 11 या उससे नए फ़ोन के लिए।"
        iphone = (f'iOS 16 या उससे नए आईफ़ोन के लिए: <a href="{store}" rel="noreferrer">App Store में टाइडीमेंटो</a>।'
                  if both else "आईफ़ोन वाला ऐप अभी आया नहीं है।")
    return (f'<div class="get">\n<a class="play" href="{PLAY}" rel="noreferrer">'
            f'<img src="{up}google-play-{lang}.png" alt="{alt}" {size} /></a>\n'
            f'<p>{phones} {iphone}</p>\n</div>')


def between(start, end):
    """What stands from start up to, and without, end."""
    return re.compile(re.escape(start) + ".*?(?=" + re.escape(end) + ")", re.S)


def table(lang, store):
    """page: [(what stands there now, with the Android app out, with both out)]"""
    en = lang == "en"
    get = button(lang, False, store), button(lang, True, store)
    play = f'<a href="{PLAY}" rel="noreferrer">Google Play</a>'
    apple = f'<a href="{store}" rel="noreferrer">App Store</a>'

    def status(text):
        return f'<p class="status">{text}</p>'

    def head(title, new_title, about, new_about):
        """The title and the description, each once for searches and once for shared links."""
        rows = [(f"<title>{title} |", f"<title>{new_title} |"), (f'og:title" content="{title} |', f'og:title" content="{new_title} |')]
        rows += [(f'{tag}description" content="{about}', f'{tag}description" content="{new_about}') for tag in ('name="', 'og:')]
        return [(old, new, new) for old, new in rows]

    changes = {"index": [(STATUS, *get)], "how-it-works": [(STATUS, *get)]}
    last = {
        "storage-full": (
            "Tidymento finds the good morning cards, festival wishes and repeats in your gallery, and moves them to the bin only when you say so.",
            "टाइडीमेंटो आपकी गैलरी में सुप्रभात के कार्ड, त्योहार की शुभकामनाएँ और एक जैसी कॉपी ढूँढता है, और उन्हें बिन में तभी डालता है जब आप कहें।"),
        "whatsapp-photos": (
            "Tidymento sorts the forwards in your gallery, such as good morning cards and festival wishes, and shows why it picked each one.",
            "टाइडीमेंटो गैलरी में आए फ़ॉरवर्ड, जैसे सुप्रभात के कार्ड और त्योहार की शुभकामनाएँ, अलग-अलग रखता है और बताता है कि हर तस्वीर क्यों चुनी गई।"),
        "deleted-photo": (
            "Tidymento clears forwards from your gallery, moves nothing without your tap and puts images in a bin first. It cannot bring back a photo that is gone for good. On Android, moved images are in the app’s Bin. Your gallery’s own bin may not show them, so bring back what you want before you remove the app. On iPhone, they are in Recently Deleted in Photos.",
            "टाइडीमेंटो गैलरी से फ़ॉरवर्ड हटाता है, आपके छुए बिना कुछ नहीं हटाता और तस्वीरें पहले बिन में डालता है। जो फ़ोटो हमेशा के लिए मिट चुकी है, उसे यह वापस नहीं ला सकता। एंड्रॉइड पर बिन में डाली गई तस्वीरें ऐप के बिन में मिलेंगी। हो सकता है कि आपकी गैलरी के अपने बिन में वे न दिखें, इसलिए ऐप हटाने से पहले ज़रूरी तस्वीरें वापस ले आएँ। आईफ़ोन पर वे तस्वीर (Photos) ऐप में ‘हाल ही में डिलीट किए गए’ (Recently Deleted) में मिलेंगी।"),
        "parents-phone": (
            "Tidymento is in Hindi and English, with large text. It finds forwards, and lets your parents decide before anything moves.",
            "टाइडीमेंटो हिन्दी और अंग्रेज़ी में है, बड़े अक्षरों के साथ। यह फ़ॉरवर्ड ढूँढता है, और कुछ भी बिन में डालने से पहले फ़ैसला आपके माँ-पापा पर छोड़ता है।"),
    }
    for page, texts in last.items():
        heading = '<h2 id="tidymento">' + ("Tidymento, our app" if en else "टाइडीमेंटो, हमारा ऐप") + "</h2>"
        new = [f"{heading}\n<p>{texts[0 if en else 1]}</p>\n{g}\n" for g in get]
        changes[page] = [(between('<h2 id="tidymento">', "</div>\n    </main>"), *new)]

    if en:
        changes["index"].append(("the app is being made to work with large text", *["the app works with large text"] * 2))
        changes["privacy"] = [(STATUS, status("The iPhone app is not out yet. What this page says about iPhone describes the app as it is being built."), "")]
        changes["support"] = [(STATUS, status("The iPhone app is not out yet. The steps for iPhone are for when it is."), "")]
        changes["terms"] = [(STATUS, "", "")]
        changes["questions"] = [
            (between("<p>The app is still being built, so we do not", "\n</div>"),
             f"<p>The Android app is on {play}, for phones with Android 11 or later. The iPhone app is not out yet, and we do not have a date to promise.</p>",
             f"<p>It is out. On {play} for phones with Android 11 or later, and in the {apple} for iPhones with iOS 16 or later.</p>"),
            ("It is one payment, planned at ₹199 in India.", *["It is one payment, ₹199 in India."] * 2),
        ]
        changes["testers"] = [
            (re.compile("Help us test Tidymento</h1>.*?(?=<h2 id=\"try\">)", re.S), *[
                "Thank you for testing Tidymento</h1>\n"
                '<p class="lead">You helped it get here: Tidymento is out for everyone now.</p>\n'
                f"{g}\n<p>If you have the app from the test, you can keep it. Below is still what to try, and how to tell us what went wrong.</p>\n" for g in get]),
            (between('<h2 id="days">', '<h2 id="tell-us">'), "", ""),
            *head("Help us test", "Thank you for testing",
                  "How to join the test of Tidymento, what to try first, and", "What to try first in Tidymento, and"),
        ]
        changes["press"] = [
            (NOTED_STATUS, status(f"The Android app is on {play}. The iPhone app is not out yet."), status(f"The app is on {play} and in the {apple}.")),
            ("It is being built for Android and iPhone.</p>", "The Android app is out; iPhone comes later.</p>", "It is out now for Android and iPhone.</p>"),
            ("you need the app on a phone, so they have to wait until it is out.", "you need the app on a phone. Those on iPhone have to wait until that app is out.", "you need the app on a phone."),
            ("Pro is one payment, planned at ₹199 in India when the app comes out and ₹299 later.", *["Pro is one payment, ₹199 in India now. We plan to ask ₹299 later."] * 2),
            (between('<h2 id="today">', "  <li>The app is in English"),
             '<h2 id="today">Where it stands today</h2>\n<ul>\n  <li>The Android app is out, for phones with Android 11 or later.</li>\n'
             "  <li>The iPhone app is still being built, for iPhones with iOS 16 or later. There is no release date to promise.</li>\n",
             '<h2 id="today">Where it stands today</h2>\n<ul>\n  <li>The app is out, for phones with Android 11 or later, and iPhones with iOS 16 or later.</li>\n'),
        ]
        foot = '          <a href="terms.html"{}>Terms</a>\n', "For the press"
        legal = "Android, Google Play and the Google Play logo are trademarks of Google LLC."
    else:
        changes["privacy"] = [(STATUS, status("आईफ़ोन वाला ऐप अभी आया नहीं है। आईफ़ोन के बारे में यहाँ जो लिखा है, वह बताता है कि ऐप कैसा बनाया जा रहा है।"), "")]
        changes["support"] = [(STATUS, status("आईफ़ोन वाला ऐप अभी आया नहीं है। आईफ़ोन के तरीक़े उसके आने के बाद काम आएँगे।"), "")]
        changes["terms"] = [(STATUS, "", "")]
        changes["questions"] = [
            (between("<p>ऐप अभी बन रहा है, इसलिए हम कोई", "\n</div>"),
             f"<p>एंड्रॉइड ऐप {play} पर है, एंड्रॉइड 11 या उससे नए फ़ोन के लिए। आईफ़ोन वाला ऐप अभी आया नहीं है, और उसकी कोई तारीख़ हम अभी नहीं दे सकते।</p>",
             f"<p>ऐप आ गया है: एंड्रॉइड 11 या उससे नए फ़ोन के लिए {play} पर, और iOS 16 या उससे नए आईफ़ोन के लिए {apple} में।</p>"),
            ("भारत में क़ीमत ₹199 रखने का इरादा है।", *["भारत में क़ीमत ₹199 है।"] * 2),
        ]
        changes["testers"] = [
            (re.compile("टाइडीमेंटो को परखने में मदद करें</h1>.*?(?=<h2 id=\"try\">)", re.S), *[
                "टाइडीमेंटो को परखने के लिए धन्यवाद</h1>\n"
                '<p class="lead">आपकी मदद से टाइडीमेंटो अब सबके लिए आ गया है।</p>\n'
                f"{g}\n<p>टेस्ट वाला ऐप आपके फ़ोन में है, तो उसे रहने दे सकते हैं। क्या-क्या करके देखें और कुछ गड़बड़ हो तो हमें कैसे बताएँ, यह नीचे अब भी लिखा है।</p>\n" for g in get]),
            (between('<h2 id="days">', '<h2 id="tell-us">'), "", ""),
            *head("परखने में मदद करें", "परखने के लिए धन्यवाद",
                  "टाइडीमेंटो के टेस्ट से कैसे जुड़ें, पहले", "टाइडीमेंटो में पहले"),
        ]
        changes["press"] = [
            (NOTED_STATUS, status(f"एंड्रॉइड ऐप {play} पर है। आईफ़ोन वाला ऐप अभी आया नहीं है।"), status(f"ऐप {play} पर और {apple} में है।")),
            ("ऐप एंड्रॉइड और आईफ़ोन के लिए बन रहा है।</p>", "एंड्रॉइड ऐप आ गया है, आईफ़ोन वाला बाद में।</p>", "ऐप अब एंड्रॉइड और आईफ़ोन दोनों पर मिलता है।</p>"),
            ("फ़ोन में ऐप चाहिए, इसलिए ऐप आने तक रुकना होगा।", "फ़ोन में ऐप चाहिए। आईफ़ोन वाली बातों के लिए वह ऐप आने तक रुकना होगा।", "फ़ोन में ऐप चाहिए।"),
            ("भारत में क़ीमत ऐप आने पर ₹199 और बाद में ₹299 रखने का इरादा है।", *["भारत में क़ीमत अभी ₹199 है, और बाद में ₹299 रखने का इरादा है।"] * 2),
            (between('<h2 id="today">', "  <li>ऐप हिन्दी, अंग्रेज़ी"),
             '<h2 id="today">अभी ऐप कहाँ तक पहुँचा है</h2>\n<ul>\n  <li>एंड्रॉइड ऐप आ गया है, एंड्रॉइड 11 या उससे नए फ़ोन के लिए।</li>\n'
             "  <li>आईफ़ोन वाला ऐप अभी बन रहा है, iOS 16 या उससे नए आईफ़ोन के लिए। उसकी कोई तारीख़ हम नहीं बता सकते।</li>\n",
             '<h2 id="today">अभी ऐप कहाँ तक पहुँचा है</h2>\n<ul>\n  <li>ऐप आ गया है, एंड्रॉइड 11 या उससे नए फ़ोन और iOS 16 या उससे नए आईफ़ोन के लिए।</li>\n'),
        ]
        foot = '          <a href="terms.html"{}>शर्तें</a>\n', "प्रेस के लिए"
        legal = "Android, Google Play और Google Play का लोगो Google LLC के ट्रेडमार्क हैं।"
    return changes, foot, legal


def app_marks(lang, both, store, price):
    """What search engines read about the app. No stars until people have given some."""
    page = SITE + ("" if lang == "en" else "hi/")

    def offer(name, amount):
        return {"@type": "Offer", "name": name, "price": amount, "priceCurrency": "INR"}

    marks = {
        "@context": "https://schema.org",
        "@type": "MobileApplication",
        "name": "Tidymento" if lang == "en" else "टाइडीमेंटो",
        "url": page,
        "image": SITE + "icon-180.png",
        "inLanguage": ["en", "hi", "mr"],
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Android 11 or later" + (", iOS 16 or later" if both else ""),
        "installUrl": [PLAY, store] if both else PLAY,
        "offers": [offer("Tidymento", "0"), offer("Pro, one payment" if lang == "en" else "प्रो, एक बार का भुगतान", price)],
    }
    text = json.dumps(marks, ensure_ascii=False, indent=2).replace("\n", "\n      ")
    return f'    <script type="application/ld+json" id="app">\n      {text}\n    </script>\n'


CSS = """
/* Google's badge, never changed. Its picture has empty room around it, more in English than in
   Hindi; with the padding both keep a quarter of the badge's height free, as Google asks. */
.get { margin-top: 1.25rem; }
.play { display: inline-block; padding: 1px; margin-left: -15px; }
.play:lang(hi) { padding: 6px 15px; }
.play img { display: block; max-width: none; }
.get p { margin-top: 0.25rem; }
"""


def main():
    args = sys.argv[1:]
    trial = None
    if "--try" in args:
        at = args.index("--try")
        if at + 1 >= len(args):
            stop("--try needs the name of a new folder.")
        trial = Path(args[at + 1]).resolve()
        del args[at:at + 2]
    both = args[:1] == ["both"]
    if args[:1] not in (["android"], ["both"]) or len(args) != (2 if both else 1):
        sys.exit(__doc__)
    store = args[1] if both else ""
    if both and not re.fullmatch(r"https://apps\.apple\.com/[\w/.-]*id\d+", store):
        stop("The App Store address looks like https://apps.apple.com/app/id1234567890.")
    if trial and trial.exists():
        stop(f"{trial} is there already.")

    public = ROOT / "public"
    home = (public / "index.html").read_text()
    if "apps.apple.com" in home:
        stop("Both apps are on the website already.")
    before = 1 if 'class="get"' in home else 0
    if before and not both:
        stop("The Android app is on the website already.")
    now = 2 if both else 1

    new = {}

    def change(name, old, text):
        """Puts text in place of the only place where old stands."""
        page = new.get(name) or (public / name).read_text()
        found = len(old.findall(page)) if isinstance(old, re.Pattern) else page.count(old)
        if found != 1:
            stop(f"{name}: found {found} times instead of once: {old.pattern if isinstance(old, re.Pattern) else old}")
        if isinstance(old, re.Pattern):
            new[name] = old.sub(lambda _: text, page)
        else:
            new[name] = page.replace(old, text)

    today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5.5)))
    for lang in "en", "hi":
        folder = "" if lang == "en" else "hi/"
        changes, (terms, press), legal = table(lang, store)
        price = re.search(r"₹(\d+)", (public / folder / "questions.html").read_text())[1]
        for page, rows in changes.items():
            for row in rows:
                if before and row[1] == row[2]:
                    continue
                if row[now] == "":  # the line goes, and its line break too
                    old = row[before]
                    old = old.pattern if isinstance(old, re.Pattern) else re.escape(old)
                    change(f"{folder}{page}.html", re.compile(old + r"\n?", re.S), "")
                else:
                    change(f"{folder}{page}.html", row[before], row[now])
        if before:
            change(folder + "index.html", app_marks(lang, False, store, price), app_marks(lang, True, store, price))
            continue

        change(folder + "index.html", '    <link rel="icon"', app_marks(lang, both, store, price) + '    <link rel="icon"')
        date = {"en": ("Last changed on ", " ", "."), "hi": ("आख़िरी बदलाव: ", " ", "।")}[lang]
        change(folder + "terms.html", re.compile(re.escape(date[0]) + r"[^<]*"),
               f"{date[0]}{today.day} {MONTHS[lang][today.month - 1]} {today.year}{date[2]}")
        for path in sorted((public / folder).glob("*.html")):
            name = folder + path.name
            if name == "404.html":
                continue
            here = {True: ' aria-current="page"', False: ""}
            old = terms.format(here[path.name == "terms.html"])
            change(name, old, old + f'          <a href="press.html"{here[path.name == "press.html"]}>{press}</a>\n')
            if 'class="play"' in new[name]:
                change(name, re.compile(r'(?<=</nav>\n)        <p class="note">.*?</p>\n(?=      </div>\n    </footer>)'),
                       re.search(r'</nav>\n(        <p class="note">.*?</p>\n)      </div>\n    </footer>', new[name])[1]
                       + f'        <p class="note">{legal}</p>\n')
            if name not in HIDDEN:
                new[name] = re.sub(r' *<!-- [^\n]*-->\n *<meta name="robots" content="noindex" />\n', "", new[name])
        change("sitemap.xml", "</urlset>", f"  <url><loc>{SITE}{folder}press.html</loc></url>\n</urlset>")
    if not before:
        new["site.css"] = (public / "site.css").read_text() + CSS

    # The whole result, before anything is written.
    result = {str(p.relative_to(public)): new.get(str(p.relative_to(public))) or p.read_text() for p in public.rglob("*.html")}
    gaps = sorted(name for name, page in result.items() if 'class="blank"' in page)
    if gaps and not trial:
        stop("These pages still have a marked gap (class=\"blank\"): " + ", ".join(gaps))
    for name, page in result.items():
        hidden = name in HIDDEN or name.startswith(("read/", "preview/"))
        if ('content="noindex"' in page) != hidden:
            stop(f"{name}: {'has lost its' if hidden else 'still has a'} noindex.")

    out = public
    if trial:
        shutil.copytree(public, trial)
        out = trial
    for name, text in new.items():
        (out / name).write_text(text)
    if not before:
        for lang in "en", "hi":
            shutil.copy(ROOT / "design/badges" / f"google-play-{lang}.png", out)

    print(f"Done, in {out}.")
    if gaps:
        print("Gaps that would stop it on the day:", ", ".join(gaps))
    print("Before you push, read in both languages:")
    print("- privacy.html: every line beside the app that is in the store.")
    print("- press.html: “The facts” and “Numbers we do not have”, then set the date of the last check.")
    if both:
        print("- press.html still says that App Privacy Report was not tried on a real iPhone.")
    if (public / "read").exists():
        print("- public/read/ is for the language readers. Take it away when their answers are in the app.")


if __name__ == "__main__":
    main()
