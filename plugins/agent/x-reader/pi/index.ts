import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

import { invoke, tools } from "../skills/x-reader/scripts/reader.ts";

export default function xReader(pi: ExtensionAPI) {
  for (const { name, description, inputSchema } of tools) {
    pi.registerTool({
      name,
      label: name,
      description,
      parameters: inputSchema,
      async execute(_id, input, signal) {
        const text = await invoke(
          name,
          JSON.parse(JSON.stringify(input)),
          signal,
        );

        return { content: [{ type: "text", text }], details: {} };
      },
    });
  }
}
