---
name: offline
colors:
  surface: '#131318'
  surface-dim: '#131318'
  surface-bright: '#39383e'
  surface-container-lowest: '#0e0e13'
  surface-container-low: '#1b1b20'
  surface-container: '#1f1f25'
  surface-container-high: '#2a292f'
  surface-container-highest: '#35343a'
  on-surface: '#e4e1e9'
  on-surface-variant: '#c8c8ab'
  inverse-surface: '#e4e1e9'
  inverse-on-surface: '#303036'
  outline: '#929277'
  outline-variant: '#474832'
  surface-tint: '#c3d000'
  primary: '#ffffff'
  on-primary: '#2f3300'
  primary-container: '#deed00'
  on-primary-container: '#626900'
  inverse-primary: '#5c6300'
  secondary: '#ffb1c3'
  on-secondary: '#66002c'
  secondary-container: '#ff4b89'
  on-secondary-container: '#590026'
  tertiary: '#ffffff'
  on-tertiary: '#00363a'
  tertiary-container: '#7df4ff'
  on-tertiary-container: '#006f77'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#deed00'
  primary-fixed-dim: '#c3d000'
  on-primary-fixed: '#1b1d00'
  on-primary-fixed-variant: '#454a00'
  secondary-fixed: '#ffd9e0'
  secondary-fixed-dim: '#ffb1c3'
  on-secondary-fixed: '#3f0019'
  on-secondary-fixed-variant: '#8f0041'
  tertiary-fixed: '#7df4ff'
  tertiary-fixed-dim: '#00dbe9'
  on-tertiary-fixed: '#002022'
  on-tertiary-fixed-variant: '#004f54'
  background: '#131318'
  on-background: '#e4e1e9'
  surface-variant: '#35343a'
typography:
  display-xl:
    fontFamily: Space Grotesk
    fontSize: 64px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Space Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  container-margin: 20px
  gutter: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style

This design system is engineered for the next generation of social interaction, blending high-octane energy with approachable usability. The aesthetic is a hybrid of **High-Contrast Bold** and **Glassmorphism**, creating a digital environment that feels like a curated late-night event.

The brand personality is **energetic, authentic, and unapologetically social**. It prioritizes motion and vibrancy to mirror the fast-paced content consumption of Gen Z users. Key stylistic pillars include:
- **Kinetic Energy:** Use of vibrant gradients and neon accents to guide the eye.
- **Visual Depth:** Semi-transparent "glass" layers that sit atop deep, immersive backgrounds.
- **Expressive Structure:** Mixing rigid geometric layouts with organic, floating elements.

## Colors

The palette is anchored in a **Deep Midnight** (`#0A0A0F`) foundation to make foreground elements pop with maximum luminosity.

- **Electric Yellow (Primary):** Used for core CTAs and high-priority interactions. It signifies energy and action.
- **Hyper Pink (Secondary):** Used for social triggers, likes, and expressive UI accents.
- **Cyan Neon (Tertiary):** Reserved for technical indicators, active states, and secondary highlights.
- **Surface Tiers:** Backgrounds use varying shades of midnight with subtle navy tints to create hierarchical separation without losing the dark-mode immersion.

## Typography

The typography strategy pairs the technical, expressive character of **Space Grotesk** for headlines with the functional clarity of **Inter** for long-form content.

- **Headlines:** Should always use Space Grotesk. For display sizes, use tight letter-spacing to create a "compact-impact" look.
- **Body:** Inter handles all descriptive text. Maintain a generous line height (1.5+) to ensure readability against dark, vibrant backgrounds.
- **Interactive Labels:** Use Space Grotesk in all-caps for buttons and navigation items to maintain the energetic brand voice.

## Layout & Spacing

The design system utilizes a **fluid grid** optimized for mobile-first consumption.

- **Grid:** A 4-column grid for mobile and an 8-column grid for tablet. Gutters are kept tight (16px) to maximize screen real estate for media content.
- **Safe Zones:** 20px horizontal margins ensure content doesn't bleed into the edges of modern mobile displays.
- **Rhythm:** All spacing follows a 4px baseline. Use `stack-lg` (32px) to separate major content sections and `stack-sm` (8px) for internal component grouping.

## Elevation & Depth

Depth is communicated through **Glassmorphism** and **Glow-shadows** rather than traditional grey shadows.

- **The Glass Effect:** Floating panels use a 20% opacity white fill with a 16px-24px backdrop blur. This allows the vibrant background accents to "bleed" through the UI.
- **Active Elevation:** Primary elements (like active story bubbles or buttons) use an outer glow matching the element's color (e.g., a 10px Electric Yellow blur at 30% opacity) instead of a black shadow.
- **Z-Index:** High-priority modals and sheets should feature a subtle 1px border stroke (15% white) to define edges against the deep background.

## Shapes

The shape language is **Rounded**, avoiding the harshness of sharp corners while maintaining a structured feel.

- **Core Elements:** Cards and input fields use a 0.5rem (8px) radius.
- **Expressive Elements:** Profile avatars and "featured" content cards use `rounded-xl` (24px) or fully organic "squircle" shapes to feel more friendly and approachable.
- **Buttons:** Primary buttons use a pill-shape (full radius) to maximize "tappability" and contrast against rectangular content blocks.

## Components

- **Buttons:** The primary button is a solid "Electric Yellow" pill with black Space Grotesk text. Secondary buttons should be "Glass" style with a Hyper Pink border.
- **Chips:** Small, pill-shaped tags used for interests or categories. Use Hyper Pink backgrounds with 10% opacity and a solid pink border.
- **Cards:** Media-heavy cards use the Glassmorphic style. Content info is overlaid on the bottom 30% of the image using a dark-to-transparent gradient.
- **Inputs:** Dark backgrounds (`#1A1A24`) with a 1px "Tertiary Cyan" border that glows when focused.
- **Lists:** Simple, high-contrast rows. Use a 1px bottom border (`#ffffff10`) to separate items.
- **Specialty - "Vibe" Bubbles:** Floating, organic-shaped navigation or reaction elements that use soft gradients between Hyper Pink and Electric Yellow.
