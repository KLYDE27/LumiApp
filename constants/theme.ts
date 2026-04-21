// =============================================================================
// LUMI AI — DESIGN SYSTEM TOKENS
// Single source of truth for all colors, fonts, spacing, and gradients.
// =============================================================================

export const Colors = {
  // --- LIGHT MODE (Not primary use-case, kept for system compatibility) ---
  light: {
    text: '#00264D',
    background: '#F8F9FA',
    tint: '#F4D36D',
    icon: '#F4916D',
    tabIconDefault: '#00264D',
    tabIconSelected: '#F4916D',
  },

  // --- DARK MODE (Primary app theme) ---
  dark: {
    text: '#F8F9FA',
    background: '#00264D',
    tint: '#F4D36D',
    icon: '#F4916D',
    tabIconDefault: '#F8F9FA',
    tabIconSelected: '#F4D36D',
  },

  // --- BRAND PALETTE (Use these directly in all screen files) ---
  brand: {
    // Core
    oxfordBlue: '#00264D',
    yellow: '#F4D36D',
    coral: '#F4916D',
    stallionBlack: '#141C1E',
    creamWhite: '#F8F9FA',

    // Semantic
    red: '#D42459',
    green: '#10B981',

    // Overlays & Borders (Pre-defined for consistency)
    cardBorder: 'rgba(255, 255, 255, 0.07)',
    cardBorderAccent: 'rgba(244, 145, 109, 0.3)',
    inputBackground: 'rgba(255, 255, 255, 0.05)',
    overlayDark: 'rgba(0, 38, 77, 0.85)',
    overlayBlack: 'rgba(0, 0, 0, 0.5)',
    textMuted: 'rgba(248, 249, 250, 0.5)',

    // Gradients (Use with LinearGradient / RadialGradient)
    gradient: ['#F4D36D', '#F4916D'] as [string, string],            // Cards & Buttons
    gradientDark: ['#141C1E', '#00264D'] as [string, string],        // Chat card BG
    exchangeGradient: ['#F4D36D', '#141C1E'] as [string, string],    // Exchange reward cards
    radialGradient: ['#F4D36D', '#FFA45C', '#F4916D'] as [string, string, string], // BG spheres
  },
} as const;

// =============================================================================
// TYPOGRAPHY
// =============================================================================
export const Fonts = {
  // Display — Montserrat Alternates Bold (32px page headers)
  display: 'MontserratAlternates-Bold',

  // Heading — Montserrat Bold (24px section headers)
  heading: 'Montserrat-Bold',

  // Body — Montserrat Regular (16px body text)
  body: 'Montserrat-Regular',

  // Caption — Montserrat Regular (12px small text)
  caption: 'Montserrat-Regular',

  // Functional — Inter Regular (inputs, timestamps, dense UI)
  functional: 'Inter-Regular',

  // Aliases kept for backward compatibility with existing components
  sans: 'Montserrat-Regular',
  rounded: 'MontserratAlternates-Bold',
  bold: 'Montserrat-Bold',
  mono: 'Inter-Regular',
} as const;

// =============================================================================
// SPACING (8pt grid)
// =============================================================================
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

// =============================================================================
// BORDER RADIUS
// =============================================================================
export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 100,
} as const;

// =============================================================================
// FONT SIZES
// =============================================================================
export const FontSize = {
  display: 32,
  sectionHeader: 24,
  body: 16,
  caption: 12,
} as const;
