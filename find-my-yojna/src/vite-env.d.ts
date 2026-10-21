/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FMY_API_BASE_URL?: string;
  readonly VITE_FMY_USE_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
