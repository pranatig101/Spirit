/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FRIENDLI_TOKEN: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
