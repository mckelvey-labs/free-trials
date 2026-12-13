# Free Trials Finder

A small static website for browsing US free trials and intro offers. Search the list, filter by category, turn on **No card required**, and sort by how long the trial lasts. Sections cover best picks, the longest trials, and trials that do not need a card.

Each offer links out to the provider. The live site is [https://mckelvey-labs.github.io/free-trials/](https://mckelvey-labs.github.io/free-trials/).

The page is plain HTML, CSS, and JavaScript. There is no framework and no build step. GitHub Pages serves it from the root of the `main` branch. `.nojekyll` is here so Pages publishes every file as-is and does not run Jekyll.

## Run it locally

`fetch` loads `data/trials.json`. Browsers block that request when you open `index.html` by double-clicking it (`file://`). Use a tiny local server instead.

### VS Code Live Server

1. Install the Live Server extension.
2. Right-click `index.html`.
3. Choose **Open with Live Server**.

### Python

From this folder:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000/](http://localhost:8000/).

## Change an offer

Offers live in [`data/trials.json`](data/trials.json). [LEARN.md](LEARN.md) walks through the files and shows how to add or edit a trial.

## Files

| File | Role |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | Layout and colors, including the phone layout |
| `app.js` | Loads the JSON and runs search, filters, and sort |
| `data/trials.json` | The offers and the best-pick list |
| `LEARN.md` | Beginner notes for reading and editing the site |
| `.nojekyll` | Tells GitHub Pages to skip Jekyll |
| `favicon.svg` | The tab icon |
