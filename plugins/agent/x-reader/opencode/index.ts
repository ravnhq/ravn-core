import { Plugin } from "@opencode/plugin";
import { invoke, tools } from "../skills/x-reader/scripts/reader.ts";

export default Plugin.define({
  id: "x-reader",
  async setup(ctx) {
    await ctx.tool.transform((editor) => {
      for (const { name, description, inputSchema } of tools) {
        editor.add({
          name,
          description,
          input: inputSchema,
          async execute(input, { signal }) {
            const content = await invoke(
              name,
              JSON.parse(JSON.stringify(input)),
              signal,
            );

            return { content };
          },
        });
      }
    });
  },
});
