# Design

**Idea:** simple Apple-style structure, with food colour doing the talking.

**Colour:** each craving owns one flat colour: mango for salty, tomato for spicy, strawberry for sweet, lime for healthy, apricot for anything. The whole screen takes the colour of the dish in front of you. The start screen uses a paler version because it holds more controls. One red accent marks the main action. No gradients. Dark mode uses deep versions of the same colours. Tokens are at the top of `src/style.css`.

**Type:** San Francisco on Apple devices, through the system font. Its licence does not allow serving it to other devices, so they get Inter (self-hosted, open licence). Arabic uses the system font everywhere. Weight and size carry the hierarchy.

**Layout:** one task per screen, one main button per screen. Settings sit in grouped lists with the phone's own pickers. Area and budget are always visible; the rest is under "More filters".

**The result answers two questions:** what am I eating, and from which restaurant. The restaurant has its own card with area, listed hours and contact buttons.

**Motion**
- A dragged card follows the finger exactly, and leaves at the speed it was thrown.
- Anything dragged can be caught mid-flight. Use `Spring`, not CSS transitions.
- Bounce marks a person's own action: a craving picked, a dish landing on the shortlist, a dish served.
- With reduced motion on, nothing travels.

**Rules that must not break**
- Right means like, in Arabic too. Everything else mirrors.
- Every gesture has a visible, labelled button and a key.
- Targets are at least 44 px; text contrast is at least 4.5:1, in light and dark.
- Never claim a place is open, a dish is available or food is allergen-free.
- Every change to the shortlist can be undone or repeated without starting again.

**Sources:** Apple Human Interface Guidelines, Apple design notes (`emilkowalski/skills`), Baymard on mobile filters, WCAG 2.2 AA, NN/g on swipe discoverability, web.dev Core Web Vitals.
