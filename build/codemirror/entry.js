// What server/typing.js uses of CodeMirror, as one global: `CM`. build.mjs takes the first two packages from view.js. ../../server/codemirror/VENDORED.txt says how to rebuild it.
export { Compartment, EditorState, StateEffect, StateField, Transaction } from '@codemirror/state'
export { Decoration, EditorView, WidgetType, keymap, panels } from '@codemirror/view'
export { defaultKeymap, deleteCharBackwardStrict, history, historyKeymap, indentLess, indentMore, insertTab } from '@codemirror/commands'
export { Language, defineLanguageFacet, ensureSyntaxTree, indentUnit, languageDataProp, syntaxTree } from '@codemirror/language'
export { autocompletion } from '@codemirror/autocomplete'
export { search, searchKeymap } from '@codemirror/search'
export { Autolink, Strikethrough, Table, TaskList, parser } from '@lezer/markdown'
