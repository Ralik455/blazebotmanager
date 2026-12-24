<script>
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, basicSetup } from 'codemirror';
  import { javascript } from '@codemirror/lang-javascript';

  export let value = '';
  export let onChange = (newValue) => {};

  let editorElement;
  let editorView;

  onMount(() => {
    editorView = new EditorView({
      doc: value,
      extensions: [
        basicSetup,
        javascript(),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const newValue = update.state.doc.toString();
            onChange(newValue);
          }
        }),
        EditorView.theme({
          "&": {
            height: "100%",
            fontSize: "13px",
            fontFamily: "'Courier New', monospace",
            backgroundColor: "#1a1a1d",
            color: "#e0e0e0"
          },
          ".cm-scroller": {
            overflow: "auto",
            fontFamily: "'Courier New', monospace",
            backgroundColor: "#1a1a1d"
          },
          ".cm-content": {
            padding: "16px 0",
            fontFamily: "'Courier New', monospace",
            caretColor: "#fff",
            color: "#e0e0e0"
          },
          ".cm-gutters": {
            backgroundColor: "#1a1a1d",
            color: "#6e6e6e",
            border: "none",
            fontFamily: "'Courier New', monospace"
          },
          ".cm-activeLineGutter": {
            backgroundColor: "#2a2a2d"
          },
          ".cm-activeLine": {
            backgroundColor: "#2a2a2d44"
          },
          ".cm-line": {
            padding: "0 16px",
            color: "#e0e0e0"
          },
          ".cm-keyword": {
            color: "#c586c0"
          },
          ".cm-string": {
            color: "#ce9178"
          },
          ".cm-number": {
            color: "#b5cea8"
          },
          ".cm-comment": {
            color: "#6a9955",
            fontStyle: "italic"
          },
          ".cm-variableName": {
            color: "#9cdcfe"
          },
          ".cm-propertyName": {
            color: "#9cdcfe"
          },
          ".cm-operator": {
            color: "#d4d4d4"
          },
          ".cm-punctuation": {
            color: "#d4d4d4"
          },
          ".cm-function": {
            color: "#dcdcaa"
          },
          ".cm-regexp": {
            color: "#d16969"
          }
        })
      ],
      parent: editorElement
    });
  });

  onDestroy(() => {
    if (editorView) {
      editorView.destroy();
    }
  });

  // Update editor content when value prop changes
  $: if (editorView && value !== editorView.state.doc.toString()) {
    editorView.dispatch({
      changes: {
        from: 0,
        to: editorView.state.doc.length,
        insert: value
      }
    });
  }
</script>

<div bind:this={editorElement} class="codemirror-wrapper"></div>

<style>
  .codemirror-wrapper {
    width: 100%;
    height: 100%;
    min-height: 500px;
    background: #1a1a1d;
  }

  :global(.cm-editor) {
    height: 100%;
    background: #1a1a1d !important;
  }

  :global(.cm-scroller) {
    font-family: 'Courier New', monospace;
    background: #1a1a1d !important;
  }

  :global(.cm-focused) {
    outline: none !important;
  }

  :global(.cm-tooltip) {
    background: #2a2a2d !important;
    border: 1px solid #3e3e42 !important;
    color: #e0e0e0 !important;
  }

  :global(.cm-tooltip-autocomplete) {
    background: #2a2a2d !important;
    border: 1px solid #3e3e42 !important;
  }

  :global(.cm-tooltip-autocomplete ul) {
    background: #2a2a2d !important;
    color: #e0e0e0 !important;
  }

  :global(.cm-tooltip-autocomplete ul li) {
    background: #2a2a2d !important;
    color: #e0e0e0 !important;
  }

  :global(.cm-tooltip-autocomplete ul li[aria-selected]) {
    background: #094771 !important;
    color: #ffffff !important;
  }

  :global(.cm-completionLabel) {
    color: #e0e0e0 !important;
  }

  :global(.cm-completionDetail) {
    color: #9cdcfe !important;
  }
</style>
