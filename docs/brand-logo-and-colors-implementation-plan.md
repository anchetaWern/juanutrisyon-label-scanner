# Brand logo, app icons and brand greens: implementation plan

## Goal

Make the scanner use the main Juan Nutrisyon app's logo and brand greens.

## Decisions

- The header brand link becomes the full wordmark logo. The scan-icon square, the "Juan Nutrisyon" text and the "Nutrition Label Scanner" subtitle are removed.
- Only the brand greens change. Backgrounds, text, borders, status colors, nutrient colors and fonts stay as they are.
- The scanner gets a favicon, an Apple touch icon and manifest icons.

## Source

All paths below are in `~/projects/juanutrisyon/nuxt-juanutrisyon`.

| Item | File |
| --- | --- |
| Wordmark | `public/images/juan-nutrisyon-logo.jpg` (6978×998, white background) |
| Icons | `public/icons/icon-192x192.png`, `public/icons/icon-512x512.png` (transparent) |
| Colors | `src/design-system/tokens.js` |

| Token | Value | Use in the scanner |
| --- | --- | --- |
| `brand600` | `#598D21` | Primary: buttons, chips, focus ring, upload icon, theme color |
| `brand700` | `#496F1A` | Small text and text links |
| `brandSoft` | `#F2F8E8` | Soft brand tint |
| `brand500` | `#74B612` | The logo's green. Already used in the macro and highlight bars; no change |

## Steps

### 1. Add the assets

- Resize the wordmark to 600px wide (4× its display width) with `sharp`, already a dev dependency, and save it as `src/assets/juan-nutrisyon-logo.webp`.
- Copy both icons to `public/icons/`.
- Create `public/icons/apple-touch-icon.png`: 180×180, the icon flattened onto white with a small margin. iOS fills transparency with black.

Keep the files local. The main app's header loads its logo from Cloudinary, but the scanner should not need a third-party request to draw its header.

### 2. Replace the brand link

In `src/App.vue`, keep the `router-link`, its `to="/"` and its `aria-label`. Replace its contents with:

```vue
<img :src="logo" alt="" class="brand-logo" width="150" height="21">
```

Import `logo` from `@/assets/juan-nutrisyon-logo.webp`. The `alt` is empty because the link already has a label.

In `src/styles/main.css`:

- Remove `.brand-mark`, `.brand-title`, `.brand-subtitle` and the mobile `.brand-subtitle` rule.
- Add `.brand-logo { display: block; width: 150px; max-width: 100%; height: auto; }`.
- Keep `.brand-home`, including `min-width: 0`, so the logo can shrink beside "Help improve scanning".

### 3. Apply the brand greens

| Location | Change |
| --- | --- |
| `src/main.ts`, theme `primary` | `#598D21` |
| `src/main.ts`, theme colors | Add `'primary-darken-1': '#496F1A'` |
| `src/styles/main.css`, `--assessment-primary` | `#598D21` |
| `src/styles/main.css`, `--assessment-soft` | `#F2F8E8` |
| `src/styles/main.css`, new `--assessment-primary-text` | `#496F1A` |
| `.step-kicker`, `.assessment-photo summary`, `.quality-advice summary`, `.source-notes a` | Use `--assessment-primary-text` |
| `.edited` in `src/components/assessment/NutrientsTable.vue` | Use `--assessment-primary-text` |
| `index.html`, `theme-color` | `#598D21` |
| `public/site.webmanifest`, `theme_color` | `#598D21` |

The main app's PWA manifest uses a different theme color, `#84A42E`. This plan follows the design tokens instead.

### 4. Link the icons

In `index.html`:

```html
<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192x192.png" />
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
```

In `public/site.webmanifest`, add an `icons` array with the 192px and 512px files (`"type": "image/png"`).

## Contrast

`#598D21` against white is about 4.0:1, below the 4.5:1 WCAG AA minimum for normal-size text. The current teal passes. Step 3 uses `#496F1A` (about 5.9:1) for small text and links.

Buttons stay `#598D21` to match the main app, so white button labels and green text-style buttons remain at about 4.0:1. If AA is required, set `primary` to `#496F1A` instead.

## Verification

- Run `npm run lint`, `npm run test` and `npm run build`. No existing test refers to the brand text or the old color.
- Search `src`, `public` and `index.html` for `0b6b56`. Expect no matches.
- Check `/` and `/improve` at 320px, 390px and desktop widths. The header must not overflow, and the logo must keep its proportions.
- Click the logo on `/improve`. It should return to `/`.
- Check the browser tab icon, and that the manifest icons load without errors in DevTools.

## Out of scope

Fonts, layout, non-brand colors, maskable icons and service worker support.
