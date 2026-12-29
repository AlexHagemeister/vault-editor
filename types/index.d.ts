declare module 'claude-code' {
  interface PluginState {
    'vault-editor': {
      /** Where the session is in its project or vault, and that folder's address in the reader. Null until it is open. */
      folder: { at: string; url: string } | null
      /** Whether the reader answers for this folder now. */
      isUp: boolean
    }
  }
}
