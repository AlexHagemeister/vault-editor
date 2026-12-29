declare module 'claude-code' {
  interface PluginState {
    'vault-editor': {
      /** The folder this session's pages are in, and its address in the reader. Null when there is none. */
      folder: { root: string; cwd: string; url: string } | null
      /** Whether the reader answers for this folder now. */
      isUp: boolean
    }
  }
}
