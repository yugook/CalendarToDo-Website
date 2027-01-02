import type { Locale } from '../i18n/types';

export const SITE_NAME = 'Calendar ToDo';
export const SITE_URL = 'https://calendartodo.app/';

export const LOCALE_PATHS = {
  ja: '/',
  en: '/en/',
} as const satisfies Record<Locale, string>;

export const LEGAL_PATHS = {
  terms: {
    ja: '/terms/',
    en: '/en/terms/',
  },
  privacy: {
    ja: '/privacy/',
    en: '/en/privacy/',
  },
  policy: '/legal/policy.json',
} as const satisfies {
  terms: Record<Locale, string>;
  privacy: Record<Locale, string>;
  policy: string;
};

export const SUPPORT_PATHS = {
  ja: '/support/',
  en: '/en/support/',
} as const satisfies Record<Locale, string>;

export const SUPPORT_EMAIL = 'yugo.work.contact@gmail.com';
export const SUPPORT_UPDATED_AT = '2026-06-11';

export const OG_IMAGE_PATHS = {
  ja: '/og/ja.png?v=4',
  en: '/og/en.png?v=4',
} as const satisfies Record<Locale, string>;

export const APP_STORE_ID = '6756511434';
export const APP_STORE_URLS = {
  ja: `https://apps.apple.com/jp/app/calendar-todo/id${APP_STORE_ID}`,
  en: `https://apps.apple.com/us/app/calendar-todo/id${APP_STORE_ID}`,
} as const satisfies Record<Locale, string>;

export const HERO_DEMO_URLS = {
  ja: 'https://youtube.com/shorts/6v2vienHFAI',
  en: 'https://youtube.com/shorts/Tu28O1Y8q_4',
} as const satisfies Record<Locale, string>;

export const DEVELOPER_RECAP_URLS = {
  ja: 'https://www.youtube.com/watch?v=CUc2tDwnm90',
  en: 'https://www.youtube.com/watch?v=Z0hPSj6Bpnw',
} as const satisfies Record<Locale, string>;

export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/calendartodo.app/?hl=ja',
  youtube: 'https://www.youtube.com/@Yugook_Dev_Log',
  github: 'https://github.com/yugook',
} as const;
