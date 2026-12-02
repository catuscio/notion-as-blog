# Hero direction and pagination placement

After doctor verifies the owned preview, run `AUDIT_BASE_URL=<recorded-url> node scripts/behavior-browser.test.mjs` using the documented Aside-first capability check/fallback.

- ArrowRight select the next card in DOM order. The new card starts at +100% and enters from the right while the old card exits left. ArrowLeft reverse that motion.
- Swiping left reveals the next/right-hand card; swiping right reveals the previous/left-hand card. Reduced motion changes the card immediately, and cancelled touches release autoplay.
- Pagination on home, `/page/2`, and the second category page centers across the complete content limiter, including the desktop sidebar area. Compare the visible controls' center with the content center within 1 CSS pixel at 375/768/1280px in both themes.
- Preserve native pagination links, current-page semantics, hero keyboard focus and busy guards.

The regression records keyframes, expected article URLs, measured center coordinates, and screenshots. A screenshot of one active card alone cannot prove animation direction. The 2026-12-02 clarification supersedes the earlier requirement that next should move the cards right.

- Hero previous/next arrow buttons are absent, including hover and focus states. Keep indicator selection, arrow-key navigation, swipe and autoplay.
