# Search

Readers find published articles through the search input or keyboard shortcut, open a result, or share a full search URL.

## Sub-features

- `search-input`: entering a matching query shows a dropdown result.
- `search-keyboard`: Cmd/Ctrl+K focuses search; arrow selection and Enter open an article.
- `search-empty-clear`: an absent query finishes with an empty state; clearing removes it.
- `search-page`: Enter without selection opens the full results page.
- `search-direct`: opening `/search?q=workflow` directly yields the same article.

## How to get to it (user POV)

- Open home and click `Search articles...` beside Recent Posts.
- On home, press Cmd+K on macOS or Ctrl+K elsewhere.
- Enter a query and press Enter without selecting a dropdown item.
- Open a saved `/search?q=workflow` link.

## Driving it with control.mjs

Preconditions: the isolated fixture is healthy and includes `Build a Notion-powered blog with a clear publishing workflow`.

- **Complete journey.** Run `node "$VERIFY" drive "$RUN_ID" search`.
- **Input and result.** The recipe clicks the textbox named `Search articles...`, fills `workflow`, and waits for `li > a[href="/preview-workflow"]`.
- **Open selected result.** ArrowDown then Enter must reach `/preview-workflow` with the complete article heading and rendered body.
- **Shortcut and empty.** After returning home, Cmd/Ctrl+K must focus the textbox. `zzzz-no-such-article` must finish an actual successful search response and show `No results found`.
- **Clear and submit.** Clearing must remove the empty dropdown. Typing `workflow` then Enter without selection must reach `/search?q=workflow` with the matching article link.
- **Direct entry.** Opening that query URL directly must retain the result.
- **Proof.** Inspect `01-home` through `06-direct-search` screenshots/ARIA and `result.json`; fallback traces preserve keyboard and navigation actions.

## Gotchas

- Search has a 300ms debounce and requires at least two characters. Wait for the response/result; do not certify a transient empty state before the request finishes.
- Arrow selection changes Enter into article navigation. Start a new query to prove full search separately.
- Publication sentinels must not appear in search; the visibility feature checks that case.
- Error/loading behavior is additionally exercised by `scripts/security-browser.test.mjs` through a mocked HTTP boundary. This recipe does not claim a real Notion outage was tested.
