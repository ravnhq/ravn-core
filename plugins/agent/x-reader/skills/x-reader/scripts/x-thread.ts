// Reads a public X post, and the author's thread around it, without a login.
//
// Ported from the x-thread OpenCode plugin in nyanshiba/harness-bonsai
// (.config/opencode/plugins/x-thread/index.ts, MIT) and the article support
// its Python port added in nyanshiba/muse-tan
// (workspace/custom-connectors/custom.x_thread/bin/x_thread.py, MIT).
// Copyright (c) 2026 nyanshiba; see LICENSE-x-thread beside this file.
//
// Two unauthenticated sources:
// - cdn.syndication.twimg.com/tweet-result gives one post as JSON: text,
//   author, parent, quote, media. Long posts arrive truncated.
// - the public x.com status page embeds the conversation's post IDs, the full
//   text of long (note) posts, and an article's body blocks.
//
// The build walks up to the thread's root, down the author's own replies to
// the end, completes long posts and articles from their pages, and follows
// quoted posts. It imports nothing, so it runs inside a mod and under Node.
//
// When X refuses those reads, mirroredThread gets the same thread from the
// public FxTwitter API in one request.

export type FetchResponse = {
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  text: string;
};

export type Fetcher = (
  url: string,
  init: { headers: Record<string, string>; timeoutMs: number },
) => Promise<FetchResponse>;

export type Link = { tco: string; url: string };

export type Media = { type: string; url: string };

export type Quote = {
  id: string;
  author: string;
  text: string;
  links: Link[];
  quotedBy: string;
};

export type Post = {
  id: string;
  author: string;
  name: string;
  createdAt: string;
  text: string;
  fullText?: string;
  isNote: boolean;
  article?: { title: string; preview: string };
  parent?: string;
  likes?: number;
  replies?: number;
  quoteIds: string[];
  links: Link[];
  media: Media[];
};

export type Thread = {
  startId: string;
  /** Where the posts came from, named in the rendered result. */
  source: string;
  posts: Post[];
  ancestors: Post[];
  replies: Post[];
  quoted: Quote[];
  notes: string[];
};

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const SYNDICATION = "https://cdn.syndication.twimg.com/tweet-result";

const MIRROR = "https://api.fxtwitter.com/2/conversation";

const MIRROR_USER_AGENT =
  "ravn-x-reader (+https://github.com/ravnhq/ravn-core)";

const MIRROR_TIMEOUT_MS = 20_000;

const MAX_HOPS = 12;

const MAX_UP = 500;

const PAGE_ATTEMPTS = 3;

const MAX_REPLY_PROBES = 20;

const PROBE_CONCURRENCY = 4;

const SYNDICATION_TIMEOUT_MS = 10_000;

const PAGE_TIMEOUT_MS = 20_000;

const REST_ID_RE = /\\?"rest_id\\?":\\?"(\d{19})\\?"/g;

const CONVERSATION_RE = /conversationthread-(\d{19})/g;

const FALLBACK_ID_RE = /\b2\d{18}\b/g;

type Json = null | boolean | number | string | readonly Json[] | JsonObject;

type JsonObject = { [key: string]: Json };

function obj(value: Json | undefined): JsonObject | undefined {
  return value === Object(value) && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value ?? {}))
    : undefined;
}

function str(value: Json | undefined): string | undefined {
  return value === String(value) ? String(value) : undefined;
}

function list(value: Json | undefined): readonly Json[] {
  return Array.isArray(value) ? value : [];
}

/** Snowflake IDs exceed Number's safe range: compare by length, then text. */
export function idCmp(a: string, b: string): number {
  if (a.length !== b.length) return a.length < b.length ? -1 : 1;

  return a < b ? -1 : a > b ? 1 : 0;
}

function httpsUrl(value: Json | undefined): string | undefined {
  const url = str(value);

  return url?.startsWith("https://") && URL.canParse(url) ? url : undefined;
}

