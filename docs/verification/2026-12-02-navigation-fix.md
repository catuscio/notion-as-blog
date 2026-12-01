# Hero direction and full-width pagination correction

The user clarified that the right arrow must reveal the next card positioned to the right: incoming card moves from +100% to 0, outgoing card moves left to -100%. The left arrow reverses this. Leftward swipes advance and rightward swipes go back. This supersedes the earlier whole-card-right interpretation.

Home pagination previously centered within the narrow post column rather than the complete content area. It now sits below the post/sidebar grid and centers across the content limiter, on home and paginated home alike. Archive pagination retains the shared primitive.

Validation: 60 tests, lint, typecheck and isolated production build passed. Browser tests verify DOM-order target cards, both animation keyframes, keyboard focus, reduced motion, both swipe directions and canceled-touch autoplay. Eighteen pagination geometry cases (home, page 2, category page 2 × 375/768/1280 × light/dark) all place the controls within 1 CSS pixel of the content center.

Fresh preview: `2026-12-01T16-02-15-Z-1e706f8e`, build `O1haJDg1TkOEfK1i1MMSm`, source hash `df3762fc7cada287694802a1be3d9b72a89f72f47bbec38ebe827bb343878443`. Local evidence: `artifacts/navigation-fix-2026-12-02/` (24 captures and results). Aside was attempted first; its capability failure is retained in the run evidence before the Playwright fallback. Production rollout is verified separately.

Independent code/integrity and visual reviews both passed. The visual reviewer opened all 24 captures; all 18 measured pagination center errors are exactly 0 CSS pixels. The owned preview was cleaned with unchanged source.
