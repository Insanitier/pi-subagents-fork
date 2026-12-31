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
  if (tool.name === "Agent") {
    tool.description = `Delegate a task to a subagent.\n${tool.description}`;
    // Abridged from Claude Code 2.1.358, Agent → When to use.
    tool.promptGuidelines = [
      "A fresh agent costs more than it looks. Both handoffs drop detail, and an agent handed your hypothesis tends to return it confirmed. Several at once spend tokens in a burst the user didn't ask for. Weigh those tokens against the accuracy they buy: the user pays for agents you did not need, and pays again for work you redo because you skipped one.",
      "Reach for Agent when you have independent work to run in parallel, when the user asks for a side quest that shouldn't block your main thread, or when answering would mean reading across several files — delegate that and you keep the conclusion, not the file dumps.",
      "Do the work yourself when it is a handful of tool calls or a lookup whose target you already know; don't delegate a check you could run inline. Delegate review only when you want a read that isn't anchored on yours — then give it the code, not your conclusion. Once you've delegated something, don't also run it yourself; wait for the result. When in doubt, don't spawn.",
      "When you do spawn an Agent, brief it like the peer it is: state the goal and what you have already ruled out, point it at the files and docs worth reading instead of retyping them, and keep the scope explicit and narrow. If you cannot write a clear brief, you do not understand the task well enough to hand it off.",
      "Subagents run in the background by default; you'll be notified when one completes. Never fabricate or predict a pending agent's results.",
    ];
  } else if (tool.name === "get_subagent_result") {
    tool.description = "Get a subagent's status or full result.";
  } else if (tool.name === "steer_subagent") {
    tool.description = "Redirect a running agent.";
  }
  for (const [key, field] of Object.entries(tool.parameters.properties)) {
    if (!Object.hasOwn(fieldHelp, key)) continue;
    if (fieldHelp[key]) field.description = fieldHelp[key];
    else delete field.description;
  }
}
