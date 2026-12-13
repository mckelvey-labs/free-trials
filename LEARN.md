# Learn this site

This is a map of the project for someone who has written a little code (C++ counts) and is new to the web. Read it next to the files. Nothing here is generated. What you save is what the browser gets.

## How a page like this is split

A website in this style has three jobs:

1. **HTML** (`index.html`) is the document. Headings, the search box, buttons, and empty places the script will fill.
2. **CSS** (`styles.css`) is the look. Colors, spacing, and the rule that puts filters beside the list on a wide screen and stacks them on a phone.
3. **JavaScript** (`app.js`) is the behavior. It loads the data and redraws the list when you type or click.

The offers are not typed into the HTML one by one. They live in `data/trials.json`. The script asks for that file with `fetch`, the same way a program might read a data file from disk. The browser only allows `fetch` when the page is served over `http://` or `https://`, which is why the README tells you to use Live Server or `python3 -m http.server` instead of double-clicking the file.

## File by file

### `index.html`

Open this first. You will see the header ("Free Trials Finder" and the weekly refresh line), the filter panel, an empty `<div id="results">`, and the footer.

The `id` attributes are the script's handles. `document.getElementById("search")` in `app.js` is that search box. If you rename an id in HTML, rename it in the script too.

The `<script src="app.js">` tag is at the bottom of the body so the boxes exist before the script looks them up.

### `styles.css`

The top of the file sets colors as variables (`--header`, `--bg`, and so on). Change a color there and the whole page follows.

The layout is mobile-first. The stacked page is the default. This block is the desktop layout:

```css
@media (min-width: 860px) {
  .layout {
    display: grid;
    grid-template-columns: 260px minmax(0, 1fr);
  }
}
```

`@media` means "only apply these rules when the window is at least 860 pixels wide."

### `app.js`

Read it from the top.

- `state` holds the current search text, category, card toggle, sort, and section.
- `loadCatalog` calls `fetch("data/trials.json")`. The path has **no leading slash**, so it still works when the site lives at `https://mckelvey-labs.github.io/free-trials/` rather than at the domain root.
- `filterOffers` decides which rows to keep.
- `sortOffers` orders them by the `days` number.
- `renderCard` builds one card with `document.createElement`. Text is set with `textContent`, which prints the words as text and does not treat them as HTML.

Provider links are created in `makeLink`. Each one has `target="_blank"` (new tab) and `rel="noopener"` (the other site cannot control this tab).

### `data/trials.json`

This is the catalog. JSON looks like JavaScript objects, with two extra rules: keys are in double quotes, and you cannot leave a trailing comma after the last item.

The shape is:

```json
{
  "meta": { },
  "groupings": { },
  "offers": [ ]
}
```

`meta` is the header date and the verification note.

`groupings` is how the three sections are chosen:

- **Best picks** are an explicit list: `groupings.bestPicks.services`. The order there is the catalog's featured order. The page still sorts the visible cards by trial length.
- **Longest trials** are every offer whose `days` is at least `groupings.longestTrials.minDays` (30).
- **No-card trials** are every offer whose `card` is exactly `groupings.noCardTrials.card` (`"No"`). `"Typically"` still means a card is usually required, so those rows stay out of this section.

`offers` is the list of trials. One object looks like this:

```json
{
  "category": "Music",
  "service": "Spotify Premium Individual",
  "length": "3 months at $0",
  "days": 90,
  "card": "Yes",
  "after": "$12.99/mo",
  "catch": "New to Premium only (including prior Family or Duo). Offer ends Dec 31, 2026. Auto-renews.",
  "url": "https://www.spotify.com/us/premium/",
  "verified": "2026-12-07"
}
```

| Field | What to put there |
| --- | --- |
| `category` | A short group name, such as `Music` or `Finance`. New names show up in the category dropdown on their own. |
| `service` | The offer name. It has to match the best-picks list character for character if you want that badge. |
| `length` | The trial length in words, the way the provider describes it. |
| `days` | A number, not a string. This is what **Sort by trial length** uses. Do not put quotes around it. |
| `card` | Exactly `Yes`, `No`, or `Typically`. The no-card toggle keeps only `No`. |
| `after` | The price, or what happens, when the trial ends. |
| `catch` | The limit, the auto-renew note, or anything a person should know first. |
| `url` | The provider page, starting with `https://`. |
| `verified` | The day that row was checked, as `YYYY-MM-DD`. |

Dates on the cards are formatted in the browser (`2026-11-30` becomes `Nov 30, 2026`). The header date is `meta.lastUpdatedLabel`. Spotify and Amazon Music use `2026-12-07` because that refresh rechecked those two holiday promos. Every other row uses `2026-11-30`.

## Add a trial

1. Open `data/trials.json`.
2. Copy one whole offer object, including the `{` and `}`.
3. Paste it after the previous offer. Put a comma after the previous object's `}`.
4. Change the fields. Keep `days` as a number.
5. Save the file and reload the browser.

Example, added inside the `offers` array:

```json
{
  "category": "Music",
  "service": "Example Radio",
  "length": "14 days",
  "days": 14,
  "card": "No",
  "after": "$5/mo",
  "catch": "New listeners only. Cancel before day 14.",
  "url": "https://example.com/trial",
  "verified": "2026-12-13"
}
```

If the new trial belongs in best picks, also add its `service` string to `groupings.bestPicks.services`. Spelling and capitalization have to match the offer. If it does not belong there, leave that list alone. Longest and no-card membership take care of themselves from `days` and `card`.

If the page goes blank or the error box appears after an edit, the JSON is probably invalid. Common slips: a missing comma, a comma after the last item, a smart quote instead of `"`, or `days` written as `"14"` with quotes. Paste the file into a JSON checker, or run:

```bash
python3 -m json.tool data/trials.json > /dev/null
```

No output means the file parses.

## Edit or remove a trial

Edit the fields in that offer's object and save. To remove one, delete the whole object and the comma that would otherwise be left doubled up (`},,`) or trailing.

When you refresh the research, change that row's `verified` date and, if the whole list moved forward, change `meta.lastUpdated`, `meta.lastUpdatedLabel`, and `meta.verificationNote` too. The header and footer read those fields when the page loads.

## What the filters do

- **Search** keeps a row when the text appears in the service, category, catch, or price-after field. It ignores capital letters.
- **Category** keeps one category, or all of them.
- **No card required** keeps `card` equal to `No`, on top of whatever section you are in.
- **Sort by trial length** orders by `days`, longest or shortest. Ties fall back to the service name, A to Z.
- **Best picks**, **Longest trials**, and **No-card trials** are the three sections. They stack with the other filters. Best picks plus the Music category shows only best picks that are in Music.

## See a change

Reload the page after saving. With Python's server, a normal refresh is enough. If a number looks stale, the browser may be holding the old JSON; a hard refresh (Shift+Reload) asks for the file again.