function linksOf(payload: JsonObject | undefined): Link[] {
  const entities = obj(payload?.entities);
  const links: Link[] = [];

  for (const entry of [...list(entities?.urls), ...list(entities?.media)]) {
    const entity = obj(entry);
    const tco = str(entity?.url);
    const url = str(entity?.expanded_url) ?? str(entity?.media_url_https);

    if (tco && url) links.push({ tco, url });
  }

  return links;
}

function mediaOf(payload: JsonObject): Media[] {
  const media: Media[] = [];

  for (const entry of list(payload.mediaDetails)) {
    const detail = obj(entry);
    const url = httpsUrl(detail?.media_url_https);

    if (detail && url) media.push({ type: str(detail.type) ?? "media", url });
  }

  return media;
}

function count(value: Json | undefined): number | undefined {
  return Number.isFinite(value) ? Number(value) : undefined;
}

export function toPost(payload: JsonObject): Post {
  const user = obj(payload.user);
  const article = obj(payload.article);
  const quoted = obj(payload.quoted_tweet);
  const quotedId = str(quoted?.id_str);

  return {
    id: String(payload.id_str),
    author: str(user?.screen_name) ?? "?",
    name: str(user?.name) ?? "",
    createdAt: str(payload.created_at) ?? "",
    text: str(payload.text) ?? "",
    isNote: "note_tweet" in payload,
    article: article
      ? {
          title: str(article.title) ?? "",
          preview: str(article.preview_text) ?? "",
        }
      : undefined,
    parent: str(payload.in_reply_to_status_id_str),
    likes: count(payload.favorite_count),
    replies: count(payload.conversation_count),
    quoteIds: quotedId ? [quotedId] : [],
    links: linksOf(payload),
    media: mediaOf(payload),
  };
}

export function expandLinks(text: string, links: Link[]): string {
  let out = text;

  for (const link of [...links].sort((a, b) => b.tco.length - a.tco.length)) {
    out = out.split(link.tco).join(link.url);
  }

  return out;
}

/** Post IDs the page shows after `minId`, oldest first. */
export function candidatesIn(
  html: string,
  known: Set<string>,
  minId: string,
): string[] {
  const primary = new Set<string>();

  for (const match of html.matchAll(REST_ID_RE)) primary.add(match[1] ?? "");

  for (const match of html.matchAll(CONVERSATION_RE))
    primary.add(match[1] ?? "");

  // Fall back to every 19-digit ID only when the page carries neither marker.
  const found = primary.size
    ? [...primary]
    : [...new Set(html.match(FALLBACK_ID_RE) ?? [])];

  return found
    .filter((id) => idCmp(id, minId) > 0 && !known.has(id))
    .sort(idCmp);
}

// Syndication escapes "&", "<" and ">" as HTML entities; the page doesn't.
const norm = (text: string) => decodeEntities(text).replace(/\s+/g, " ").trim();

// The page's embedded JSON is escaped once more inside a script string.
const unescapePage = (html: string) =>
  html.replace(/\\"/g, '"').replace(/\\\\/g, "\\");

// Page scripts escape some characters, such as "<", as \xHH, which JSON lacks.
// An even run of backslashes before the x means the backslash is literal.
const jsonEscapes = (raw: string) =>
  raw.replace(/(?<!\\)((?:\\\\)*)\\x([0-9a-fA-F]{2})/g, "$1\\u00$2");

function jsonString(raw: string): string | undefined {
  try {
    const value: Json = JSON.parse(`"${jsonEscapes(raw)}"`);

    return str(value);
  } catch {
    return undefined;
  }
}

/** The full text of a truncated long post, found among the page's strings. */
export function noteFullText(
  html: string,
  truncated: string,
): string | undefined {
  const key = norm(truncated)
    .replace(/\s*https?:\/\/t\.co\/\w+\s*$/i, "")
    .replace(/…\s*$/, "")
    .trim()
    .slice(0, 120);

  if (!key) return;

  let best: string | undefined;

  for (const match of unescapePage(html).matchAll(
    /"text":"((?:[^"\\]|\\.)*)"/g,
  )) {
    const text = jsonString(match[1] ?? "");

    if (
      text &&
      text.length > truncated.length + 20 &&
      norm(text).startsWith(key) &&
      text.length > (best?.length ?? 0)
    ) {
      best = text;
    }
  }

  return best;
}

