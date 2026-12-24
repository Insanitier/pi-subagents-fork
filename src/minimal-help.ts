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
  run_in_background: "Default true.",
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
  if (tool.name === "Agent") {
    tool.promptSnippet = "Delegate a task";
    tool.promptGuidelines = [
      "Work directly unless delegating independent tasks, broad searches or fresh reviews. Give goals, scope and references. Inherit only essential history; review independently without leading conclusions.",
      "Don't duplicate work or poll. Await notifications or use wait:true if blocked. Verify changes and key claims before reporting.",
    ];
  } else if (tool.name === "get_subagent_result") {
    tool.description = tool.promptSnippet = "Get status or full result after a preview.";
  } else if (tool.name === "steer_subagent") {
    tool.description = tool.promptSnippet = "Redirect a running agent.";
  }
  for (const [key, field] of Object.entries(tool.parameters.properties)) {
    if (!Object.hasOwn(fieldHelp, key)) continue;
    if (fieldHelp[key]) field.description = fieldHelp[key];
    else delete field.description;
  }
}
