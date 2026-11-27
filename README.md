# Tsachpina

A young, playful Hugo theme for ideas. It presents any academic project or subject as a **discussion board** that readers can take part in, beside an **author profile** where academics and anyone with ideas present themselves and their work. Fully static, no cookies, strict Content-Security-Policy.

**Live demo:** [kassianides.github.io/tsachpina](https://kassianides.github.io/tsachpina/) · **In use:** [kassianides.com](https://kassianides.com/) · **About the theme:** [kassianides.com/tsachpina](https://kassianides.com/tsachpina/) · **Licence:** MIT

![Tsachpina with its example site: the discussion board on the home page](images/screenshot.png)

*Tsachpina* (τσαχπίνα) is a Greek word for someone young, lively and a little cheeky.

## What you get

- **Discussion board:** any subject laid out to argue with: a value curve of positions, weighted priorities with sliders, the case in six parts, a message picker, sessions, open decisions, hypotheses, an impact/effort grid and sources. All from one data file. Readers drag, pick and copy their choices to send back; picks stay in their own browser.
- **Author profile:** in the manner of a professional profile page: photo, name and headline, affiliation, about, experience, education, research interests, skills and languages, with your publications and projects listed automatically.
- **Writing:** articles, publications and projects, tags, a readable sitemap and a blog overview.
- **Site log:** an unlisted page with your site's history, filterable by area without JavaScript.
- **Languages:** English and Greek interface text included; add any language with one i18n file.
- **Light and dark:** follows the system until the visitor picks with the sun/moon button.
- **Private by default:** no trackers, no cookies, no external requests. Fonts (FiraGO) are self-hosted.
- **Readable without JavaScript:** scripts only add interaction.
- **Error pages:** a full-screen dotted 404, in each language.

## Requirements

- [Hugo](https://gohugo.io/installation/) **0.170.1 or newer**. Since 0.170 Hugo comes in one edition, which is all the theme needs.
- For the security headers, redirects and error pages: an Apache host that reads `.htaccess` (optional).

## Set up your own site

```sh
hugo new site mysite
cd mysite
git init
git submodule add https://github.com/kassianides/tsachpina.git themes/tsachpina
cp -r themes/tsachpina/exampleSite/* .
hugo server
```

No git? Download the ZIP from GitHub (**Code → Download ZIP**), unpack it as `themes/tsachpina`, then copy `exampleSite` as above.

`hugo server` starts a private preview on your own computer: open http://localhost:1313 in your browser. It shows the example site, a made-up researcher and their discussion board, and updates as you edit. Nothing is public until you publish (step 7). Then:

1. **Make it yours:** edit `hugo.toml`: title, `params.brand`, `params.hero`, `params.now`, `params.social`, menus.
2. **Your profile:** fill `content/about.md` (layout `profile`): name, headline, affiliation, experience, education, interests, languages. The page text is the About section. Keep `interests` and `skills` above the `[profile]` and `[[…]]` tables.
3. **Your subject:** edit `data/discuss.toml`. Every section is commented. `content/_index.md` with `data = 'discuss'` opens the site on the board; delete that line for the blog overview instead.
4. **Write:** `hugo new content publications/my-paper.md` (it also appears on your profile), and the same for `articles/` and `projects/`.
5. **Add a logo (optional):** create `layouts/_partials/logo.html` with your SVG. Without it, the header shows the first letter of your title.
6. **Your own styles (optional):** put them in `assets/css/site.css`. The theme adds it after its own stylesheet, so you never edit the theme.
7. **Publish:** run `hugo --minify` and upload the `public/` folder.

### Optional pages

| Page | How |
|---|---|
| Unlisted site log | A page with `layout = 'changelog'`, `data = 'changelog'`, `noindex = true`, `[build] list = 'never'`, plus `data/changelog.toml` |
| Unlisted downloads (e.g. a brand kit) | A page with `layout = 'brand-assets'` and `[[files]]` in front matter; files in `static/` under the page's address |
| Second language | Add a `[languages.xx]` block in `hugo.toml` and `.xx.md` copies of your pages; Greek board data goes in its own data file |

## Updating

```sh
git submodule update --remote themes/tsachpina
```

Your content, data, logo and `site.css` live outside the theme folder, so updates never overwrite them.

## The story

Academic work usually reaches people as a finished paper: read once, rarely answered. Tsachpina presents a project or subject as a discussion instead, and puts the person behind it one click away. It began on 24 October 2026 as the theme of [kassianides.com](https://kassianides.com/), was named *Tsachpina* on 25 October, and found its purpose on 8 November with the discussion board and the author profile. The full story is on [kassianides.com/tsachpina](https://kassianides.com/tsachpina/).

## Licence

The theme is MIT © 2026 Vik Kassianides: see [LICENSE](LICENSE). That includes the made-up example content in `exampleSite/`. The FiraGO fonts are under the SIL Open Font License 1.1. [NOTICE.md](NOTICE.md) has the details, including that the content of [kassianides.com](https://kassianides.com/) is not part of the theme and stays © Vik Kassianides, all rights reserved.
