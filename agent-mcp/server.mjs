#!/usr/bin/env node
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const SUMMARY_LIMIT = 80;
const REQUEST_TIMEOUT_MS = 30_000;

export const SERVER_INSTRUCTIONS = [
  "Link Collector MCP server for searching, adding, editing, summarising, filing into albums, and (with confirmation) deleting saved links.",
  "Rules:",
  "1. Public by default. Never access the private space on your own initiative.",
  "2. Private space requires space='private' plus passcode. Ask the owner for the passcode in that same turn, pass it for that one call only, and never store, repeat back, or remember it. Commands on a private link or album (show_link, edit_link, delete_link, file_links_to_album, add_link to a locked domain) also need passcode.",
  "3. Deleting is two steps and needs a clear yes. First call delete_link without confirm, show the owner the title and URL, wait for an explicit yes, then call delete_link with confirm=<token>. Tokens expire in 5 minutes.",
  "4. Summaries must be at most 20 words (one short sentence) based only on what you actually know about the page.",
  "5. When organising links, call list_albums first to avoid duplicates, search with noAlbum=true and limit=50, propose album names, create with create_album, then batch with file_links_to_album (up to 200 IDs).",
].join("\n");

function oneLine(value) {
  return String(value).split(/\s+/).filter(Boolean).join(" ");
}

/** Formats a link row identically to `lc.py`: `id | title | domain | albums | summary` (+ ` | *`). */
export function formatRow(row) {
  let summary = "-";
  if (row.summary) {
    const collapsed = oneLine(row.summary);
    summary =
      collapsed.length > SUMMARY_LIMIT ? `${collapsed.slice(0, SUMMARY_LIMIT - 1)}…` : collapsed;
  }

  const albums = row.albums && row.albums.length > 0 ? row.albums.join(",") : "-";
  const line = [row.id, oneLine(row.title), row.domain, albums, summary].join(" | ");
  return row.fav ? `${line} | *` : line;
}

function renderConfirmation(data) {
  return [
    "CONFIRMATION REQUIRED - nothing deleted",
    `title: ${oneLine(data.title)}`,
    `url: ${data.url}`,
    `space: ${data.space ?? "public"}`,
    `token: ${data.confirm}`,
    "Show the title and URL to the owner. Only after an explicit yes, repeat delete_link",
    "with confirm=<token> (the token expires in 5 minutes).",
  ].join("\n");
}

function textResult(text, isError = false) {
  return {
    content: [{ type: "text", text }],
    ...(isError ? { isError: true } : {}),
  };
}

function errorResult(code, message) {
  return textResult(`ERROR ${code}: ${message}`, true);
}

