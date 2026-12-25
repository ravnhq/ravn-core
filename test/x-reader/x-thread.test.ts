import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildThread,
  mirroredThread,
  renderThread,
} from "../../plugins/agent/x-reader/skills/x-reader/scripts/x-thread.ts";
import type { FetchResponse } from "../../plugins/agent/x-reader/skills/x-reader/scripts/x-thread.ts";

const ROOT = "2000000000000000001";

const MIDDLE = "2000000000000000002";

const LAST = "2000000000000000003";

const REPLY = "2000000000000000004";

const QUOTED = "2000000000000000005";

type Json =
  | null
  | boolean
  | number
  | string
  | readonly Json[]
  | { [key: string]: Json };

type Post = {
  id: string;
  author: string;
  text: string;
  parent?: string;
  quoted?: string;
  extra?: { [key: string]: Json };
};

// A syndication payload, trimmed to the fields the reader uses.
function payload(post: Post, posts: Map<string, Post>) {
  const quoted = post.quoted ? posts.get(post.quoted) : undefined;

  return {
    id_str: post.id,
    text: post.text,
    created_at: "2026-01-01T00:00:00.000Z",
    user: { screen_name: post.author, name: post.author },
    in_reply_to_status_id_str: post.parent,
    quoted_tweet: quoted
      ? {
          id_str: quoted.id,
          text: quoted.text,
          user: { screen_name: quoted.author },
        }
      : undefined,
    ...post.extra,
  };
}

// The status page embeds its data as a JSON string inside a script, which
// escapes every quote once more.
function page(data: Json): string {
  return `<html><script>window.__data=${JSON.stringify(JSON.stringify(data))}</script></html>`;
}

function fake(posts: Post[], pages: Record<string, string[]>) {
  const byId = new Map(posts.map((p) => [p.id, p]));
  const requests: string[] = [];
  const served = new Map<string, number>();

  const fetch = async (url: string): Promise<FetchResponse> => {
    requests.push(url);

    const synd = /tweet-result\?id=(\d+)/.exec(url);

    if (synd) {
      const post = byId.get(synd[1] ?? "");

      return post
        ? {
            status: 200,
            ok: true,
            headers: {},
            text: JSON.stringify(payload(post, byId)),
          }
        : { status: 404, ok: false, headers: {}, text: "{}" };
    }

    const id = /\/status\/(\d+)$/.exec(url)?.[1] ?? "";
    const versions = pages[id] ?? [""];
    const n = served.get(id) ?? 0;

    served.set(id, n + 1);

    return {
      status: 200,
      ok: true,
      headers: { "content-type": "text/html; charset=utf-8" },
      text: versions[Math.min(n, versions.length - 1)] ?? "",
    };
  };

  const sleeps: number[] = [];

  return {
    requests,
    sleeps,
    options: {
      fetch,
      sleep: async (ms: number) => {
        sleeps.push(ms);
      },
      now: async () => 0,
      deadlineMs: 60_000,
    },
  };
}

const conversation = (...ids: string[]) =>
  page({ items: ids.map((id) => ({ rest_id: id })) });

test("builds the author's whole thread from a middle post and keeps others apart", async () => {
  const { options } = fake(
    [
      { id: ROOT, author: "ana", text: "one", quoted: QUOTED },
      { id: MIDDLE, author: "ana", text: "two", parent: ROOT },
      { id: LAST, author: "ana", text: "three", parent: MIDDLE },
      { id: REPLY, author: "bo", text: "nice", parent: ROOT },
      { id: QUOTED, author: "cy", text: "quoted words" },
    ],
    {
      [MIDDLE]: [conversation(LAST, REPLY)],
      [LAST]: [conversation(LAST)],
    },
  );

  const thread = await buildThread(MIDDLE, options);

  assert.ok(thread);
  assert.deepEqual(
    thread.posts.map((p) => p.id),
    [ROOT, MIDDLE, LAST],
  );
  assert.deepEqual(
    thread.replies.map((p) => p.id),
    [REPLY],
  );
  assert.deepEqual(
    thread.quoted.map((q) => [q.id, q.quotedBy]),
    [[QUOTED, ROOT]],
  );
  assert.deepEqual(thread.notes, []);
});

