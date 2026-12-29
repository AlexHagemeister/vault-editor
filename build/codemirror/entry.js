// What server/typing.js uses of CodeMirror, as one global: `CM`. ../../server/codemirror/VENDORED.txt says how to rebuild it.
export { Annotation, Compartment, EditorSelection, EditorState, Prec, RangeSet, StateEffect, StateField, Transaction } from '@codemirror/state'
export { Decoration, EditorView, ViewPlugin, WidgetType, keymap, panels } from '@codemirror/view'
export { defaultKeymap, history, historyKeymap, indentLess, indentMore, insertTab, isolateHistory } from '@codemirror/commands'
export { Language, defineLanguageFacet, ensureSyntaxTree, indentUnit, languageDataProp, syntaxTree } from '@codemirror/language'
export { autocompletion, completionStatus } from '@codemirror/autocomplete'
export { openSearchPanel, search, searchKeymap } from '@codemirror/search'
export { Autolink, Strikethrough, Table, TaskList, parser } from '@lezer/markdown'
