/**
 * Single source of colour for generated PDFs.
 *
 * A PDF cannot read CSS variables, so this is the one place in the codebase
 * where literal colour values are allowed. Everything here mirrors
 * `app/tokens.css`:
 *
 *   white    #FFFFFF  page surface
 *   ink      #111111  headings, body text, header/footer bands
 *   muted    #6E6E73  secondary labels (5.1:1 on white)
 *   surface  #F5F5F7  light panels and callouts
 *   line     #E5E5E5  1px rules and table borders
 *   primary  #F97316  the only colour: small marks and single accents
 *
 * Nothing else may be introduced. Orange is never used for body text, and a
 * label sitting on an orange fill is near-black, never white.
 */

export type Rgb = [number, number, number];

export const WHITE: Rgb = [255, 255, 255];
export const INK: Rgb = [17, 17, 17];
export const MUTED: Rgb = [110, 110, 115];
export const MUTED_ON_INK: Rgb = [185, 185, 190];
export const SURFACE: Rgb = [245, 245, 247];
export const LINE: Rgb = [229, 229, 229];
export const PRIMARY: Rgb = [249, 115, 22];
export const ON_PRIMARY: Rgb = [17, 17, 17];

/** Hex equivalents for consumers that need a string (QR modules, CSS-in-HTML). */
export const WHITE_HEX = '#FFFFFF';
export const INK_HEX = '#111111';
export const MUTED_HEX = '#6E6E73';
export const MUTED_ON_INK_HEX = '#B9B9BE';
export const SURFACE_HEX = '#F5F5F7';
export const LINE_HEX = '#E5E5E5';
export const PRIMARY_HEX = '#F97316';
