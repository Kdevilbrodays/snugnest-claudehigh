# DESIGN SYSTEM (apply to all phases)

### Colors (CSS custom properties in base.css)
```css
:root {
  --color-bg:         #faf9f5;
  --color-surface:    #ffffff;
  --color-ink:        #141413;
  --color-ink-muted:  #6b6b68;
  --color-border:     #e8e5de;
  --color-accent:     #d97757;
  --color-accent-dim: #f0e0d8;
  --color-jama:       #6a9bcc;
  --color-jama-dim:   #ddeaf7;
  --color-udhar:      #788c5d;
  --color-udhar-dim:  #e4ebda;
}
```

### Fonts (Google Fonts CDN)
```html
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Serif+Text:ital@0;1&family=DM+Sans:wght@400;500;600&family=DM+Mono&display=swap" rel="stylesheet">
```
- Display/names: `DM Serif Display`
- Body/notes: `DM Serif Text`
- UI/buttons: `DM Sans`
- All ₹ amounts: `DM Mono`

### Motion
- Page fade-in: `fadeUp` 0.3s ease
- Modal entrance: `fadeUp` 0.2s ease
- Loading shimmer: `shimmer` 1.4s ease infinite
- Global transitions: 0.15s ease on bg, color, box-shadow

### Components
- Cards: white surface, `border-radius: 10px`, `1px solid var(--color-border)`, `box-shadow: 0 1px 3px rgba(20,20,19,0.06)`
- Jama card left border: `3px solid var(--color-jama)`
- Udhar card left border: `3px solid var(--color-udhar)`
- Primary button: `background: var(--color-accent)`, white text, `DM Sans`, `border-radius: 8px`
- Secondary button: transparent, `--color-ink` text, `1px solid var(--color-border)`
- Inputs: `background: var(--color-bg)`, `1px solid var(--color-border)`, focus `1px solid var(--color-accent)`
- Amount inputs: `DM Mono` font
- Background texture: SVG topographic contour pattern at low opacity over `--color-bg`

### UI Tone
- Plain English labels. No jargon.
- Empty states: "No entries yet. Add one above or scan a diary page."
- Errors: calm inline banners, never `alert()`, never red modal popups.

---