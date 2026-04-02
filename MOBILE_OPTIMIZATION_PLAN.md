# Mobile Optimization Plan

## Order

1. Applications page
2. Application detail page
3. Modal patterns
4. Materials page
5. Calendar page
6. Dashboard page
7. Settings page

## Scope

### 1. Applications page
- Replace dense table-first presentation with mobile cards
- Keep filters/search usable in narrow widths
- Preserve pagination and stage/result actions

### 2. Application detail page
- Collapse two-column layout into one-column layout on small screens
- Reorder sections for mobile reading flow
- Make summary/actions stack cleanly

### 3. Modal patterns
- Use full-height or near-full-height layouts on small screens
- Keep header and footer actions fixed, body scrollable

### 4. Materials page
- Reduce action density inside cards
- Make viewer modals work as full-screen sheets on mobile

### 5. Calendar page
- Improve top controls for narrow widths
- Revisit month view density and mobile modal layout

### 6. Dashboard page
- Reflow summary cards and supporting panels

### 7. Settings page
- Increase tap target clarity and simplify stacked rows

## Manual QA Pass

### Devices
- iPhone Safari
- Android Chrome
- Narrow desktop viewport at `390px`, `430px`, and `768px`

### 1. Applications page
- Confirm mobile cards replace the dense table layout.
- Confirm search, tabs, and filters wrap or scroll without clipping.
- Confirm stage/result actions remain tappable with one hand.
- Confirm pagination does not overlap content or disappear below the fold.

### 2. Application detail page
- Confirm the page reads naturally in one vertical flow.
- Confirm summary actions do not wrap into unusable button stacks.
- Confirm schedule cards, asset cards, and notes blocks have enough touch spacing.
- Confirm viewer modals open full-height and scroll internally.

### 3. Modal patterns
- Confirm all major modals open full-height or near full-height on phones.
- Confirm headers stay visible while content scrolls.
- Confirm footer actions remain reachable above the keyboard.
- Confirm `Esc` closes modals on hardware keyboard devices and overlay click closes where expected.

### 4. Materials page
- Confirm the search and sort row does not collapse awkwardly.
- Confirm material cards stay readable without horizontal scroll.
- Confirm the bottom pagination remains reachable after scrolling long lists.
- Confirm cover letter and interview note viewers remain usable on small screens.

### 5. Calendar page
- Confirm mobile defaults to `목록` view.
- Confirm `월`, `주`, `목록` controls remain tappable without overlap.
- Confirm week cards and month cells do not force horizontal overflow.
- Confirm event detail bottom sheet does not cover critical controls.
- Confirm create/edit event modal remains usable with the mobile keyboard open.

### 6. Dashboard page
- Confirm KPI cards stack cleanly.
- Confirm recent activity and weekly schedule blocks do not feel overcrowded.
- Confirm onboarding or guide surfaces do not exceed the viewport height without internal scroll.

### 7. Settings page
- Confirm rows, buttons, and destructive actions have clear spacing.
- Confirm the account deletion modal remains fully usable on phones.

## Follow-Up Fix Buckets

### Layout density
- Reduce padding, chip counts, or metadata lines when cards feel too tall.

### Touch targets
- Raise any tap area that feels smaller than a thumb target.

### Keyboard overlap
- Move fixed footers or add safe-area spacing when fields or buttons are hidden behind the mobile keyboard.

### Calendar simplification
- If month view still feels too dense after device testing, consider hiding it behind a secondary action on phones and keeping `목록` / `주` as primary mobile views.
