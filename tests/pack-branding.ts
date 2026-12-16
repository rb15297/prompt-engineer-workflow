// Map only the fixed branding in packs to the historical spelling. Leave the
// echoed task and project rules intact so comparisons still detect content drift.
export function normalizePackBranding(text: string, prompt: string, language: string): string {
  const frame = "\n## User\n\nHere is my raw prompt:\n\n";
  const boundary = text.indexOf(frame);
  if (boundary < 0) return text;

  const prefix = text.slice(0, boundary)
    .replace(/^# Prompt Engineer Workflow\n\n> The server makes no external API calls\. The calling agent uses these instructions in the current conversation\./,
      "# Local Prompt Engineer — Cursor completes this\n\n> No external API is called. Cursor's chat model executes this pack in-thread.")
    .replace("\n## System\n\nYou are an expert prompt engineer for AI coding tasks.",
      "\n## System\n\nYou are an expert prompt engineer for code-related AI tasks in Cursor.");

  const start = boundary + frame.length;
  if (!text.startsWith(prompt, start)) return text;
  const end = start + prompt.length;
  const tail = text.slice(end);
  for (const instruction of [
    "Rewrite it as an optimal self-contained three-phase plan-build prompt",
    "Format this into an optimal self-contained coding prompt",
  ]) {
    const current = "\n\n" + instruction + " for the calling agent. Programming language: " + language + ".";
    if (tail.startsWith(current)) {
      const historical = "\n\n" + instruction + " for Cursor AI. Programming language: " + language + ".";
      const rest = tail.slice(current.length).replace(
        "\n\n## Project rules\n\nAlign the rewritten workflow with these project rules:\n\n",
        "\n\n## Project Cursor rules\n\nAlign the rewritten workflow with these project rules:\n\n",
      );
      return prefix + text.slice(boundary, end) + historical + rest;
    }
  }
  return prefix + text.slice(boundary);
}
