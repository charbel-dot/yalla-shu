# Design

**Idea:** the shortlist is a *sofra*, a shared table seen from above. Liked dishes are plates. Choosing for you means spinning the table.

**Colour marks the stage.** Each screen is one flat field: pickled-turnip pink to start, blush for the deck, parsley for the table, lemon for the result. No gradients. Tokens are at the top of `src/style.css`.

**Type:** Lalezar for headings, dish names and prices, in both scripts. System fonts for everything else, because they are instant and read well in Arabic.

**Shapes:** food on a table is always a round plate with a white rim. Controls are pills. Only the draggable card and sheets float.

**Motion**
- A dragged card follows the finger exactly, and leaves at the speed it was thrown.
- Anything dragged can be caught mid-flight. Use `Spring`, not CSS transitions.
- Bounce only follows a throw or a landing plate.
- With reduced motion on, nothing travels.

**Rules that must not break**
- Right means like, in Arabic too. Everything else mirrors.
- Every gesture has a visible, labelled button and a key.
- Targets are at least 44 px; text contrast is at least 4.5:1.
- Never claim a place is open, a dish is available or food is allergen-free.
- Every change to the shortlist can be undone or repeated without starting again.

**Sources:** Apple design notes (`emilkowalski/skills`), Vercel Web Interface Guidelines, WCAG 2.2 AA (2.5.7 dragging, 2.5.8 target size), NN/g on swipe discoverability, web.dev Core Web Vitals.
