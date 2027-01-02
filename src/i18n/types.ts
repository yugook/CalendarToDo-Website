export const locales = ['ja', 'en'] as const;

export type Locale = (typeof locales)[number];
export type ScreenshotKey = 'today' | 'dashboard' | 'weekly';

export interface VideoLinkContent {
  label: string;
  ariaLabel: string;
}

export interface FeatureContent {
  screenshot: ScreenshotKey;
  title: string;
  description: string;
  imageAlt: string;
  imageCaption: string;
}

export interface HomeContent {
  seo: {
    title: string;
    description: string;
    imageAlt: string;
  };
  accessibility: {
    skipLink: string;
  };
  navigation: {
    label: string;
    footerLabel: string;
    homeLabel: string;
    languageLabel: string;
    features: string;
    privacy: string;
    developer: string;
    support: string;
    terms: string;
    privacyPolicy: string;
  };
  store: {
    compactLabel: string;
    buttonLabel: string;
    ariaLabel: string;
    note: string;
  };
  social: {
    navigationLabel: string;
    instagramLabel: string;
    youtubeLabel: string;
    githubLabel: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    description: string;
    supportedCalendarsLabel: string;
    supportedCalendars: readonly string[];
    imageAlt: string;
    imageCaption: string;
    demo: VideoLinkContent;
  };
  features: {
    eyebrow: string;
    title: string;
    introduction: string;
    items: readonly FeatureContent[];
  };
  privacy: {
    eyebrow: string;
    title: string;
    description: string;
    points: readonly string[];
    imageAlt: string;
    imageCaption: string;
  };
  developer: {
    eyebrow: string;
    title: string;
    profile: string;
    recap: VideoLinkContent & {
      description: string;
      imageAlt: string;
    };
  };
  closing: {
    title: string;
    description: string;
  };
  footer: {
    tagline: string;
  };
}
