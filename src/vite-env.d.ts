/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KCPG_ORIGIN?: string;
  readonly VITE_KCPG_REST_BASE?: string;
  readonly VITE_KCPG_WS_BASE?: string;
  readonly PROD: boolean;
  readonly DEV: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