/** t.co links and their targets from the page's entity data. */
export function linksFromHtml(html: string): Link[] {
  const links: Link[] = [];
  const seen = new Set<string>();

  for (const match of unescapePage(html).matchAll(
    /"expanded_url":"((?:[^"\\]|\\.)*)"[^{}]{0,240}?"url":"((?:[^"\\]|\\.)*)"/g,
  )) {
    const url = jsonString(match[1] ?? "");
    const tco = jsonString(match[2] ?? "");

    if (!url || !tco?.startsWith("https://t.co/") || seen.has(tco)) continue;

    seen.add(tco);
    links.push({ tco, url });
  }

  return links;
}

function jsonArrayAt(text: string, start: number): readonly Json[] | undefined {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const c = text[i];

    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }

    if (c === '"') inString = true;
    else if (c === "[") depth++;
    else if (c === "]" && --depth === 0) {
      try {
        const value: Json = JSON.parse(jsonEscapes(text.slice(start, i + 1)));

        return Array.isArray(value) ? value : undefined;
      } catch {
        return undefined;
      }
    }
  }

  return undefined;
}

const ENTITIES = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["#39", "'"],
]);

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, name: string) => {
    if (name.startsWith("#x") || name.startsWith("#X")) {
      return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
    }

    if (name.startsWith("#") && name !== "#39") {
      return String.fromCodePoint(Number(name.slice(1)));
    }

    return ENTITIES.get(name) ?? whole;
  });
}