test("puts a reply by someone else outside the thread it replies to", async () => {
  const { options } = fake(
    [
      { id: ROOT, author: "ana", text: "one" },
      { id: MIDDLE, author: "bo", text: "reply", parent: ROOT },
    ],
    { [MIDDLE]: [conversation(MIDDLE)], [ROOT]: [conversation(ROOT)] },
  );

  const thread = await buildThread(MIDDLE, options);

  assert.ok(thread);
  assert.deepEqual(
    thread.posts.map((p) => p.id),
    [ROOT],
  );
  assert.deepEqual(
    thread.ancestors.map((p) => p.id),
    [MIDDLE],
  );
});

test("completes a long post's text and links from its page", async () => {
  const full = `Long post start ${"and more words ".repeat(20)}see https://t.co/zz`;

  const { options } = fake(
    [
      {
        id: ROOT,
        author: "ana",
        text: "Long post start and more words … https://t.co/cut",
        extra: { note_tweet: { id: "n" } },
      },
    ],
    {
      [ROOT]: [
        page({
          rest_id: ROOT,
          note_tweet: {
            text: full,
            entity_set: {
              urls: [
                {
                  expanded_url: "https://example.com/full",
                  url: "https://t.co/zz",
                },
              ],
            },
          },
        }),
      ],
    },
  );

  const thread = await buildThread(ROOT, options);

  assert.equal(thread?.posts[0]?.fullText, full);
  assert.ok(
    thread?.posts[0]?.links.some(
      (l) =>
        l.tco === "https://t.co/zz" && l.url === "https://example.com/full",
    ),
  );
});

test("matches a long post's page text despite entity and \\x escapes", async () => {
  const full = `Rules & <checks> ${"keep reading ".repeat(20)}end`;

  // The real page escapes "<" as \x3C inside its script string.
  const html = page({
    rest_id: ROOT,
    note_tweet: { text: full, entity_set: { urls: [] } },
  });

  const escaped = html.replace(
    /window.__data=(.*)<\/script>/,
    (_whole, data: string) =>
      `window.__data=${data.replaceAll("<", "\\\\x3C")}</script>`,
  );

  const { options } = fake(
    [
      {
        id: ROOT,
        author: "ana",
        text: "Rules &amp; &lt;checks&gt; keep reading …",
        extra: { note_tweet: { id: "n" } },
      },
    ],
    { [ROOT]: [escaped] },
  );

  const thread = await buildThread(ROOT, options);

  assert.equal(thread?.posts[0]?.fullText, full);
  assert.deepEqual(thread?.notes, []);
});

test("rebuilds an article body in block order with its code block", async () => {
  const { options } = fake(
    [
      {
        id: ROOT,
        author: "ana",
        text: "https://t.co/article",
        extra: {
          article: { title: "My title", preview_text: "First paragraph" },
        },
      },
    ],
    {
      [ROOT]: [
        page({
          rest_id: ROOT,
          content_state: {
            blocks: [
              { type: "unstyled", text: "First paragraph of the article." },
              { type: "header-two", text: "Section" },
              { type: "atomic", text: " " },
              { type: "unstyled", text: "Closing words." },
            ],
          },
        }) +
          '<div class="x-article-code group"><pre><code>run &amp;&amp; done</code></pre></div>',
      ],
    },
  );

  const thread = await buildThread(ROOT, options);
  const body = thread?.posts[0]?.fullText ?? "";

  const order = [
    "# My title",
    "First paragraph of the article.",
    "## Section",
    "```\nrun && done\n```",
    "Closing words.",
  ].map((part) => body.indexOf(part));

  assert.ok(
    order.every((at) => at >= 0),
    body,
  );
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
});

test("retries a page served without the conversation, but not the end of a thread", async () => {
  const thin = fake([{ id: ROOT, author: "ana", text: "one" }], {
    [ROOT]: ["<html></html>", conversation(ROOT)],
  });

  assert.ok(await buildThread(ROOT, thin.options));
  assert.equal(thin.sleeps.length, 1);

  const ended = fake([{ id: ROOT, author: "ana", text: "one" }], {
    [ROOT]: [conversation(ROOT)],
  });

  assert.ok(await buildThread(ROOT, ended.options));
  assert.equal(ended.sleeps.length, 0);
});

test("returns nothing when the requested post is unavailable", async () => {
  const { options, requests } = fake([], {});

  assert.equal(await buildThread(ROOT, options), undefined);
  assert.equal(requests.length, 1);
});

