// User-facing destinations only. Never use these as auth/API origins or redirects.
export const officialLinks = {
  home: 'https://bogunon.com',
  web: 'https://app.bogunon.com',
  desk: 'https://desk.bogunon.com',
  download: 'https://desk.bogunon.com/download',
  guide: 'https://desk.bogunon.com/guide',
  privacy: 'https://desk.bogunon.com/privacy',
  terms: 'https://desk.bogunon.com/terms',
  support: 'https://desk.bogunon.com/support',
  signage: 'https://signage.bogunon.com',
} as const;
