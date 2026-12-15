# Coding standards

Read during review. The build, lint and tests check everything mechanical; these are the judgement calls.

- **Languages**: text the user sees (UI, notices, tooltips, README) is Czech; identifiers and comments are English.
- **Comments**: one line, stating why or what something is, not restating the code. A doc comment on each exported function and on each class.
- **Pure parsing**: parsing of the vault's text (links, chapters, contents, search) lives in modules without a runtime `obsidian` import, and has a `*.test.ts` beside it. Views and file access stay thin.
- **Data layout**: paths and file names come from `sourceRef.ts` and the settings, never written out in a view.
- **Shared panel code**: behaviour both side panels need goes into `ChapterView`; `SourceView` stays without navigation.
