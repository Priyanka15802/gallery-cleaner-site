# Website

Everything in `public/` is published automatically after a push to `main`.

**The day of the launch:** `python3 design/launch.py android` turns it on for Android, and `python3 design/launch.py both https://apps.apple.com/app/id…` for both phones, at once or later.
Read what it prints, then commit and push. `--try FOLDER` at the end does it in a copy instead, and `git revert` takes it back.

- English pages are in `public/`, and their Hindi twins have the same file names in `public/hi/`. Change both together.
- Colours are named at the top of `public/site.css`.
- Search for `class="blank"` to find what the owner still has to fill in: a name on Privacy, Terms and `press.html`, and the link for joining on `testers.html`. The two do not wait for each other. In the same change as the name, take `noindex` off, so that search engines can list the site:

  ```
  perl -0pi -e 's/ *<!-- Remove this line and the next.*\n.*\n//' public/*.html public/hi/*.html
  ```

  After that only `404.html`, the two `samples.html` and the two `testers.html` say `noindex`, and they keep it. The two `press.html` say it until the launch.
- `public/sitemap.xml` lists the pages for search engines. A new page needs its two addresses there, and the three `hreflang` lines in its `<head>`: English, Hindi and `x-default`, always as full addresses. `public/robots.txt` lets every page be read, because a search engine that may not open a page never sees its `noindex`.
- On both `questions.html` pages, the `itemprop` marks tell search engines what is a question and what is its answer. Copy the whole block of a question to add one.
- English pages do not load the Hindi font, which is 250 KB. Their few Hindi words use the phone's own letters. `Stand-in` in `site.css` keeps the text from jumping while Anek loads.
- `bash design/share.sh` draws `public/share-en.jpg` and `public/share-hi.jpg`, the picture that appears when someone sends a link to the site. Run it again after a new name, icon or tagline. That picture and the page's own address in the `<head>` are full addresses, because other sites read them. All other links stay relative. A new or renamed page needs the same lines.
- `public/fonts/` holds Anek Latin and Anek Devanagari, under the SIL Open Font License in `OFL.txt`.
- `public/privacy.html` and `public/hi/privacy.html` are also shown inside the app. Change them together with `apps/app/assets/privacy/` in the `gallery-cleaner` repository. The paragraph about a search that goes on without a charger says "some Android versions", because the first version on Google Play cannot do it (`search_behind` in that repository's `tool/release_common.sh`). Change it when every Android version can.
- `storage-full.html`, `whatsapp-photos.html`, `deleted-photo.html` and `parents-phone.html` are guides that help without the app. The foot of every page and the last question on `questions.html` lead to them.
  - Every step comes from the maker's own help page, listed at the end of each guide with the date of the copy that was read. Before changing a step, read that page again and change the date. Never add a step from memory.
  - Still missing: WhatsApp's steps for automatic downloads, and all of WhatsApp's steps on iPhone. Its pages did not open on 27 December 2026, so the guides give the links and say why. Once somebody has read them, put the steps in place of those sentences, in both languages.
- `public/samples.html` has made-up cards for the stores' reviewers. The cards come from that repository's `testdata/make_gallery.py`.
- `public/testers.html` is for the people invited to the closed test on Google Play. It keeps `noindex` for good, is not in the sitemap, and no other page links to it: send its address by hand. When the test is published, put the joining link in place of the marked gap and remove the line "The test has not started yet", in both languages. After the test, take both pages away.
- `public/press.html` is for people who write about apps. Until the launch it keeps `noindex`, is not in the sitemap, and no page links to it.
  - It says only what is true on the date at its top. When the app changes, read "The facts", "Numbers we do not have" and "Where it stands today" again, in both languages, and change the date. The line about real phones goes out of date first: change it, and the one about App Privacy Report, once the app has run on a real iPhone. "Tell me when it's done" is left out until the app has it (A35 in the `gallery-cleaner` repository).
  - Its first two texts have exactly 50 and 100 words, in both languages.
  - `bash design/press.sh ../gallery-cleaner [folder with the films]` makes everything in `public/press/`. The text in the zip is `design/press-read-me.txt`. The Hindi page shows the English film until somebody who grew up with Hindi has read the Hindi one.
  - `design/launch.py` changes what it says about being out, takes its `noindex` off, puts it into the sitemap and links it from the foot of every page.
- `public/read/` has a page for each language (`hi`, `mr`, `gu`, `bn`, `ta`, `te`), for people who grew up with it: first the questions that Track C left open, then every line of the app with a number, its meaning and pictures. They are made by `python3 design/read.py ../gallery-cleaner`, so never change them by hand.
  - They are in English and the language itself, the one exception from "English and Hindi". They say `noindex`, no page links to them, and they are not in the sitemap: the owner sends the address to one person per language.
  - Answers come back to him as "57: …" or "Q3: …". The `id` of a numbered line is its name in `apps/app/lib/l10n/app_<language>.arb`; `festival-…` is a name in `festivalName`, and `store-…` a paragraph of the store text. What each question is about stands in `QUESTIONS` in the script.
  - Make the pages again on the same day whenever a line in `app_*.arb`, a picture or a store text changes, so that nobody reads old words. If the script changes no file, the pages are up to date. A line keeps its number for good (`design/read_numbers.json`), so an answer to an older page still fits. Take the folder away before the launch.
- `public/preview/` holds the three moving drafts of C41 (`washes.html`, `tidies.html`, `morning.html`), for the owner to choose one. They say `noindex`, no page links to them, they are not in the sitemap, and `launch.py` leaves them alone. `public/preview/v2/` is the second round of the same three, where the words live inside the moving scene; `story.js` there gives all three one softly following scroll and chapters that settle. The owner chose the camera that washes; `public/preview/v3/washes.html` is its smoother third round, and the second round stays in `v2/` to go back to. Everything in them is drawn by their own code. Take the folder away once the chosen page is the home page.
- `public/404.html` is shown for any wrong address, so its links are not relative. They start at the top of https://tidymento.app/.
- The support address stands on the privacy, terms and support pages, in both languages. It comes from `brand/brand.json` in the `gallery-cleaner` repository.
- `design/launch.py` holds every sentence that changes on the day of the launch, in both languages. Until then nothing of it is on the website.
  - It writes nothing when a sentence it looks for has changed or a marked gap is still open, and says which. The `launch` workflow tries it in a copy after every push. When that fails, bring the table in the script up to date.
  - `design/badges/` holds Google's own badges, from `https://play.google.com/intl/en_us/badges/static/images/badges/` (`en_badge_web_generic.png` and `hi_badge_web_generic.png`, 27 December 2026). [Google's rules](https://partnermarketinghub.withgoogle.com/brands/google-play/google-play/lockups-icons-badges/): never change the picture, keep a quarter of its height free around it, at least 28 px high, in the language of the page, and no smaller than another store's badge.
  - The App Store is a plain link. Apple's badge is not in the repository.
  - The price in the marks for search engines comes from `questions.html`. Google shows an app with stars and price only once it has real ratings, so there are none in the marks.
- `design/` also keeps the icon ideas from December 2026. Nothing in it is published.
