export const STUDIO_CONFIG = {
  VITE_GOOGLE_CLIENT_ID:
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    '894697120312-1f1ts4i5pqqt50ic2avmi9sinfo714fi.apps.googleusercontent.com',
  VITE_GOOGLE_API_KEY:
    import.meta.env.VITE_GOOGLE_API_KEY ||
    'AIzaSyBG51kZ_dAAwxuiJ1uqDkEZJ4RBosKaqXo',
  VITE_SUPABASE_URL:
    import.meta.env.VITE_SUPABASE_URL ||
    'https://ucqkesckqvebhfbttfyx.supabase.co',
  VITE_SUPABASE_ANON_KEY:
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_1nJmPN78JcykJmfY11ow6A_fJGH0CfF',
  ADMIN_GDRIVE_EMAIL:
    import.meta.env.VITE_ADMIN_GDRIVE_EMAIL ||
    'deepikamakeupstudiobbk@gmail.com',
  PUBLIC_SITE_URL: 'https://deepikamakeupstudio.pages.dev',
} as const;
