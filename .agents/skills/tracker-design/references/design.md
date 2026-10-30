# Tracker design system

## Purpose and implementation status

Adapted from the user-supplied **StarChart Design System**. Keep its deep-space backgrounds, nebula purple, star yellow, rounded forms, fonts, and celebratory highlights. Tracker is a personal offline fitness app: examples refer to routines, workout sessions, completed sets, body measurements, and personal records. The theme does not introduce rewards, chores, child-oriented copy, or new app behavior.

This reference is self-contained. The original Downloads file is not required.

At authoring, the project uses Expo SDK 57, NativeWind 4.2.7, and Tailwind CSS 3.4.17. `src/theme/tokens.json` currently registers only `background: #ffffff`, `foreground: #111827`, and `muted: #6b7280`; Tailwind imports its `colors`. Custom fonts and the proposed tokens below are **not installed** by this skill. Reinspect the app before future implementation.

Contents: [colors](#colors), [typography](#typography), [spacing-and-radius](#spacing-and-radius), [glows](#glows), [proposed-tailwind-setup](#proposed-tailwind-setup), [component-recipes](#component-recipes), [mobile-behavior-and-verification](#mobile-behavior-and-verification).

## Colors

Store shared colors in the existing JSON token source when implementation requires them. Names below define the proposed contract, including compatibility aliases for current classes.

| Token / class suffix            | Value     | Role                                               |
| ------------------------------- | --------- | -------------------------------------------------- |
| `background`, `surface`         | `#1E1B4B` | Deep Space, app background and headers             |
| `surface-raised`                | `#2E2A6E` | Cards                                              |
| `surface-sunken`                | `#141136` | Inputs                                             |
| `surface-overlay`               | `#3D3890` | Tooltips and floating surfaces                     |
| `nebula`                        | `#A78BFA` | Interactive accents and selection                  |
| `star`                          | `#FDE047` | Primary actions and accomplishments                |
| `success`                       | `#4ADE80` | Completed sets and successful saves                |
| `warning`                       | `#FBBF24` | Reminders or attention needed                      |
| `error`                         | `#F87171` | Validation feedback and destructive controls       |
| `info`                          | `#60A5FA` | Guidance                                           |
| `locked`                        | `#8B82C3` | Unavailable state accent, only where applicable    |
| `foreground`, `content-primary` | `#F5F3FF` | Main text; added default                           |
| `content-secondary`             | `#DDD6FE` | Labels and supporting text; added default          |
| `muted`, `content-tertiary`     | `#C4B5FD` | Helper text and inactive navigation; added default |
| `border-default`                | `#8B82C3` | Dividers and control outlines; added default       |

The source left content colors and the default border undefined. These added defaults fill those gaps. Use dark surfaces throughout; white can appear in content, not as a page background.

### Contrast corrections

Require at least 4.5:1 for enabled text, including helper text. Default primary/secondary/tertiary text meets this on all four opaque surfaces above; the lowest ratio is tertiary on overlay, approximately 5.25:1. Recheck composed colors, transparency, and interaction states.

- Primary labels: Deep Space on star yellow, approximately 12.13:1.
- Selected filter labels: Deep Space on nebula, approximately 5.87:1. Replace the source's white label, which is approximately 2.72:1.
- Destructive labels: Deep Space on error red, approximately 5.78:1. Replace the source's white label, which is approximately 2.77:1.
- Nebula and red text narrowly meet 4.5:1 on raised surfaces and fail on overlays. Use primary/secondary text for overlay content and for tinted status fills; retain the accent as a border, dot, or icon with a text label.
- Use secondary text for locked labels: the original locked accent fails 4.5:1 on raised cards. Keep the locked color as decoration.
- Default borders exceed 3:1 against background, raised, and sunken surfaces. On overlays use nebula or a stronger outline for essential control boundaries. Do not convey state through color alone.

Reserve red-filled destructive actions for deletion or similarly irreversible operations. Red error text may still identify invalid input; it does not imply a destructive action.

## Typography

Preserve the original families and roles. Values are design sizes in CSS pixels, interpreted as logical layout units on native. Keep system text scaling enabled and let controls grow vertically.

| Role  | Family / weight | Size | Line height | Class pair after setup          |
| ----- | --------------- | ---- | ----------- | ------------------------------- |
| h1    | Fredoka 700     | 36   | 43.2 (1.2)  | `font-heading-bold text-h1`     |
| h2    | Fredoka 700     | 28   | 35 (1.25)   | `font-heading-bold text-h2`     |
| h3    | Fredoka 600     | 22   | 28.6 (1.3)  | `font-heading-semibold text-h3` |
| h4    | Fredoka 600     | 18   | 24.3 (1.35) | `font-heading-semibold text-h4` |
| body  | DM Sans 400     | 16   | 24 (1.5)    | `font-body text-body`           |
| small | DM Sans 400     | 14   | 21 (1.5)    | `font-body text-small`          |
| tiny  | DM Sans 500     | 12   | 16.8 (1.4)  | `font-body-medium text-tiny`    |
| mono  | Space Mono 400  | 14   | 22.4 (1.6)  | `font-mono text-mono`           |

Use 16 for body copy, at least 14 for explanatory text, and 12 only for short metadata or status labels. Labels use DM Sans 600 at 14; helpers use DM Sans 400 at 12. Space Mono suits timers and aligned numeric values with explicit units such as kg, reps, and cm. Do not turn fitness copy into astronomical jargon.

### Font prerequisite

NativeWind's font utilities select fonts; they do not load them. Before using the proposed families, bundle licensed font files for offline operation and load or embed the required weights using the installed Expo version's supported font workflow. Verify actual family names on Android and iOS. The example aliases below assume a runtime font map with exactly those keys; an embedding workflow must map to its actual native family names instead.

Use real weight files or verified variable-font support; do not assume `font-semibold` synthesizes the correct custom font. Do not ship font arrays as native fallback chains. This skill adds no font assets or dependencies.

## Spacing and radius

The original scale describes an 8-unit rhythm with a 4-unit half step. Its `sp-3` means 16, unlike Tailwind's `3`. Keep Tailwind's standard spacing keys intact; extend with named `sp-*` keys.

| Source token | Exact value | Example after setup |
| ------------ | ----------- | ------------------- |
| sp-1         | 4           | `gap-sp-1`          |
| sp-2         | 8           | `gap-sp-2`          |
| sp-3         | 16          | `px-sp-3`           |
| sp-4         | 24          | `p-sp-4`            |
| sp-5         | 32          | `gap-sp-5`          |
| sp-6         | 48          | `py-sp-6`           |
| sp-7         | 64          | `mt-sp-7`           |
| sp-8         | 96          | `pb-sp-8`           |

The current NativeWind Metro setup leaves `inlineRem` at its default 14, while browser rem sizing can differ. A standard `p-6` therefore must not be described as exactly 24 on native. Use the explicit px-valued tokens below or static arbitrary values such as `px-[16px]`. Do not change global rem behavior merely to style one screen.

| Radius | Value             | Use / class after setup                                               |
| ------ | ----------------- | --------------------------------------------------------------------- |
| sm     | 8                 | Badges and tooltips: `rounded-badge`                                  |
| md     | 12                | Inputs: `rounded-control`                                             |
| lg     | 16                | Cards and modals: `rounded-card`                                      |
| pill   | 9999              | Buttons and pills: `rounded-pill`                                     |
| circle | 50% visual intent | Equal width/height with `rounded-pill` for avatars and radio controls |

Checkboxes use the source's separate 6-unit radius. Avoid percentage border radii as a cross-platform assumption.

## Glows

Keep glow color families separate on each element. These values retain the source's visual intent; native shadows are approximations and require device inspection.

| Glow      | Radius | Color     | Opacity | Typical use                       |
| --------- | ------ | --------- | ------- | --------------------------------- |
| nebula-sm | 8      | `#A78BFA` | 0.30    | Focus or interaction              |
| nebula-md | 16     | `#A78BFA` | 0.40    | Focused card                      |
| nebula-lg | 32     | `#A78BFA` | 0.50    | Modal or hero                     |
| star-sm   | 8      | `#FDE047` | 0.35    | Primary action or idle badge      |
| star-md   | 16     | `#FDE047` | 0.50    | Achievement card                  |
| star-lg   | 32     | `#FDE047` | 0.60    | Brief personal-record celebration |

Web can use named single-layer Tailwind shadows. NativeWind 4 translates named shadows to native shadow properties, including Android elevation; exact colored glow appearance is not guaranteed. Test named `shadow-glow-*` utilities on devices before relying on them. On iOS use a supported native shadow style when necessary. On Android prefer a colored border and subtle tinted surface when a halo cannot render consistently; do not add a library just for blur parity. Use a non-clipping outer wrapper if the inner card clips its children.

Apply glows sparingly. Do not animate shadows across every list row. Keep achievements brief and disable nonessential pulsing, scaling, and bursts when reduced motion is enabled. A static accent border must still communicate the state without motion or glow.

## Proposed Tailwind setup

**Documentation only.** Merge these foundations when a UI task needs them; do not replace unrelated existing configuration. Colors belong in `src/theme/tokens.json`, with this proposed shape:

```json
{
  "colors": {
    "background": "#1E1B4B",
    "foreground": "#F5F3FF",
    "muted": "#C4B5FD",
    "surface": {
      "DEFAULT": "#1E1B4B",
      "raised": "#2E2A6E",
      "sunken": "#141136",
      "overlay": "#3D3890"
    },
    "content": {
      "primary": "#F5F3FF",
      "secondary": "#DDD6FE",
      "tertiary": "#C4B5FD"
    },
    "border": { "default": "#8B82C3" },
    "nebula": "#A78BFA",
    "star": "#FDE047",
    "success": "#4ADE80",
    "warning": "#FBBF24",
    "error": "#F87171",
    "info": "#60A5FA",
    "locked": "#8B82C3"
  }
}
```

Tailwind 3 configuration example, preserving the project's existing preset and content glob:

```js
const { colors } = require('./src/theme/tokens.json');

module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors,
      spacing: {
        'sp-1': '4px',
        'sp-2': '8px',
        'sp-3': '16px',
        'sp-4': '24px',
        'sp-5': '32px',
        'sp-6': '48px',
        'sp-7': '64px',
        'sp-8': '96px',
      },
      borderRadius: {
        badge: '8px',
        control: '12px',
        card: '16px',
        checkbox: '6px',
        pill: '9999px',
      },
      fontFamily: {
        'heading-bold': ['Fredoka_700Bold'],
        'heading-semibold': ['Fredoka_600SemiBold'],
        body: ['DMSans_400Regular'],
        'body-medium': ['DMSans_500Medium'],
        'body-semibold': ['DMSans_600SemiBold'],
        mono: ['SpaceMono_400Regular'],
      },
      fontSize: {
        h1: ['36px', { lineHeight: '43.2px' }],
        h2: ['28px', { lineHeight: '35px' }],
        h3: ['22px', { lineHeight: '28.6px' }],
        h4: ['18px', { lineHeight: '24.3px' }],
        body: ['16px', { lineHeight: '24px' }],
        small: ['14px', { lineHeight: '21px' }],
        tiny: ['12px', { lineHeight: '16.8px' }],
        mono: ['14px', { lineHeight: '22.4px' }],
      },
      boxShadow: {
        'glow-nebula-sm': '0 0 8px rgba(167, 139, 250, 0.30)',
        'glow-nebula-md': '0 0 16px rgba(167, 139, 250, 0.40)',
        'glow-nebula-lg': '0 0 32px rgba(167, 139, 250, 0.50)',
        'glow-star-sm': '0 0 8px rgba(253, 224, 71, 0.35)',
        'glow-star-md': '0 0 16px rgba(253, 224, 71, 0.50)',
        'glow-star-lg': '0 0 32px rgba(253, 224, 71, 0.60)',
      },
      // Restrain Android elevation; halo radius is not elevation height.
      elevation: {
        'glow-nebula-sm': '2',
        'glow-nebula-md': '4',
        'glow-nebula-lg': '6',
        'glow-star-sm': '2',
        'glow-star-md': '4',
        'glow-star-lg': '6',
      },
    },
  },
  plugins: [],
};
```

Continue using `className` on React Native components and the existing `@tailwind` CSS directives. Do not introduce Tailwind 4 `@theme` syntax or NativeWind 5 setup into this stack. Keep full class alternatives in source; avoid constructions such as `bg-${color}`. Use the shared color tokens for navigator options or native props that need values rather than class strings.

## Component recipes

These recipes require the proposed tokens and loaded font aliases. Text color and font classes go on `Text`, not its wrapping `View` or `Pressable`; native text styling does not inherit like browser CSS. Reuse shared primitives where present.

### Buttons

All variants are pill-shaped. Source sizes are small 14 text / 32 height / 6-by-16 padding, medium 16 / 40 / 10-by-24, and large 18 / 48 / 14-by-32. These nominal heights conflict with touch targets and text-plus-padding dimensions: retain the text and padding, use **minimum height 44**, and allow the content to grow. Do not enforce fixed heights.

| Variant     | Container recipe                                                     | Label recipe                                          | Feedback                                                 |
| ----------- | -------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------- |
| Primary     | `rounded-pill bg-star px-sp-4 py-[10px] min-h-[44px]`                | `font-body-semibold text-body text-background`        | Pressed: slight opacity change; optional small star glow |
| Secondary   | `rounded-pill border-2 border-nebula px-sp-4 py-[10px] min-h-[44px]` | `font-body-semibold text-body text-nebula`            | Pressed: nebula at 15%; focus: nebula outline/glow       |
| Ghost       | `rounded-pill px-sp-4 py-[10px] min-h-[44px]`                        | `font-body-semibold text-body text-content-secondary` | Pressed: nebula at 10%                                   |
| Destructive | `rounded-pill bg-error px-sp-4 py-[10px] min-h-[44px]`               | `font-body-semibold text-body text-background`        | Pressed: slight opacity change; optional red glow        |

Use `items-center justify-center` on each button. Secondary and ghost fills are transparent at rest. A destructive focus glow, if used, follows the source's 12 radius / red / 40% opacity; do not use it as the only focus indicator.

Disabled controls use actual disabled semantics, 0.4 opacity, no interaction feedback, and no glow. For secondary buttons, use a primary-content label while the purple tint is visible, and on overlay surfaces even at rest; nebula text may fail contrast against those backgrounds. Opacity recipes require contrast inspection against their actual background. Web hover may brighten or tint, but mobile interaction must not depend on hover.

Example primary action after foundation setup:

```tsx
import { Pressable, Text } from 'react-native';

export function StartWorkoutButton({
  disabled = false,
  onPress,
}: {
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`rounded-pill bg-star px-sp-4 min-h-[44px] items-center justify-center py-[10px] ${disabled ? 'opacity-40' : 'active:opacity-90'}`}
    >
      <Text className="font-body-semibold text-body text-background">
        Start workout
      </Text>
    </Pressable>
  );
}
```

### Cards

- Default: `rounded-card border border-border-default bg-surface-raised p-sp-4`.
- Achievement: replace the default border with `border-star`; optionally use `shadow-glow-star-md` after device verification. Use for an actual personal record or completed milestone, not every workout card.
- A workout summary can show routine name, date, duration, volume, and completed sets. Labels and units stay visible as text. Avoid fitting all metrics into narrow, fixed-width cells.

### Inputs

Use a sunken surface, 12 radius, 2-unit default border, 10 vertical / 16 horizontal padding, 16-unit DM Sans text, and minimum height 44. Base recipe: `min-h-[44px] rounded-control border-2 border-border-default bg-surface-sunken px-sp-3 py-[10px] font-body text-body text-content-primary`.

Labels: DM Sans 600 at 14, secondary content, 6-unit bottom margin. Helpers: DM Sans 400 at 12 with `mt-sp-1`, tertiary content. Use `TextInput` with a persistent visible label and an accessible name; use the native placeholder color prop when required.

Focused border: nebula with optional small nebula glow. Error: red border, red helper text on sunken/background surfaces, and optional red 8-radius / 30% glow. On low-contrast raised/tinted backgrounds keep error explanation in primary text with a red accent. Disabled: default border and 0.4 opacity, with non-editable semantics. On web, hover may change the border to nebula. Supply a suitable numeric keyboard for measurements while preserving the feature's existing input rules.

### Chips

- Filter: transparent fill, secondary text, default 1-unit border, pill radius, 4 vertical / 14 horizontal padding. Selected: nebula fill and Deep Space label, optional small nebula glow. Expose selected state and ensure an interactive chip's target is at least 44 even if its visual pill is smaller.
- Status: pill radius, DM Sans 600 at 12, 4 vertical / 12 horizontal padding. Source tints are 20% success for completed, warning for pending, error for missed, and locked for unavailable. Use primary text over those tints and a matching accent dot/border to retain contrast; include the status word. Only show states that exist in the feature.

### Lists and selection controls

- List: transparent surface, 1-unit default dividers, 12 vertical / 16 horizontal row padding, minimum 44 interactive row height. A 32-unit leading icon area is centered. Pressed tint: nebula 8%; selected tint: nebula 15%. Trailing content can be set counts, status labels, or chevrons. Use complete classes such as `bg-nebula/[0.08]` and `bg-nebula/[0.15]` when the named token is registered.
- Checkbox: 22-square visual, 6 radius, 2-unit default outline; checked fill nebula with a white 2-unit-stroke checkmark. White here is an icon, not text; it is marginal against nebula, so use Deep Space for the checkmark to exceed 3:1. Wrap in a labeled target of at least 44 and expose checked state. Add focus feedback and 0.4 opacity when disabled.
- Radio: 22-square circle, 2-unit default outline; selected nebula border and 10-unit nebula inner dot. Use a labeled target of at least 44, selected/checked semantics appropriate to the control, focus feedback, and disabled semantics.
- Keep icon text labels visible when meaning is otherwise unclear. Pure decoration need not receive a redundant label. Do not introduce an icon dependency for a single state indicator.

### Tooltips and overlays

Source tooltip: overlay surface, primary content at 13, 8 radius, 6 vertical / 12 horizontal padding, optional small nebula glow, maximum width 240, and optional matching 6-unit arrow. Source pointer delays are 300ms show / 100ms hide on web. On mobile use an explicit accessible info action when needed; essential guidance belongs inline and must not rely on hover or long press. Verify overlay dismissal, focus, and screen-reader behavior when implementing one.

## Mobile behavior and verification

- Honor safe areas and existing Expo Router structure. Include startup, navigation, and modal surfaces in theme work when the requested change affects them; do not leave unreadable light-shell/dark-content combinations.
- Keep at least 44-by-44 logical touch areas. Use minimum sizes, wrapping, scrolling, and flexible rows so labels, units, and large text are not clipped.
- Keep state in the feature's existing model. Visual examples are not new data requirements; target reps and actual reps remain distinct, and historical records retain their existing behavior.
- Confirm offline fonts, contrast of actual composite colors, focus and pressed feedback, accessible names/states, disabled behavior, and keyboard visibility. Use a visible outline or text for state even when glow or animation is unavailable.
- Test a narrow phone and larger text, Android first and iOS where available. Inspect empty/loading/error states that the requested feature exposes. Honor reduced-motion preferences using the installed platform APIs after reading their current documentation.
- Run lint and typecheck. Report runtime or platform checks that were unavailable instead of claiming they passed.

## Implementation sources

These clarify implementation mechanics; the tables above contain the maintained Tracker design contract. Read current matching docs again if installed versions change.

- [Tailwind CSS 3 theme extension](https://v3.tailwindcss.com/docs/theme)
- [NativeWind font family and loading limitations](https://www.nativewind.dev/docs/tailwind/typography/font-family)
- [NativeWind shadow compatibility](https://www.nativewind.dev/docs/tailwind/effects/box-shadow)
- [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/)
- [Expo SDK 57 fonts](https://docs.expo.dev/versions/v57.0.0/sdk/font/)
- [Expo documentation index for other topics](https://docs.expo.dev/llms.txt)

The 14-unit rem default and named-shadow behavior were also checked against the project's installed NativeWind 4 sources. Do not copy older `styled()` examples or migrate to another major version just because a documentation page advertises it.
