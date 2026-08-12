# E2E Test Suite Ready

## Test Runner
- Command: `npm run audit:visual`
- Expected: The visual audit runs, boots the Next.js dev server if needed, launches a headless Puppeteer browser, and checks for layout overlaps, container overflows, touch target sizes, and spelling errors across three viewports (Desktop, Tablet, Mobile), exiting with code 0 on success, or 1 on failure.

## Coverage Summary
| Element / Area | Viewports | Check Categories | Expected Outcome |
|---|---|---|---|
| Landing Page / Hero Section | Desktop (1280x800), Tablet (768x1024), Mobile (375x667) | Layout Overlaps, Container Overflow, Spelling/Typos | No overlaps, no overflows, correct spelling |
| Feature Cards / Grid | Desktop, Tablet, Mobile | Layout Overlaps, Container Overflow, Spelling/Typos | Clean grids, elements contained |
| Interactive Buttons / CTA | Desktop, Tablet, Mobile (Touch Target) | Layout Overlaps, Touch Target Sizes (mobile only) | Target sizes >= 40x40px on mobile |
| Entire Page Text | Desktop (spellcheck source) | Spelling & Typographic Errors | Text tokens validated against Portuguese dictionary |

## Feature Checklist
| Feature / Check Category | Viewports | Tier 1 (Feature) | Tier 2 (Boundary) | Tier 3 (Cross-Feature) | Tier 4 (Workload) |
|---|---|:---:|:---:|:---:|:---:|
| Layout Overlaps | Desktop, Tablet, Mobile | ✓ | ✓ | ✓ | ✓ |
| Container Overflow | Desktop, Tablet, Mobile | ✓ | ✓ | ✓ | ✓ |
| Touch Target Sizes | Mobile | ✓ | ✓ | ✓ | ✓ |
| Spelling & Typographic Errors | Desktop | ✓ | ✓ | ✓ | ✓ |
