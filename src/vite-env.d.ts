/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** "true" shows the one-click demo accounts on the login page online (always shown in development). */
  readonly VITE_DEMO_LOGIN?: string;
  /** Live chat: "ably" (backend on Vercel), "off" (no live connection), empty = WebSocket /ws. */
  readonly VITE_LIVE_CHAT?: string;
  /** Support contacts on the Help page (each line shows only when set). */
  readonly VITE_SUPPORT_PHONE?: string;
  readonly VITE_SUPPORT_WHATSAPP?: string;
  readonly VITE_SUPPORT_EMAIL?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
