# Website

Everything in `public/` is published automatically after a push to `main`.

- English pages are in `public/`, and their Hindi twins have the same file names in `public/hi/`. Change both together.
- Colours are named at the top of `public/site.css`.
- Search for `class="blank"` to find what the owner still has to fill in: a name. In the same change, take `noindex` off, so that search engines can list the site:

  ```
  perl -0pi -e 's/ *<!-- Remove this line and the next.*\n.*\n//' public/*.html public/hi/*.html
  ```

  After that only `404.html` and the two `samples.html` say `noindex`, and they keep it.
- `public/sitemap.xml` lists the pages for search engines. A new page needs its two addresses there, and the three `hreflang` lines in its `<head>`: English, Hindi and `x-default`, always as full addresses. `public/robots.txt` lets every page be read, because a search engine that may not open a page never sees its `noindex`.
- On both `questions.html` pages, the `itemprop` marks tell search engines what is a question and what is its answer. Copy the whole block of a question to add one.
- English pages do not load the Hindi font, which is 250 KB. Their few Hindi words use the phone's own letters. `Stand-in` in `site.css` keeps the text from jumping while Anek loads.
- `bash design/share.sh` draws `public/share-en.jpg` and `public/share-hi.jpg`, the picture that appears when someone sends a link to the site. Run it again after a new name, icon or tagline. That picture and the page's own address in the `<head>` are full addresses, because other sites read them. All other links stay relative. A new or renamed page needs the same lines.
- `public/fonts/` holds Anek Latin and Anek Devanagari, under the SIL Open Font License in `OFL.txt`.
- `public/privacy.html` and `public/hi/privacy.html` are also shown inside the app. Change them together with `apps/app/assets/privacy/` in the `gallery-cleaner` repository.
- `public/samples.html` has made-up cards for the stores' reviewers. The cards come from that repository's `testdata/make_gallery.py`.
- `public/404.html` is shown for any wrong address, so its links are not relative. They start at the top of https://tidymento.app/.
- The support address stands on the privacy, terms and support pages, in both languages. It comes from `brand/brand.json` in the `gallery-cleaner` repository.
- `design/` keeps the icon ideas from December 2026. It is not published.
