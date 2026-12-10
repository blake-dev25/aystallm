export const SITE_ORIGIN = 'https://areyousmarterthanalargelanguagemodel.com';
export const SITE_NAME = 'Are You Smarter Than a Large Language Model?';
export const SITE_DESCRIPTION =
  "Do you think you're smarter than an AI? Take a 20-question multiple-choice quiz and find out!";
export const SITE_THEME_COLOR = '#fdfdf8';
export const SOCIAL_CARD_PATH = '/social-card.png';
export const SOCIAL_CARD_ALT =
  'The words "Are You Smarter Than a Large Language Model?" handwritten in red pen on notebook paper.';
export const AUTHOR_NAME = 'Blake Dev LLC';
export const AUTHOR_X_URL = 'https://x.com/blake__dev';
export const SOURCE_CODE_URL = 'https://github.com/blake-dev25/aystallm';

export function absoluteSiteUrl(path: string): string {
  return new URL(path, SITE_ORIGIN).href;
}
