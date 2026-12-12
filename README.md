# Whiteboard

Personal study notes for design interviews. Plain HTML, CSS and JavaScript. No build step, no dependencies to install.

## Put it on GitHub Pages

1. Create a new repository on GitHub (for example `whiteboard`). Public is fine.
2. Upload everything in this folder to the repository root. The file `index.html` must sit at the top level, and the hidden `.nojekyll` file must come along.
3. Open the repository, then Settings, then Pages.
4. Under Build and deployment, choose Deploy from a branch, pick `main` and the `/ (root)` folder, then Save.
5. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Preview on your machine

You can double click `index.html`. If you edit anything in `content/`, run `python3 tools/build.py` first so the double click version sees it (it reads `content/bundle.js`). Or use a local server, which always reads the live files:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Add a new guide

1. Put a markdown file in `content/`, for example `content/solid.md`.
   Use `## ` headings for sections and `### ` headings for sub topics. A section whose heading starts with a number like `## 3. Title` gets the short link `#/g/<guide>/3`.
2. Add one entry to the `guides` list in `content/guides.json` (id, category, title, subtitle, file, updated). Remove the matching entry from `planned` if there is one.
3. Commit and push. Search, the section list and progress tracking pick it up on their own.

Markdown features that get special treatment:

- Paragraphs starting with `**Pain.**`, `**Fix.**`, `**Tell.**` or `**Trap.**` get coloured side bars.
- `**One line to remember:**` becomes a highlighted takeaway.
- `<details><summary>Question</summary>` followed by a blank line, the answer, a blank line and `</details>` becomes an animated toggle.
- `- [ ] item` becomes a checkbox that remembers its state.
- Code fences with a language (`java`) are highlighted and get a Copy button.
- `<div class="widget" data-widget="tracker"></div>` embeds the problem tracker.

## Where your progress lives

Read marks, checklists, tracker status, scores and notes are stored in your browser's local storage. They do not sync between devices. On the Tracker page use Export backup, then Import backup on the other device.

## Folder map

- `index.html` the page shell
- `css/style.css` all styling, light and dark
- `js/` router, guide reader, search, tracker, home page explorer
- `content/` guides as markdown plus `guides.json`, `pain-map.json`, `tracker.json`
- `assets/diagrams/` SVG diagrams that pick up the theme colours
- `vendor/` marked, highlight.js and the self hosted fonts, with their licenses

## Editing the JavaScript

`index.html` loads the prebuilt `js/app.bundle.js` so it works from a double click. The readable source is the other files in `js/`. After changing them, rebuild with Node installed:

```
npx esbuild js/app.js --bundle --format=iife --minify --outfile=js/app.bundle.js
```