/** Code blocks render outside the article's blocks, as x-article-code divs. */
function articleCodeBlocks(html: string): string[] {
  const page = unescapePage(html);
  const codes: string[] = [];

  for (const match of page.matchAll(/class="x-article-code group/g)) {
    const open = page.indexOf("<pre", match.index);
    const close = open < 0 ? -1 : page.indexOf("</pre>", open);

    if (close < 0) continue;

    const code = decodeEntities(
      page.slice(open, close).replace(/<[^>]+>/g, ""),
    ).trim();

    if (code && !codes.includes(code)) codes.push(code);
  }

  return codes;
}

/** An article's blocks as text. A null part marks media, or code not found. */
function articleParts(
  blocks: readonly Json[],
  codeIn: (block: JsonObject) => string | undefined = () => undefined,
): (string | null)[] {
  const parts: (string | null)[] = [];

  for (const entry of blocks) {
    const block = obj(entry);

    if (!block) continue;

    const type = str(block.type) ?? "unstyled";
    const text = str(block.text) ?? "";

    if (type === "atomic") parts.push(codeIn(block) ?? null);
    else if (text.trim()) {
      parts.push(type.startsWith("header") ? `## ${text}` : text);
    }
  }

  return parts;
}

function articleBody(title: string, parts: (string | null)[]): string {
  const body = parts.filter((part) => part !== null).join("\n\n");

  return title && !norm(body).includes(norm(title))
    ? `# ${title}\n\n${body}`
    : body;
}

/** An article's body, rebuilt in order from the page's content blocks. */
export function articleFullText(
  html: string,
  article: { title: string; preview: string },
): string | undefined {
  const page = unescapePage(html);
  const state = page.indexOf('"content_state"');
  const blocksAt = state < 0 ? -1 : page.indexOf('"blocks":', state);
  const start = blocksAt < 0 ? -1 : page.indexOf("[", blocksAt);
  const blocks = start < 0 ? undefined : jsonArrayAt(page, start);

  if (!blocks) return;

  const parts = articleParts(blocks);
  const texts = parts.filter((part): part is string => part !== null);

  if (texts.length === 0) return;

  const plain = texts.join("\n\n").replace(/^## /gm, "");

  if (
    article.preview &&
    !norm(plain).startsWith(norm(article.preview).slice(0, 40))
  ) {
    return;
  }

  // One code block belongs at the last atomic block; several go at the end.
  const codes = articleCodeBlocks(html);
  const lastAtomic = parts.lastIndexOf(null);

  if (codes.length === 1 && lastAtomic >= 0) {
    parts[lastAtomic] = `\`\`\`\n${codes[0]}\n\`\`\``;
  } else {
    for (const code of codes) parts.push(`\`\`\`\n${code}\n\`\`\``);
  }

  return articleBody(article.title, parts);
}

function emptyThread(startId: string, source: string): Thread {
  return {
    startId,
    source,
    posts: [],
    ancestors: [],
    replies: [],
    quoted: [],
    notes: [],
  };
}

/** Keeps the root author's posts and sets others on the start path apart. */
function splitByRootAuthor(thread: Thread): void {
  thread.posts.sort((a, b) => idCmp(a.id, b.id));

  const rootAuthor = thread.posts[0]?.author;

  thread.ancestors = thread.posts.filter((p) => p.author !== rootAuthor);
  thread.posts = thread.posts.filter((p) => p.author === rootAuthor);
}

/**
 * Adds a later post and reports whether it extends the thread. Only the root
 * author's own reply chain does; other people's replies are kept apart.
 */
function adopt(thread: Thread, known: Set<string>, post: Post): boolean {
  known.add(post.id);

  if (post.author === thread.posts[0]?.author) {
    if (post.parent && thread.posts.some((p) => p.id === post.parent)) {
      thread.posts.push(post);

      return true;
    }
  } else if (post.parent && known.has(post.parent)) {
    thread.replies.push(post);
  }

  return false;
}

export type BuildOptions = {
  fetch: Fetcher;
  sleep: (ms: number) => Promise<void>;
  now: () => Promise<number>;
  deadlineMs: number;
};

export async function buildThread(
  startId: string,
  { fetch, sleep, now, deadlineMs }: BuildOptions,
): Promise<Thread | undefined> {
  const deadline = (await now()) + deadlineMs;
  const pastDeadline = async () => (await now()) >= deadline;

  const thread = emptyThread(startId, "X's public embed data and post page");

  const known = new Set<string>();
  const pages = new Map<string, string>();

  const syndicated = new Map<string, Promise<JsonObject | undefined>>();

  const syndicate = (id: string): Promise<JsonObject | undefined> => {
    let pending = syndicated.get(id);

    if (!pending) {
      pending = fetchSyndicated(id);
      syndicated.set(id, pending);
    }

    return pending;
  };

  const fetchSyndicated = async (
    id: string,
  ): Promise<JsonObject | undefined> => {
    try {
      const response = await fetch(`${SYNDICATION}?id=${id}&lang=en&token=0`, {
        headers: { "user-agent": USER_AGENT, accept: "application/json" },
        timeoutMs: SYNDICATION_TIMEOUT_MS,
      });

      if (!response.ok || response.text.length <= 2) return undefined;

      const payload = obj(JSON.parse(response.text));

      return payload && /^\d+$/.test(str(payload.id_str) ?? "")
        ? payload
        : undefined;
    } catch {
      return undefined;
    }
  };

  const loadPage = async (id: string, author: string): Promise<string> => {
    const key = `${author}/${id}`;
    const cached = pages.get(key);

    if (cached !== undefined) return cached;

    let html = "";

    try {
      const response = await fetch(`https://x.com/${author}/status/${id}`, {
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml,*/*;q=0.8",
          "accept-language": "en",
        },
        timeoutMs: PAGE_TIMEOUT_MS,
      });

      const type = (response.headers["content-type"] ?? "").toLowerCase();

      if (response.ok && (!type || type.includes("html"))) html = response.text;
    } catch {
      html = "";
    }

    if (html) pages.set(key, html);

    return html;
  };

  // Fetch in small parallel batches, then adopt oldest first so each
  // post's parent is already in place.
  const probe = async (ids: string[]): Promise<number> => {
    let added = 0;

    for (
      let i = 0;
      i < ids.length && !(await pastDeadline());
      i += PROBE_CONCURRENCY
    ) {
      const batch = ids.slice(i, i + PROBE_CONCURRENCY);
      const payloads = await Promise.all(batch.map(syndicate));

      batch.forEach((id, j) => {
        const payload = payloads[j];

        if (!payload) known.add(id);
        else if (adopt(thread, known, toPost(payload))) added++;
      });
    }

    return added;
  };

  // Up: from the start post to the root.
  let current: string | undefined = startId;

  while (current && !known.has(current) && thread.posts.length < MAX_UP) {
    known.add(current);

    const payload = await syndicate(current);

    if (!payload) {
      if (current === startId) return undefined;

      thread.notes.push(
        `Post ${current}, earlier in the thread, was unavailable, so the thread may start later than its real root.`,
      );
      break;
    }

    const post = toPost(payload);

    thread.posts.push(post);
    current = post.parent;

    if (await pastDeadline()) break;
  }

  splitByRootAuthor(thread);

  const start =
    thread.posts.find((p) => p.id === startId) ??
    thread.ancestors.find((p) => p.id === startId);

  const startHtml = start ? await loadPage(startId, start.author) : "";

  if (!startHtml) {
    thread.notes.push(
      "The public post page did not load, so later posts in the thread, long-post text, and replies may be missing.",
    );
  }

  // Down: extend the author's chain from its newest post.
  for (
    let hop = 0;
    hop < MAX_HOPS && startHtml && !(await pastDeadline());
    hop++
  ) {
    const newest = thread.posts.reduce((a, b) =>
      idCmp(a.id, b.id) > 0 ? a : b,
    );

    let html = "";

    // X sometimes serves a page without the conversation; retry only that.
    for (let attempt = 0; attempt < PAGE_ATTEMPTS; attempt++) {
      html = await loadPage(newest.id, newest.author);

      if (html.includes("rest_id") || (await pastDeadline())) break;

      pages.delete(`${newest.author}/${newest.id}`);
      await sleep(1500 * (attempt + 1));
    }

    const candidates = candidatesIn(html, known, newest.id);

    if (!candidates.length || (await probe(candidates)) === 0) break;
  }

  // Replies the start page shows.
  if (startHtml) {
    await probe(candidatesIn(startHtml, known, "0").slice(0, MAX_REPLY_PROBES));
  }

  // Long posts and articles: complete their text from their pages.
  for (const post of thread.posts) {
    if (!post.isNote && !post.article) continue;

    const html = (await pastDeadline())
      ? ""
      : await loadPage(post.id, post.author);

    if (post.article) {
      post.fullText = html ? articleFullText(html, post.article) : undefined;
    } else {
      const full = html ? noteFullText(html, post.text) : undefined;

      if (full && full.length > post.text.length) {
        post.fullText = full;

        const seen = new Set(post.links.map((l) => l.tco));

        for (const link of linksFromHtml(html)) {
          if (!seen.has(link.tco)) post.links.push(link);
        }
      }
    }

    if (!post.fullText) {
      thread.notes.push(
        `Post ${post.id} is a long ${post.article ? "article" : "post"}; only its ${post.article ? "title and preview" : "first part"} could be read.`,
      );
    }
  }

  thread.posts.sort((a, b) => idCmp(a.id, b.id));
  thread.replies.sort((a, b) => idCmp(a.id, b.id));

  // Quotes: refetch each quoted post and follow what it quotes in turn.
  const inThread = new Set(thread.posts.map((p) => p.id));
  const queue: { id: string; quotedBy: string }[] = [];

  for (const post of thread.posts) {
    for (const id of post.quoteIds) queue.push({ id, quotedBy: post.id });
  }

  const seenQuotes = new Set<string>();

  for (const { id, quotedBy } of queue) {
    if (seenQuotes.has(id) || inThread.has(id) || (await pastDeadline()))
      continue;

    seenQuotes.add(id);

    const payload = await syndicate(id);

    if (!payload) continue;

    const quote = toPost(payload);

    thread.quoted.push({
      id,
      author: quote.author,
      text: quote.text,
      links: quote.links,
      quotedBy,
    });

    for (const next of quote.quoteIds) queue.push({ id: next, quotedBy: id });
  }

  if (await pastDeadline()) {
    thread.notes.push(
      "The read hit its time limit, so parts of the thread may be missing.",
    );
  }

  return thread;
}

/** A post as the FxTwitter API returns it: links expanded, text complete. */
function toMirroredPost(status: JsonObject): Post {
  const author = obj(status.author);
  const article = obj(status.article);
  const content = obj(article?.content);
  const quote = obj(status.quote);
  const quoteId = quote?.type === "status" ? str(quote.id) : undefined;
  const title = str(article?.title) ?? "";

  // Code sits in the entity that an atomic block points to.
  const markdown = new Map(
    list(content?.entityMap).map((entry) => {
      const entity = obj(entry);

      return [
        String(entity?.key),
        str(obj(obj(entity?.value)?.data)?.markdown),
      ];
    }),
  );

  const parts = articleParts(list(content?.blocks), (block) =>
    markdown.get(String(obj(list(block.entityRanges)[0])?.key)),
  );

  const media: Media[] = [];

  for (const entry of list(obj(status.media)?.all)) {
    const item = obj(entry);
    const url = httpsUrl(item?.url);

    if (url) media.push({ type: str(item?.type) ?? "media", url });
  }

  return {
    id: String(status.id),
    author: str(author?.screen_name) ?? "?",
    name: str(author?.name) ?? "",
    createdAt: str(status.created_at) ?? "",
    text: str(status.text) ?? "",
    isNote: false,
    article: article
      ? { title, preview: str(article.preview_text) ?? "" }
      : undefined,
    fullText: parts.some((part) => part !== null)
      ? articleBody(title, parts)
      : undefined,
    parent: str(obj(status.replying_to)?.status),
    likes: count(status.likes),
    replies: count(status.replies),
    quoteIds: quoteId ? [quoteId] : [],
    links: [],
    media,
  };
}

/**
 * The thread from the public FxTwitter API, for when X refuses its own public
 * reads. One request carries the posts above the start post and those below.
 */
export async function mirroredThread(
  startId: string,
  fetch: Fetcher,
): Promise<Thread | undefined> {
  let data: JsonObject | undefined;

  try {
    const response = await fetch(`${MIRROR}/${startId}`, {
      headers: { "user-agent": MIRROR_USER_AGENT, accept: "application/json" },
      timeoutMs: MIRROR_TIMEOUT_MS,
    });

    data = response.ok ? obj(JSON.parse(response.text)) : undefined;
  } catch {
    return undefined;
  }

  // A deleted or protected post comes back as a tombstone, not a status.
  const statuses = new Map<string, JsonObject>();

  for (const entry of [
    ...list(data?.replies),
    ...list(data?.thread),
    data?.status,
  ]) {
    const status = obj(entry);
    const id = str(status?.id);

    if (status?.type === "status" && id && /^\d+$/.test(id)) {
      statuses.set(id, status);
    }
  }

  if (!statuses.has(startId)) return undefined;

  const thread = emptyThread(
    startId,
    "the public FxTwitter API, api.fxtwitter.com",
  );

  const known = new Set<string>();
  let current: string | undefined = startId;

  while (current && !known.has(current)) {
    known.add(current);

    const status = statuses.get(current);

    if (!status) {
      thread.notes.push(
        `Post ${current}, earlier in the thread, was unavailable, so the thread may start later than its real root.`,
      );
      break;
    }

    const post = toMirroredPost(status);

    thread.posts.push(post);
    current = post.parent;
  }

  splitByRootAuthor(thread);

  for (const id of [...statuses.keys()].sort(idCmp)) {
    const status = statuses.get(id);

    if (status && !known.has(id)) adopt(thread, known, toMirroredPost(status));
  }

  thread.replies = thread.replies.slice(0, MAX_REPLY_PROBES);

  const received = list(data?.replies).length;
  const declared = count(obj(data?.status)?.replies) ?? 0;

  if (declared > received) {
    thread.notes.push(
      `FxTwitter returned ${received} of about ${declared} replies, so later posts by the author may be missing.`,
    );
  }

  const inThread = new Set(thread.posts.map((p) => p.id));

  for (const post of thread.posts) {
    if (post.article && !post.fullText) {
      thread.notes.push(
        `Post ${post.id} is a long article; only its title and preview could be read.`,
      );
    }

    let quotedBy = post.id;
    let quote = obj(statuses.get(post.id)?.quote);

    while (quote?.type === "status") {
      const { id, author, text, links } = toMirroredPost(quote);

      if (inThread.has(id) || thread.quoted.some((q) => q.id === id)) break;

      thread.quoted.push({ id, author, text, links, quotedBy });
      quotedBy = id;
      quote = obj(quote.quote);
    }
  }

  return thread;
}

const oneLine = (text: string) => text.replace(/\s*\n+\s*/g, " ");

export function postUrl(post: { author: string; id: string }): string {
  return `https://x.com/${post.author}/status/${post.id}`;
}

export function renderThread(thread: Thread): string {
  const start =
    thread.posts.find((p) => p.id === thread.startId) ??
    thread.ancestors.find((p) => p.id === thread.startId);

  if (!start) return "";

  const author = start.name
    ? `${start.name} (@${start.author})`
    : `@${start.author}`;

  const engagement = [
    start.likes === undefined ? "" : `${start.likes} likes`,
    start.replies === undefined ? "" : `${start.replies} replies`,
  ].filter(Boolean);

  const sections = [
    `Public X post (read without login from ${thread.source})`,
    `Source: ${postUrl(start)}`,
    `Author: ${author}`,
    `Posted: ${start.createdAt || "Unavailable"}`,
  ];

  if (engagement.length) sections.push(`Engagement: ${engagement.join(", ")}`);

  // An article post can carry its own text besides the link to the article.
  const body = (post: Post) => {
    const text = expandLinks(post.text, post.links).trim();

    const full = post.fullText
      ? expandLinks(post.fullText, post.links).trim()
      : "";

    if (!full) return text || "No text returned.";

    if (!post.article || !text.replace(/https?:\/\/\S+/g, "").trim()) {
      return full;
    }

    return `${text}\n\n${full}`;
  };

  const inThread = thread.posts.includes(start);

  if (!inThread || thread.posts.length === 1) {
    sections.push(`## Post text\n\n${body(start)}`);
  }

  if (!inThread || thread.posts.length > 1) {
    const entries = thread.posts.map(
      (post, i) =>
        `### ${i + 1}. ${postUrl(post)} · ${post.createdAt}${post === start ? " (requested post)" : ""}\n\n${body(post)}`,
    );

    const heading = inThread
      ? `## Thread by @${thread.posts[0]?.author}`
      : `## Thread it replies to, by @${thread.posts[0]?.author}`;

    sections.push(
      `${heading} (${thread.posts.length} posts)\n\n${entries.join("\n\n")}`,
    );
  }

  const media = thread.posts.flatMap((post) =>
    post.media.map((m) => `- ${m.type}: ${m.url}`),
  );

  if (media.length) sections.push(`## Media\n\n${media.join("\n")}`);

  if (thread.quoted.length) {
    const quotes = thread.quoted.map(
      (q) =>
        `- ${postUrl(q)} (quoted by ${q.quotedBy}): ${oneLine(expandLinks(q.text, q.links))}`,
    );

    sections.push(`## Quoted posts\n\n${quotes.join("\n")}`);
  }

  const between = thread.ancestors.filter((p) => p !== start);

  if (between.length) {
    const path = between.map(
      (p) => `- ${postUrl(p)} · ${p.createdAt}: ${oneLine(body(p))}`,
    );

    sections.push(
      `## Posts by others between the thread root and the requested post\n\n${path.join("\n")}`,
    );
  }

  if (thread.replies.length) {
    const replies = thread.replies.map(
      (p) => `- ${postUrl(p)} · in reply to ${p.parent}: ${oneLine(body(p))}`,
    );

    sections.push(
      `## Replies by others (${thread.replies.length} visible without login)\n\n${replies.join("\n")}`,
    );
  }

  if (thread.notes.length) {
    sections.push(
      `## Limitations\n\n${thread.notes.map((n) => `- ${n}`).join("\n")}`,
    );
  }

  return sections.join("\n\n");
}
