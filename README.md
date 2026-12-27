# Website

Everything in `public/` is published automatically after a push to `main`.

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
  - When the app is out, change the last sentence of each guide, which says that it is not out yet.
- `public/samples.html` has made-up cards for the stores' reviewers. The cards come from that repository's `testdata/make_gallery.py`.
- `public/testers.html` is for the people invited to the closed test on Google Play. It keeps `noindex` for good, is not in the sitemap, and no other page links to it: send its address by hand. When the test is published, put the joining link in place of the marked gap and remove the line "The test has not started yet", in both languages. After the test, take both pages away.
- `public/press.html` is for people who write about apps. Until the launch it keeps `noindex`, is not in the sitemap, and no page links to it.
  - It says only what is true on the date at its top. When the app changes, read "The facts", "Numbers we do not have" and "Where it stands today" again, in both languages, and change the date. The line about real phones goes out of date first: change it, and the one about App Privacy Report, once the app has run on a real iPhone. "Tell me when it's done" is left out until the app has it (A35 in the `gallery-cleaner` repository).
  - Its first two texts have exactly 50 and 100 words, in both languages.
  - `bash design/press.sh ../gallery-cleaner [folder with the films]` makes everything in `public/press/`. The text in the zip is `design/press-read-me.txt`. The Hindi page shows the English film until somebody who grew up with Hindi has read the Hindi one.
  - On the day of the launch: change the status line, "Where it stands today" and the sentence that checks have to wait, take `noindex` off by hand, add both addresses to the sitemap, and link the page from the foot of every page.
- `public/read/` has a page for each language (`hi`, `mr`, `gu`, `bn`, `ta`, `te`), for people who grew up with it: first the questions that Track C left open, then every line of the app with a number, its meaning and pictures. They are made by `python3 design/read.py ../gallery-cleaner`, so never change them by hand.
  - They are in English and the language itself, the one exception from "English and Hindi". They say `noindex`, no page links to them, and they are not in the sitemap: the owner sends the address to one person per language.
  - Answers come back to him as "57: …" or "Q3: …". The `id` of a numbered line is its name in `apps/app/lib/l10n/app_<language>.arb`; `festival-…` is a name in `festivalName`, and `store-…` a paragraph of the store text. What each question is about stands in `QUESTIONS` in the script.
  - Make the pages again only when the answers to the old numbers are in the app. Take the folder away before the launch.
- `public/404.html` is shown for any wrong address, so its links are not relative. They start at the top of https://tidymento.app/.
- The support address stands on the privacy, terms and support pages, in both languages. It comes from `brand/brand.json` in the `gallery-cleaner` repository.
- `design/` keeps the icon ideas from December 2026. It is not published.
