# Website

Everything in `public/` is published automatically after a push to `main`.

- English pages are in `public/`, and their Hindi twins have the same file names in `public/hi/`. Change both together.
- Colours are named at the top of `public/site.css`.
- Search for `class="blank"` to find what the owner still has to fill in: a name and a support email. When they are filled in, delete the `robots` line from every page, so that search engines can list the site.
- `public/fonts/` holds Anek Latin and Anek Devanagari, under the SIL Open Font License in `OFL.txt`.
- `public/privacy.html` and `public/hi/privacy.html` are also shown inside the app. Change them together with `apps/app/assets/privacy/` in the `gallery-cleaner` repository.
- `public/samples.html` has made-up cards for the stores' reviewers. The cards come from that repository's `testdata/make_gallery.py`.
- `public/404.html` is shown for any wrong address, so its links are not relative. Change `/gallery-cleaner-site/` in it when the site moves to its own address.
- When the support address works, add "write to us" to the refund steps on both support pages.
- `design/` keeps the icon ideas from December 2026. It is not published.
