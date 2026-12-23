import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

import { activationReminder } from "../hooks/activation.ts";

export default function activation(pi: ExtensionAPI) {
  pi.on("before_agent_start", (event) => {
    const options = event.systemPromptOptions;

    // Pi needs read or bash to advertise skills in the system prompt.
    if (
      event.messageType !== "user" ||
      !options?.skills?.some((skill) => !skill.disableModelInvocation) ||
      !options.selectedTools?.some(
        (tool) => tool === "read" || tool === "bash",
      ) ||
      options.forceSystemPrompt !== undefined ||
      event.systemPrompt.includes(activationReminder)
    )
      return;

    // Pi renders a custom addendum in place of appendSystemPrompt.
    const existing = options.sections?.addendum || options.appendSystemPrompt;

    const text = existing
      ? `${existing}\n\n${activationReminder}`
      : activationReminder;

    if (options.sections?.addendum) options.sections.addendum = text;
    else options.appendSystemPrompt = text;
  });
}
