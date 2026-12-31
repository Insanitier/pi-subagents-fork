import { THINKING_LEVELS } from "./types.js";

// Only change documentation on freshly defined tools. Keep the native schemas,
// setting-dependent fields, validators, renderers and execution paths intact.
interface ToolHelp {
  name: string;
  description: string;
  promptSnippet?: string;
  promptGuidelines?: string[];
  parameters: { properties: Record<string, { description?: string }> };
}

const fieldHelp: Record<string, string> = {
  prompt: "",
  description: "3-5 word UI label.",
  name: "",
  subagent_type: "",
  model: "",
  thinking: THINKING_LEVELS.join("|"),
  max_turns: "",
  run_in_background: "",
  resume: "Finished agent ID.",
  isolated: "Built-in tools only.",
  inherit_context: "Parent chat text only; default false.",
  isolation: "Worktree starts at HEAD; changes land on a branch.",
  agent_id: "",
  wait: "",
  verbose: "Include transcript.",
  message: "",
};

export function applyMinimalHelp(tool: ToolHelp): void {
  // The tool definition carries its own help; don't repeat it in Pi's <tools> index.
  delete tool.promptSnippet;
  delete tool.promptGuidelines;
  if (tool.name === "get_subagent_result") {
    tool.description = "Get a subagent's status or full result.";
  } else if (tool.name === "steer_subagent") {
    tool.description = "Redirect a running subagent.";
  }
  for (const [key, field] of Object.entries(tool.parameters.properties)) {
    if (!Object.hasOwn(fieldHelp, key)) continue;
    if (fieldHelp[key]) field.description = fieldHelp[key];
    else delete field.description;
  }
}
