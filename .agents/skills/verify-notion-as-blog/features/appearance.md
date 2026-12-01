# Theme and responsive layout

Readers switch between light and dark themes, retain their preference on reload and use the page at different screen widths.

## Sub-features

- `appearance-toggle`: the theme button and page appearance change together.
- `appearance-persist`: reload keeps the chosen theme.
- `appearance-widths`: 375, 768 and 1280px layouts stay within the viewport.

## How to get to it (user POV)

- Open home and choose the `Toggle theme` button in the header.
- Reload the same page.
- Resize the window to mobile, tablet and desktop widths.

## Driving it with control.mjs

Preconditions: healthy fixture with hydrated search/theme controls. Playwright uses a fresh context; Aside uses a fresh tab on the run's unique origin.

- **Complete journey.** Run `node "$VERIFY" drive "$RUN_ID" appearance`.
- **Toggle.** Wait for the button's `aria-pressed`, click it and require the pressed state to change. The document's dark class must agree with that state.
- **Persistence.** Reload and require the same pressed state; inspect `03-theme-persisted`.
- **Responsive proof.** Resize to each mapped width. Require document scroll width no greater than viewport width and inspect `04-width-375`, `04-width-768` and `04-width-1280`.

## Gotchas

- Do not set localStorage or DOM classes as a substitute for clicking the button. Reload proves persistence through the real path.
- Absence of horizontal overflow does not prove good line wrapping, contrast or focus visibility. Inspect every capture.
- The recipe proves one toggle plus persistence, not OS-theme changes, cross-tab storage synchronization, or every page's responsive states.
- Article animation reduced-motion compliance is not established by this journey.
