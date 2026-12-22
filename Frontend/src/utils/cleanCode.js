/**
 * Removes unnecessary markdown code fences (e.g., ```c ... ```), conversational
 * wrapper text, and internal sentinels from AI-generated code, returning clean, runnable code.
 *
 * Handles:
 * - Full code blocks: ```c\n...\n```
 * - Code blocks without language specifier: ```\n...\n```
 * - Conversational text before/after code blocks: "Here is your code:\n```c\n...\n```"
 * - Incomplete fences during real-time streaming: ```c\n#include <stdio.h>
 * - Raw code without any markdown fences
 * - Removes internal stream error sentinels if encountered
 *
 * @param {string} text - Raw output string from AI or stream buffer
 * @returns {string} Clean source code ready for editor insertion
 */
export const cleanMarkdownFences = (text) => {
  if (!text) return "";
  let str = text;

  // Filter out any internal stream error sentinels from appearing in the editor
  str = str.replace(/__STREAM_ERROR__:[^\n]*\n?/g, "");
  str = str.replace(/__STREAM_TIMEOUT__:[^\n]*\n?/g, "");
  str = str.replace(/__REFACTOR_TIMEOUT__:[^\n]*\n?/g, "");
  str = str.replace(/__REFACTOR_ERROR__:[^\n]*\n?/g, "");

  // 1. If text contains a complete markdown code block with optional language identifier
  const fullBlockMatch = str.match(/```(?:[a-zA-Z0-9+#_.-]*\r?\n)?([\s\S]*?)```/);
  if (fullBlockMatch && fullBlockMatch[1] !== undefined) {
    return fullBlockMatch[1].trim();
  }

  // 2. If text starts with conversational preface followed by an opening fence
  const firstFenceIdx = str.indexOf("```");
  if (firstFenceIdx !== -1) {
    str = str.slice(firstFenceIdx);
  }

  // 3. Remove opening fence line (e.g., ```c\n, ```cpp\r\n, ```python\n, or ```\n)
  str = str.replace(/^```(?:[a-zA-Z0-9+#_.-]*)?\r?\n?/, "");

  // 4. Remove closing fence if present at the end
  str = str.replace(/\r?\n?```\s*$/, "");

  // 5. Remove conversational preface if no fences were present
  str = str.replace(/^(?:Here (?:is|are) (?:the|your) [^\n]+:\s*\r?\n+|Certainly[^\n]*\r?\n+|Sure[^\n]*\r?\n+)/i, "");

  // 6. Remove any stray standalone triple backticks
  str = str.replace(/```/g, "");

  return str.trim();
};
