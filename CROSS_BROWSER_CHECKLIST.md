# Cross Browser Checklist

## Target Browsers

- Chrome latest
- Safari latest
- Edge latest
- iPhone Safari
- Android Chrome

## Auth

- Email magic link sends successfully in every target browser.
- Clicking the magic link in the same browser creates a session correctly.
- The original login tab auto-redirects to `/dashboard` after the session is created.
- Opening the magic link in a different browser does not incorrectly authenticate the original browser.
- Google login completes successfully in every target browser.
- New Google users land on `/onboarding`.
- Existing users land on `/dashboard`.
- `/login` redirects to `/dashboard` when the user is already authenticated.
- Safari keeps the auth session after redirect-based login flows.

## Layout And Scrolling

- `dashboard`, `applications`, `application detail`, `calendar`, `materials`, `analytics`, and `settings` scroll inside the content area when the viewport shrinks.
- Sticky top bars remain visible and stable while scrolling.
- Sidebar does not overlap or cut off page content.
- Horizontal overflow can be reached with scrolling instead of clipping.
- Modal content scrolls internally when content height exceeds the viewport.

## Applications Page

- Search input works consistently across browsers.
- Filter popover opens, applies, and resets correctly.
- Stage and result dropdowns open and close correctly.
- Clicking the same badge again closes the dropdown.
- Pagination appears when total items exceed one page.
- Pagination updates the `page` query param correctly.
- Delete confirmation appears and delete toast is shown.
- Table layout remains usable on narrower widths.

## Application Detail Page

- Detail header and summary cards render without layout breakage.
- Edit dialog opens and saves correctly.
- Notes edit/save works consistently.
- Schedule creation modal works in all target browsers.
- Asset creation, linking, and unlinking work consistently.
- Asset unlink confirm appears before unlink.
- Linked asset cards open the correct modal.
- Viewer modal can edit written assets correctly.

## Calendar

- Month, week, and list views switch correctly.
- Header controls remain usable on narrower widths.
- Schedule filter chips toggle correctly.
- Creating an event updates the UI immediately without refresh.
- Editing an event updates the UI immediately without refresh.
- Deleting an event removes it from the UI immediately without refresh.
- Left mini calendar, main calendar, and right detail panel all remain scrollable when needed.
- Date and time inputs are usable in Safari and iPhone Safari.

## Materials

- Materials list loads with skeleton UI first, then real content.
- Card click opens the same modal as the explicit open action.
- Card menu opens correctly and does not break hydration.
- Duplicate and delete actions work consistently.
- Pagination appears when there are more than 6 materials.
- Pagination stays aligned at the bottom-right of the content area.
- Create modal enforces required fields:
- Upload mode requires `자료 이름` and `파일`.
- Write mode requires `제목`.
- Create modal scrolls internally when cover letter items increase.
- Copy answer button works for cover letters.
- Download works for file assets in supported browsers.
- Clipboard fallback message appears gracefully when unsupported.

## Analytics

- Skeleton UI shows while analytics data loads.
- Empty state appears when there are no applications.
- Error state appears when analytics fetch fails.
- Period buttons only show ranges actually available in the data.
- If only one month of data exists, only `1개월` is visible.
- KPI cards, funnel bars, and monthly chart render without breaking in all target browsers.

## Settings

- Actual login provider is shown accurately:
- `Google` for Google OAuth users.
- `이메일 링크` for magic link users.
- Name edit/save works correctly.
- Dashboard guide reset works correctly.
- Logout works correctly.
- Account deletion works correctly when the service role key is configured.

## Forms

- `input[type="date"]` works correctly in all target browsers.
- `input[type="time"]` works correctly in all target browsers.
- `select` styling remains usable even where native rendering differs.
- Autofill does not break layout.
- Required field states are visually clear.
- Enter, Escape, and Tab interactions behave naturally.

## File Upload, Clipboard, And Download

- File picker works correctly.
- Drag and drop works correctly where supported.
- Signed URL download works correctly in Chrome, Safari, and Edge.
- Clipboard copy works in supported browsers.
- Unsupported clipboard environments show a clear error message.

## Branding And Assets

- Favicon shows the latest ApplyNote logo in Chrome, Safari, and Edge.
- Header and sidebar logo display consistently.
- SVG icons do not appear blurry or clipped.
- GIF/image sections on the landing page do not break layout on narrower widths.

## Accessibility

- Focus moves into modals when they open.
- `Esc` closes modals where expected.
- Interactive controls are reachable by keyboard.
- Focus ring is visible on actionable elements.
- Icon-only buttons have accessible labels.

## Highest-Risk Areas For This Project

- Safari auth cookies and redirect flows
- Date/time input behavior
- Modal internal scrolling
- Clipboard and file download behavior
- Narrow-width layouts in calendar and applications pages

## Recommended Test Order

### 1. Auth First

- Test Google login in Chrome.
- Test magic link login in Chrome.
- Test magic link login in Safari.
- Confirm new users land on `/onboarding`.
- Confirm existing users land on `/dashboard`.
- Confirm the original login tab auto-redirects after magic link authentication.

### 2. Core Layout And Responsive Checks

- Open `dashboard`, `applications`, `application detail`, `calendar`, `materials`, `analytics`, and `settings`.
- Reduce viewport width gradually.
- Confirm content scrolls inside the page area instead of clipping.
- Confirm sticky headers remain usable.

### 3. Calendar And Date/Time Inputs

- Create, edit, and delete events in Chrome.
- Repeat create and edit flows in Safari.
- Specifically verify `date` and `time` inputs in Safari and iPhone Safari.
- Confirm UI updates immediately without refresh.

### 4. Applications Flows

- Add a new application.
- Edit an existing application.
- Change stage and result.
- Delete an application.
- Verify pagination, filtering, and search together.

### 5. Materials Flows

- Upload a file asset.
- Create a written asset.
- Open, edit, duplicate, and delete assets.
- Verify pagination with more than 6 assets.
- Test copy answer and file download.
- Repeat clipboard and download checks in Safari.

### 6. Analytics

- Verify loading, empty, and error states.
- Verify available period buttons match the actual data range.
- Verify charts and KPI cards render correctly in Chrome, Safari, and Edge.

### 7. Settings And Account Actions

- Verify actual login provider label.
- Edit name.
- Reset dashboard guide visibility.
- Test logout.
- Test account deletion in an environment where `SUPABASE_SERVICE_ROLE_KEY` is configured.

### 8. Mobile Pass

- Run the most important flows on iPhone Safari:
- login
- onboarding
- applications list
- application detail
- calendar
- materials modal
- settings
- Repeat the same flows on Android Chrome.
- Check both `390px` and `430px` widths for wrapped controls, pagination placement, and modal body scrolling.

### 9. Final Accessibility Pass

- Keyboard-only pass on major flows.
- Modal focus and `Esc` behavior.
- Focus ring visibility.
- Screen-reader labels on icon-only buttons.