function buildQuery(params) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "" && value !== false) {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Calls `/api/agent/*` with the same headers and error semantics as `lc.py`.
 * Returns `{ ok: true, data }` or `{ ok: false, result }` (MCP tool result).
 */
async function callAgentApi({ env, fetchImpl, method, path, body, passcode, confirm }) {
  const base = (env.LC_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const key = (env.LC_AGENT_KEY ?? "").trim();

  if (!base || !key) {
    return {
      ok: false,
      result: errorResult("CONFIG", "set LC_BASE_URL and LC_AGENT_KEY in the environment"),
    };
  }

  const headers = {
    "x-agent-key": key,
    accept: "application/json",
    "user-agent": "lc-mcp/1",
  };
  if (passcode) headers["x-locked-passcode"] = passcode;
  if (confirm) headers["x-confirm"] = confirm;

  let payload;
  if (body !== undefined) {
    headers["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
  let text;
  try {
    response = await fetchImpl(`${base}${path}`, {
      method,
      headers,
      body: payload,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    text = await response.text();
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return { ok: false, result: errorResult("NETWORK", reason) };
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      result: errorResult(`HTTP_${response.status}`, "the server did not answer with JSON"),
    };
  }

  if (response.status < 400 && parsed?.ok) {
    return { ok: true, data: parsed.data };
  }

  const errObj = parsed?.error ?? {};
  if (errObj.code === "CONFIRMATION_REQUIRED" && parsed?.data) {
    return { ok: false, result: textResult(renderConfirmation(parsed.data)) };
  }

  return {
    ok: false,
    result: errorResult(errObj.code ?? `HTTP_${response.status}`, errObj.message ?? "request failed"),
  };
}

const passcodeSchema = z
  .string()
  .optional()
  .describe("Private-space passcode, passed for this single call only. Never store it.");

const spaceSchema = z
  .enum(["public", "private"])
  .optional()
  .describe("Target space ('public' by default; 'private' requires passcode).");

/**
 * Creates a configured Link Collector `McpServer` instance.
 * Dependencies (`env`, `fetchImpl`) are injectable for unit testing.
 * @param {{ env?: Record<string, string | undefined>; fetchImpl?: typeof globalThis.fetch }} [options]
 */
export function createLinkCollectorMcpServer({
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  const server = new McpServer(
    { name: "link-collector", version: "0.1.0" },
    { instructions: SERVER_INSTRUCTIONS },
  );

  const request = (opts) => callAgentApi({ env, fetchImpl, ...opts });

  server.registerTool(
    "search_links",
    {
      description:
        "Search saved links in one space. Returns compact rows (id | title | domain | albums | summary). Matches title, URL, and summary.",
      inputSchema: {
        q: z.string().optional().describe("Search text matching title, URL, and summary."),
        domain: z.string().optional().describe("Filter by domain (e.g. 'github.com')."),
        album: z.string().optional().describe("Filter by album ID (see list_albums)."),
        noAlbum: z.boolean().optional().describe("Only return links not in any album."),
        fav: z.boolean().optional().describe("Only return favorite links."),
        space: spaceSchema,
        limit: z.number().int().min(1).max(50).optional().describe("Max rows (1-50, default 20)."),
        offset: z.number().int().min(0).optional().describe("Pagination offset."),
        passcode: passcodeSchema,
      },
    },
    async ({ q, domain, album, noAlbum, fav, space, limit, offset, passcode }) => {
      if (space === "private" && !passcode) {
        return errorResult(
          "PASSCODE_REQUIRED",
          "ask the owner for the passcode, then pass it with passcode",
        );
      }

      const qs = buildQuery({
        q,
        domain,
        album,
        noAlbum: noAlbum ? "1" : undefined,
        favorite: fav ? "1" : undefined,
        space: space === "private" ? "private" : undefined,
        limit,
        offset,
      });

      const res = await request({ method: "GET", path: `/api/agent/links${qs}`, passcode });
      if (!res.ok) return res.result;

      const rows = res.data.links ?? [];
      if (rows.length === 0) return textResult("no links");

      const lines = rows.map(formatRow);
      if (res.data.hasMore) {
        lines.push(`more: offset ${(offset ?? 0) + rows.length}`);
      }
      return textResult(lines.join("\n"));
    },
  );

  server.registerTool(
    "show_link",
    {
      description: "Get full details of a single link (URL, thumbnail, albums, favorite, summary).",
      inputSchema: {
        id: z.string().min(1).describe("Link ID."),
        passcode: passcodeSchema,
      },
    },
    async ({ id, passcode }) => {
      const res = await request({
        method: "GET",
        path: `/api/agent/links/${encodeURIComponent(id)}`,
        passcode,
      });
      if (!res.ok) return res.result;

      const link = res.data;
      return textResult(
        [
          `id: ${link.id}`,
          `title: ${oneLine(link.title)}`,
          `url: ${link.url}`,
          `domain: ${link.domain}`,
          `space: ${link.space}`,
          `albums: ${(link.albums ?? []).join(",") || "-"}`,
          `favorite: ${link.fav ? "yes" : "no"}`,
          `thumbnail: ${link.thumbnail || "-"}`,
          `summary: ${link.summary ? oneLine(link.summary) : "-"}`,
        ].join("\n"),
      );
    },
  );

  server.registerTool(
    "add_link",
    {
      description:
        "Save a new link, or update it if the URL already exists. Only provided fields are changed. Summary max 20 words.",
      inputSchema: {
        url: z.string().url().describe("The URL to save."),
        title: z.string().optional().describe("Optional title."),
        thumbnail: z.string().optional().describe("Optional thumbnail URL."),
        summary: z.string().optional().describe("Optional short summary (max 20 words)."),
        passcode: passcodeSchema,
      },
    },
    async ({ url, title, thumbnail, summary, passcode }) => {
      const body = { url };
      if (title !== undefined) body.title = title;
      if (thumbnail !== undefined) body.thumbnail = thumbnail;
      if (summary !== undefined) body.summary = summary;

      const res = await request({ method: "POST", path: "/api/agent/links", body, passcode });
      if (!res.ok) return res.result;

      const prefix = res.data.inserted ? "added " : "updated ";
      return textResult(`${prefix}${formatRow(res.data.link)}`);
    },
  );

  server.registerTool(
    "edit_link",
    {
      description:
        "Edit an existing link's title, URL, thumbnail, summary (pass '' to clear), or favorite flag.",
      inputSchema: {
        id: z.string().min(1).describe("Link ID."),
        title: z.string().optional().describe("New title."),
        url: z.string().optional().describe("New URL (cannot cross public/private boundary)."),
        thumbnail: z.string().optional().describe("New thumbnail URL."),
        summary: z.string().optional().describe("New summary (max 20 words; pass '' to clear)."),
        isFavorite: z.boolean().optional().describe("Set favorite status."),
        passcode: passcodeSchema,
      },
    },
    async ({ id, title, url, thumbnail, summary, isFavorite, passcode }) => {
      const body = {};
      if (title !== undefined) body.title = title;
      if (url !== undefined) body.url = url;
      if (thumbnail !== undefined) body.thumbnail = thumbnail;
      if (summary !== undefined) body.summary = summary;
      if (isFavorite !== undefined) body.isFavorite = isFavorite;

      if (Object.keys(body).length === 0) {
        return errorResult("USAGE", "edit_link: give at least one field to change");
      }

      const res = await request({
        method: "PATCH",
        path: `/api/agent/links/${encodeURIComponent(id)}`,
        body,
        passcode,
      });
      if (!res.ok) return res.result;

      return textResult(`updated ${formatRow(res.data.link)}`);
    },
  );

  server.registerTool(
    "delete_link",
    {
      description:
        "Two-step delete. Without confirm, deletes nothing and returns a preview + confirmation token. Only pass confirm after the owner explicitly says yes.",
      inputSchema: {
        id: z.string().min(1).describe("Link ID."),
        confirm: z
          .string()
          .optional()
          .describe("Confirmation token from the preview step, sent only after the owner says yes."),
        passcode: passcodeSchema,
      },
    },
    async ({ id, confirm, passcode }) => {
      const res = await request({
        method: "DELETE",
        path: `/api/agent/links/${encodeURIComponent(id)}`,
        confirm,
        passcode,
      });
      if (!res.ok) return res.result;

      return textResult("deleted");
    },
  );

  server.registerTool(
    "list_albums",
    {
      description: "List albums with their link counts in one space.",
      inputSchema: {
        space: spaceSchema,
        passcode: passcodeSchema,
      },
    },
    async ({ space, passcode }) => {
      if (space === "private" && !passcode) {
        return errorResult(
          "PASSCODE_REQUIRED",
          "ask the owner for the passcode, then pass it with passcode",
        );
      }

      const qs = space === "private" ? "?space=private" : "";
      const res = await request({ method: "GET", path: `/api/agent/albums${qs}`, passcode });
      if (!res.ok) return res.result;

      const rows = res.data.albums ?? [];
      if (rows.length === 0) return textResult("no albums");
      return textResult(rows.map((r) => `${r.id} | ${oneLine(r.name)} | ${r.count}`).join("\n"));
    },
  );

  server.registerTool(
    "create_album",
    {
      description: "Create a new album in the public (default) or private space.",
      inputSchema: {
        name: z.string().min(1).describe("Album name."),
        space: spaceSchema,
        passcode: passcodeSchema,
      },
    },
    async ({ name, space, passcode }) => {
      if (space === "private" && !passcode) {
        return errorResult(
          "PASSCODE_REQUIRED",
          "ask the owner for the passcode, then pass it with passcode",
        );
      }

      const body = { name };
      if (space === "private") body.space = "private";

      const res = await request({ method: "POST", path: "/api/agent/albums", body, passcode });
      if (!res.ok) return res.result;

      const album = res.data.album;
      return textResult(`created ${album.id} | ${oneLine(album.name)} | ${album.space}`);
    },
  );

  server.registerTool(
    "file_links_to_album",
    {
      description: "Add many links (up to 200) into one album in a single call.",
      inputSchema: {
        albumId: z.string().min(1).describe("Target album ID."),
        linkIds: z.array(z.string().min(1)).min(1).max(200).describe("Link IDs to file."),
        passcode: passcodeSchema,
      },
    },
    async ({ albumId, linkIds, passcode }) => {
      const res = await request({
        method: "POST",
        path: `/api/agent/albums/${encodeURIComponent(albumId)}/links`,
        body: { linkIds },
        passcode,
      });
      if (!res.ok) return res.result;

      return textResult(
        `added ${res.data.added}, already ${res.data.alreadyIn}, skipped ${res.data.skipped}`,
      );
    },
  );

  return server;
}

async function main() {
  const server = createLinkCollectorMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error("Link Collector MCP server failed:", err);
    process.exit(1);
  });
}