// An FxTwitter status, trimmed to the fields the reader uses.
const mirrored = (post: Post) => ({
  type: "status",
  id: post.id,
  text: post.text,
  created_at: "Thu Jan 01 00:00:00 +0000 2026",
  author: { screen_name: post.author, name: post.author },
  replying_to: post.parent ? { status: post.parent } : null,
  ...post.extra,
});

function mirror(status: number, text: string) {
  const requests: string[] = [];

  const fetch = async (url: string): Promise<FetchResponse> => {
    requests.push(url);

    return {
      status,
      ok: status === 200,
      headers: {},
      text,
    };
  };

  return { requests, fetch };
}

test("reads the author's thread, quotes and replies from FxTwitter in one request", async () => {
  const root = mirrored({ id: ROOT, author: "ana", text: "one" });

  const middle = mirrored({
    id: MIDDLE,
    author: "ana",
    text: "two",
    parent: ROOT,
    extra: {
      replies: 9,
      quote: mirrored({ id: QUOTED, author: "cy", text: "quoted" }),
    },
  });

  const { fetch, requests } = mirror(
    200,
    JSON.stringify({
      status: middle,
      thread: [root, middle],
      replies: [
        mirrored({ id: REPLY, author: "bo", text: "hi", parent: MIDDLE }),
        mirrored({ id: LAST, author: "ana", text: "three", parent: MIDDLE }),
        { type: "tombstone", id: "2000000000000000009" },
      ],
    }),
  );

  const thread = await mirroredThread(MIDDLE, fetch);

  assert.ok(thread);
  assert.deepEqual(
    thread.posts.map((p) => p.id),
    [ROOT, MIDDLE, LAST],
  );
  assert.deepEqual(
    thread.replies.map((p) => p.id),
    [REPLY],
  );
  assert.deepEqual(
    thread.quoted.map((q) => [q.id, q.quotedBy]),
    [[QUOTED, MIDDLE]],
  );
  assert.equal(requests.length, 1);

  const text = renderThread(thread);

  assert.match(text, /fxtwitter/i);
  // Three of nine replies arrived, so the reader must not look complete.
  assert.match(text, /\b3\b.*\b9\b/);
});

test("puts an FxTwitter reply by someone else outside the thread it replies to", async () => {
  const root = mirrored({ id: ROOT, author: "ana", text: "one" });

  const reply = mirrored({
    id: REPLY,
    author: "bo",
    text: "hi",
    parent: ROOT,
  });

  const { fetch } = mirror(
    200,
    JSON.stringify({
      status: reply,
      thread: [root, reply],
      replies: [],
    }),
  );

  const thread = await mirroredThread(REPLY, fetch);

  assert.deepEqual(
    thread?.posts.map((p) => p.id),
    [ROOT],
  );
  assert.deepEqual(
    thread?.ancestors.map((p) => p.id),
    [REPLY],
  );
});

test("rebuilds an FxTwitter article in block order with its code", async () => {
  const article = {
    title: "Title",
    preview_text: "Intro",
    content: {
      blocks: [
        { type: "unstyled", text: "Before", entityRanges: [] },
        {
          type: "atomic",
          text: " ",
          entityRanges: [{ key: 7, offset: 0, length: 1 }],
        },
        { type: "unstyled", text: "After", entityRanges: [] },
      ],
      entityMap: [
        {
          key: "7",
          value: { type: "MARKDOWN", data: { markdown: "```\nrun()\n```" } },
        },
      ],
    },
  };

  const { fetch } = mirror(
    200,
    JSON.stringify({
      status: mirrored({
        id: ROOT,
        author: "ana",
        text: "",
        extra: { article },
      }),
      thread: [],
      replies: [],
    }),
  );

  const thread = await mirroredThread(ROOT, fetch);

  assert.match(
    thread?.posts[0]?.fullText ?? "",
    /Title[\s\S]*Before[\s\S]*run\(\)[\s\S]*After/,
  );
});

test("returns nothing when FxTwitter has no such post or answers badly", async () => {
  const gone = { status: { type: "tombstone", id: ROOT }, thread: [] };

  for (const { fetch } of [
    mirror(404, JSON.stringify({ status: null, code: 404 })),
    mirror(200, JSON.stringify(gone)),
    mirror(200, "<html>"),
  ]) {
    assert.equal(await mirroredThread(ROOT, fetch), undefined);
  }
});
