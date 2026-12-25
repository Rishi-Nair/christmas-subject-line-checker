# Christmas subject line checker

**Check and compare Christmas email subject lines before you send them.**

December inboxes are the most crowded of the year. Type two versions of a subject line (and the preview text under it), and the checker shows:

- **How each looks on a phone**, cut where a phone inbox would cut it.
- **A score out of 100** with a plain-English reason for every point won or lost.
- **Which version is likely to read better**, and why, with a reminder to A/B test it anyway.

It's a static site with no libraries and no build step. Nothing you type leaves the browser.

![The checker comparing two subject lines](docs/checker.png)

## What it checks

| Check | Points | Rule of thumb |
|---|---|---|
| **Length** | 25 | Phones show about 40 characters and desktops about 60. 20 to 40 characters is the safe zone. |
| **Spammy words** | 20 | "Free", "act now", "100%", "guaranteed", "click here" and similar. Spam filters and readers both distrust them. Whole words only, so "carefree" is fine. |
| **Capitals and !** | 15 | Words in capitals (except UK, VIP and other short forms) and more than one exclamation mark read as shouting. |
| **Emoji** | 10 | One festive emoji helps a line stand out. More starts to look like spam. Emoji count as one character, even ones made of several code points. |
| **Stands out in December** | 10 | "Merry Christmas", "Happy holidays", "'Tis the season" and "Holiday sale" sit in hundreds of December subject lines. |
| **Reason to open** | 10 | A deadline ("order by", "ends at midnight") or a concrete number. Christmas has real deadlines, so use them. |
| **Preview text** | 10 | 40 to 110 characters that add something. Copying the subject wastes the space, and leaving it blank shows the email's first line instead. |

A line that **fails the spam or shouting check is capped at 40**, because it may never reach the inbox, whatever else it does well. Personalisation tokens such as `{first_name}` are noticed but don't add points, so a list without names isn't punished.

These are rules of thumb from email marketing practice, **not a model of open rates**, and the page says so. The real answer always comes from an A/B test on your own list. The tool gets you two strong versions to test.

## Run it

```bash
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # 8 tests, no dependencies (Node 18+)
```

To publish it, turn on GitHub Pages for the `main` branch, root folder.

## Tests

[`tests/checker.test.js`](tests/checker.test.js) covers:

- A clean, specific subject line scores well.
- Spam words, capitals and stacked exclamation marks are caught and capped.
- Spam words match whole words only.
- Stock festive phrases are caught, including ones with curly apostrophes.
- Emoji, including a family emoji made of five code points, count as one character.
- Length bands and phone truncation work.
- Preview text that is missing or repeats the subject is flagged.
- Empty input is handled, and the A/B verdict works both ways (including "too close to call").

## Files

| File | What it does |
|---|---|
| [`js/checker.js`](js/checker.js) | Every rule and word list, as pure functions. Edit the lists to fit your brand. |
| [`js/app.js`](js/app.js) | The two version cards, the phone preview, the examples and the verdict |
| [`css/style.css`](css/style.css) | Layout, with a dark mode that follows your system setting |

## Related projects

- [holiday-campaign-planner](https://github.com/Rishi-Nair/holiday-campaign-planner) plans when to send each Christmas email, with starter subject lines to check here.
- [christmas-sales-forecast](https://github.com/Rishi-Nair/christmas-sales-forecast) works out when Christmas shoppers actually buy, from real data.
