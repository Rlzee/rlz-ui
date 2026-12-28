export const FONT_CATEGORIES = [
  "sans-serif",
  "serif",
  "display",
  "handwriting",
  "monospace",
] as const;

export type FontCategory = (typeof FONT_CATEGORIES)[number];

export type FontInfo = {
  family: string;
  category: FontCategory;
  variants: string[];
  variable: boolean;
};

export type GoogleFontAxis = {
  tag: string;
  start: number;
  end: number;
};

export type GoogleFontItem = {
  family: string;
  category: FontCategory;
  variants: string[];
  axes?: GoogleFontAxis[];
};

export type GoogleFontsResponse = {
  items: GoogleFontItem[];
};
