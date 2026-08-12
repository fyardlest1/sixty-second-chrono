import { useEffect, useRef, useState } from 'react';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';

/**
 * CodeMirror 6, assembled from the minimum that a three-line challenge needs.
 *
 * Deliberately not the `codemirror` meta-package: its basic-setup drags in
 * autocomplete, search, folding and linting, none of which help someone
 * changing a `-` into a `+` under a 60-second clock, and all of which cost
 * bundle weight in a feed. Also deliberately not Monaco — see
 * docs/05-SSChrono-Milestone.md, M2.
 *
 * Loaded lazily, and never imported by the splash entry.
 */
const theme = EditorView.theme(
  {
    '&': { fontSize: '14px', backgroundColor: 'transparent' },
    '.cm-content': {
      fontFamily:
        'ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, monospace',
      padding: '10px 0',
      caretColor: '#d93900',
    },
    '.cm-gutters': {
      backgroundColor: 'transparent',
      border: 'none',
      color: '#6b7280',
    },
    '&.cm-focused': { outline: 'none' },
    '.cm-activeLine': { backgroundColor: 'rgba(217, 57, 0, 0.07)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent' },
  },
  { dark: true }
);

export const CodeEditor = ({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled: boolean;
}) => {
  const host = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);

  // A compartment is CodeMirror's own way to reconfigure one extension without
  // rebuilding the editor — cleaner than reaching into the DOM to toggle
  // contentEditable, and it survives future extension changes.
  const [editableCompartment] = useState(() => new Compartment());

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const parent = host.current;
    if (!parent) return;

    const editor = new EditorView({
      parent,
      state: EditorState.create({
        // Read once on purpose: after mount the editor owns the document, and
        // pushing `value` back in on every keystroke would fight the cursor.
        doc: value,
        extensions: [
          lineNumbers(),
          history(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          javascript(),
          theme,
          editableCompartment.of(EditorView.editable.of(true)),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString());
            }
          }),
        ],
      }),
    });

    viewRef.current = editor;
    // The clock is already running.
    editor.focus();

    return () => {
      editor.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editableCompartment]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: editableCompartment.reconfigure(
        EditorView.editable.of(!disabled)
      ),
    });
  }, [disabled, editableCompartment]);

  return (
    <div
      ref={host}
      className={`overflow-hidden bg-gray-900 border border-gray-700 rounded dark:bg-black ${
        disabled ? 'opacity-60' : ''
      }`}
    />
  );
};

export default CodeEditor;
