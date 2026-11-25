/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#111111',
    tint: '#FFB84D',
    background: '#FAF9F6',
    foreground: '#111111',
    card: '#FFFDF9',
    cardForeground: '#111111',
    primary: '#FFB84D',
    primaryForeground: '#111111',
    secondary: '#F0EDE6',
    secondaryForeground: '#111111',
    muted: '#F1EEE8',
    mutedForeground: '#706D66',
    accent: '#F8E5C5',
    accentForeground: '#111111',
    destructive: '#B94B3D',
    destructiveForeground: '#FFF9F3',
    border: '#E7E2D9',
    input: '#DED8CE',
  },
  dark: {
    text: '#F6F1E9',
    tint: '#FFB84D',
    background: '#191817',
    foreground: '#F6F1E9',
    card: '#242220',
    cardForeground: '#F6F1E9',
    primary: '#FFB84D',
    primaryForeground: '#111111',
    secondary: '#302E2A',
    secondaryForeground: '#F6F1E9',
    muted: '#302E2A',
    mutedForeground: '#B8B1A6',
    accent: '#49391F',
    accentForeground: '#F6F1E9',
    destructive: '#D96B5D',
    destructiveForeground: '#1B1715',
    border: '#3A3732',
    input: '#49443D',
  },
  radius: 8,
};

export default colors;
