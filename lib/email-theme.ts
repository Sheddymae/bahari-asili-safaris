/**
 * Single source of colour for transactional email HTML.
 *
 * Mail clients do not support CSS variables, so email templates need literal
 * values. This is the only place they live; everything here mirrors
 * `app/tokens.css`:
 *
 *   INK            #111111  headings, body text, header and footer bands
 *   MUTED          #6E6E73  secondary labels on white
 *   MUTED_ON_INK   #B9B9BE  secondary labels inside a dark band
 *   LINE           #E5E5E5  1px rules and table borders
 *   SURFACE        #F5F5F7  light callout panels
 *   WHITE          #FFFFFF  page surface and text on the dark bands
 *   PRIMARY        #F97316  the only colour, used as a button fill
 *   ON_PRIMARY     #111111  label on an orange button
 *
 * Orange is never used for body text, and nothing sits on an orange fill in
 * white. EMAIL_FONT_STACK is a complete declaration so templates never spell
 * out a font stack of their own.
 */

export const INK = '#111111';
export const MUTED = '#6E6E73';
export const MUTED_ON_INK = '#B9B9BE';
export const LINE = '#E5E5E5';
export const SURFACE = '#F5F5F7';
export const WHITE = '#FFFFFF';
export const PRIMARY = '#F97316';
export const ON_PRIMARY = '#111111';

export const EMAIL_FONT_STACK =
  "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
