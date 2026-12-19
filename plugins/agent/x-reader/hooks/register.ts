import type { Register } from "claude-code";

import {
  tools,
  BOOKMARKS_SETUP,
  isString,
  checkSetup,
  resolveGrokHome,
  bookmarks,
  readPost,
  search,
} from "../skills/x-reader/scripts/core.ts";

const SEARCH = "mcp__x-reader__search_x";

const READ = "mcp__x-reader__read_x_post";

const BOOKMARKS = "mcp__x-reader__search_x_bookmarks";

const CHECK_COMMAND = "x-reader-check";

export const register: Register = (on, options) => {
  const configuredHome = isString(options.grok_home)
    ? options.grok_home
    : undefined;

  on("session.start", async ($, event, next) => {
    // X search needs a signed-in Grok CLI; reading posts needs nothing.

    const home = await resolveGrokHome($, configuredHome);

    for (const tool of tools) {
      if (tool.name !== "search_x" || home) await $.tool.register(tool);
    }

    if (event.isInteractive) {
      await $.command.register({
        name: CHECK_COMMAND,
        description: "Check X Reader's optional Grok search and bookmark setup",
        immediate: true,
      });
    }

    return next(event);
  });

  on("command.run", { command: CHECK_COMMAND }, async ($) => {
    await $.ui.toast(await checkSetup($, configuredHome));

    return {};
  });

  on("tool.call", { tool: BOOKMARKS }, async ($, event) => {
    return bookmarks($, JSON.parse(JSON.stringify(event)));
  }).catch(async (_$, _event, _next) => ({
    deny: `Could not read local X bookmarks. ${BOOKMARKS_SETUP}`,
  }));

  on("tool.call", { tool: READ }, async ($, event) => {
    return readPost($, JSON.parse(JSON.stringify(event)));
  }).catch(async (_$, _event, _next) => ({
    deny: "Could not read this X post. Try again later.",
  }));

  on("tool.call", { tool: SEARCH }, async ($, event) => {
    return search($, JSON.parse(JSON.stringify(event)), configuredHome);
  }).catch(async (_$, _event, _next) => ({
    deny: "The X search returned an unreadable response. Try again, or run /x-reader-check to verify your Grok CLI setup.",
  }));
};
