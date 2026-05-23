import { useEffect, useRef } from "react";
import { basicSetup, EditorView } from "codemirror";
import { EditorState, StateField, StateEffect } from "@codemirror/state";
import { Decoration, keymap, WidgetType } from "@codemirror/view";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";
import { linter, lintGutter } from "@codemirror/lint";

function getLanguageExtension(lang) {
  switch (lang) {
    case "javascript":
      return javascript();
    case "html":
      return html();
    case "css":
      return css();
    case "python":
      return python();
    default:
      return javascript();
  }
}

// JavaScript linter using browser's native parsing
function jsLinter() {
  return linter((view) => {
    const diagnostics = [];
    const code = view.state.doc.toString();

    try {
      // Wrap in async module-like context to allow import/export syntax
      new Function(
        "exports",
        '"use strict";' +
          code
            .replace(/export\s+default\s+/g, "exports.default = ")
            .replace(
              /export\s+(const|let|var|function|class)\s+/g,
              "exports.$1 = ",
            )
            .replace(/export\s*{[^}]*}/g, "")
            .replace(/import\s+.*\s+from\s+['"][^'"]+['"]\s*;?/g, ""),
      );
    } catch (err) {
      const match = err.message.match(/line (\d+)/i);
      const line = match ? parseInt(match[1]) : 1;
      const lineInfo = view.state.doc.line(
        Math.min(line, view.state.doc.lines),
      );

      diagnostics.push({
        from: lineInfo.from,
        to: lineInfo.to,
        severity: "error",
        message: err.message,
      });
    }

    // Basic warnings
    const lines = code.split("\n");
    lines.forEach((lineText, i) => {
      const lineInfo = view.state.doc.line(i + 1);

      // Warn on var usage
      if (/\bvar\b/.test(lineText)) {
        const varIndex = lineText.indexOf("var");
        diagnostics.push({
          from: lineInfo.from + varIndex,
          to: lineInfo.from + varIndex + 3,
          severity: "warning",
          message: 'Avoid using "var". Use "let" or "const" instead.',
        });
      }

      // Warn on == instead of ===
      if (/[^=!]==[^=]/.test(lineText)) {
        const idx = lineText.search(/[^=!]==[^=]/);
        diagnostics.push({
          from: lineInfo.from + idx + 1,
          to: lineInfo.from + idx + 3,
          severity: "warning",
          message: 'Use "===" instead of "==" for strict equality.',
        });
      }
    });

    return diagnostics;
  });
}

// Ghost text effects
const setGhost = StateEffect.define();
const clearGhost = StateEffect.define();

const ghostField = StateField.define({
  create() {
    return Decoration.none;
  },
  update(deco, tr) {
    for (const e of tr.effects) {
      if (e.is(setGhost)) {
        const { pos, text } = e.value;
        const ghost = Decoration.widget({
          widget: new GhostWidget(text),
          side: 1,
        });
        return Decoration.set([ghost.range(pos)]);
      }
      if (e.is(clearGhost)) return Decoration.none;
    }
    if (tr.docChanged) return Decoration.none;
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

class GhostWidget extends WidgetType {
  constructor(text) {
    super();
    this.text = text;
  }
  toDOM() {
    const span = document.createElement("span");
    span.textContent = this.text;
    span.style.cssText = "color:#4a5568;pointer-events:none;font-style:italic;";
    return span;
  }
  ignoreEvent() {
    return true;
  }
  eq(other) {
    return other.text === this.text;
  }
}

async function fetchCompletion(code, cursorPos, language) {
  const prefix = code.slice(0, cursorPos);
  const suffix = code.slice(cursorPos);

  try {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          max_tokens: 80,
          messages: [
            {
              role: "system",
              content: `You are a code completion engine for ${language}.
Complete the code at the cursor position.
Rules:
- Return ONLY the completion text, nothing else
- No explanations, no markdown, no backticks
- Keep it short — one line or a few tokens
- The completion should flow naturally from the prefix
- If nothing useful to complete, return empty string`,
            },
            {
              role: "user",
              content: `PREFIX:\n${prefix}\n\nSUFFIX:\n${suffix}\n\nComplete the code at cursor:`,
            },
          ],
        }),
      },
    );

    const data = await response.json();
    const completion = data.choices?.[0]?.message?.content?.trim() || "";
    return completion.replace(/^`+|`+$/g, "").trim();
  } catch {
    return "";
  }
}

export default function Editor({
  code = "",
  onCodeChange,
  language = "javascript",
}) {
  const editorRef = useRef(null);
  const viewRef = useRef(null);
  const debounceRef = useRef(null);
  const ghostTextRef = useRef("");

  useEffect(() => {
    if (viewRef.current) {
      viewRef.current.destroy();
      viewRef.current = null;
    }

    const acceptGhost = keymap.of([
      {
        key: "Tab",
        run(view) {
          const ghost = ghostTextRef.current;
          if (!ghost) return false;
          const pos = view.state.selection.main.head;
          view.dispatch({
            changes: { from: pos, insert: ghost },
            effects: clearGhost.of(null),
            selection: { anchor: pos + ghost.length },
          });
          ghostTextRef.current = "";
          return true;
        },
      },
      {
        key: "Escape",
        run(view) {
          if (!ghostTextRef.current) return false;
          view.dispatch({ effects: clearGhost.of(null) });
          ghostTextRef.current = "";
          return true;
        },
      },
    ]);

    // Only apply JS linter for JavaScript files
    const lintExtensions =
      language === "javascript" ? [lintGutter(), jsLinter()] : [];

    const state = EditorState.create({
      doc: code,
      extensions: [
        basicSetup,
        getLanguageExtension(language),
        oneDark,
        ...lintExtensions,
        ghostField,
        acceptGhost,
        EditorView.updateListener.of((update) => {
          if (update.docChanged && onCodeChange) {
            onCodeChange(update.state.doc.toString());
          }

          if (update.docChanged) {
            update.view.dispatch({ effects: clearGhost.of(null) });
            ghostTextRef.current = "";

            clearTimeout(debounceRef.current);
            debounceRef.current = setTimeout(async () => {
              const view = update.view;
              const pos = view.state.selection.main.head;
              const fullCode = view.state.doc.toString();

              const completion = await fetchCompletion(fullCode, pos, language);
              if (!completion) return;

              if (!viewRef.current) return;
              const currentPos = view.state.selection.main.head;
              if (currentPos !== pos) return;

              ghostTextRef.current = completion;
              view.dispatch({
                effects: setGhost.of({ pos, text: completion }),
              });
            }, 1500);
          }
        }),
        EditorView.theme({
          "&": { height: "100%", fontSize: "13px" },
          ".cm-scroller": { overflow: "auto", fontFamily: "monospace" },
          ".cm-diagnostic-error": { borderBottom: "2px solid #fc8181" },
          ".cm-diagnostic-warning": { borderBottom: "2px solid #f6ad55" },
          ".cm-lintRange-error": {
            backgroundImage: "none",
            borderBottom: "2px solid #fc8181",
          },
          ".cm-lintRange-warning": {
            backgroundImage: "none",
            borderBottom: "2px solid #f6ad55",
          },
        }),
      ],
    });

    viewRef.current = new EditorView({
      state,
      parent: editorRef.current,
    });

    return () => {
      clearTimeout(debounceRef.current);
      viewRef.current?.destroy();
      viewRef.current = null;
    };
  }, [language]);

  return <div className="flex-1 overflow-hidden" ref={editorRef} />;
}
