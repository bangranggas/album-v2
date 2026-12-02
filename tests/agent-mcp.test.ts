import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";

import { createLinkCollectorMcpServer } from "../agent-mcp/server.mjs";

type FetchCall = {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
};

async function setupClient(
  handler: (call: FetchCall) => { status: number; body: unknown },
  env: Record<string, string | undefined> = {
    LC_BASE_URL: "https://links.example.app/",
    LC_AGENT_KEY: "secret-agent-key",
  },
) {
  const calls: FetchCall[] = [];
  const fetchImpl = async (url: string | URL | Request, init?: RequestInit) => {
    const call: FetchCall = {
      url: String(url),
      method: init?.method ?? "GET",
      headers: (init?.headers as Record<string, string>) ?? {},
      body: typeof init?.body === "string" ? init.body : undefined,
    };
    calls.push(call);
    const res = handler(call);
    return new Response(JSON.stringify(res.body), {
      status: res.status,
      headers: { "content-type": "application/json" },
    });
  };

  const server = createLinkCollectorMcpServer({ env, fetchImpl });
  const client = new Client({ name: "test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

  return {
    client,
    calls,
    close: () => Promise.all([client.close(), server.close()]),
  };
}

function textOf(result: Awaited<ReturnType<Client["callTool"]>>): string {
  const content = result.content as Array<{ type: string; text?: string }>;
  return content[0]?.text ?? "";
}

describe("Link Collector MCP server", () => {
  it("exposes all 8 link-collector tools", async () => {
    const { client, close } = await setupClient(() => ({ status: 200, body: { ok: true, data: {} } }));
    try {
      const { tools } = await client.listTools();
      expect(tools.map((t) => t.name).sort()).toEqual([
        "add_link",
        "create_album",
        "delete_link",
        "edit_link",
        "file_links_to_album",
        "list_albums",
        "search_links",
        "show_link",
      ]);
    } finally {
      await close();
    }
  });

  it("formats search_links output compactly and includes pagination hint", async () => {
    const { client, calls, close } = await setupClient(() => ({
      status: 200,
      body: {
        ok: true,
        data: {
          links: [
            {
              id: "lnk_1",
              title: "Bali   Hotels\nGuide",
              domain: "example.com",
              albums: ["Travel", "Bali"],
              summary: "Best boutique hotels in Ubud",
              fav: true,
            },
          ],
          hasMore: true,
        },
      },
    }));

    try {
      const result = await client.callTool({
        name: "search_links",
        arguments: { q: "bali", noAlbum: true, limit: 10 },
      });

      expect(result.isError).toBeFalsy();
      expect(textOf(result)).toBe(
        "lnk_1 | Bali Hotels Guide | example.com | Travel,Bali | Best boutique hotels in Ubud | *\nmore: offset 1",
      );
      expect(calls[0]?.url).toBe("https://links.example.app/api/agent/links?q=bali&noAlbum=1&limit=10");
      expect(calls[0]?.headers["x-agent-key"]).toBe("secret-agent-key");
    } finally {
      await close();
    }
  });

  it("refuses private search without passcode before hitting the network", async () => {
    const { client, calls, close } = await setupClient(() => ({
      status: 200,
      body: { ok: true, data: { links: [], hasMore: false } },
    }));

    try {
      const result = await client.callTool({
        name: "search_links",
        arguments: { space: "private" },
      });

      expect(result.isError).toBe(true);
      expect(textOf(result)).toContain("ERROR PASSCODE_REQUIRED:");
      expect(calls).toHaveLength(0);
    } finally {
      await close();
    }
  });

  it("passes x-locked-passcode on single private request", async () => {
    const { client, calls, close } = await setupClient(() => ({
      status: 200,
      body: { ok: true, data: { albums: [{ id: "alb_p", name: "Vault", count: 3 }] } },
    }));

    try {
      const result = await client.callTool({
        name: "list_albums",
        arguments: { space: "private", passcode: "my-secret" },
      });

      expect(result.isError).toBeFalsy();
      expect(textOf(result)).toBe("alb_p | Vault | 3");
      expect(calls[0]?.url).toBe("https://links.example.app/api/agent/albums?space=private");
      expect(calls[0]?.headers["x-locked-passcode"]).toBe("my-secret");
    } finally {
      await close();
    }
  });

  it("supports two-step delete confirmation via x-confirm", async () => {
    const { client, calls, close } = await setupClient((call) => {
      if (!call.headers["x-confirm"]) {
        return {
          status: 409,
          body: {
            ok: false,
            error: { code: "CONFIRMATION_REQUIRED", message: "Confirm delete" },
            data: {
              title: "Old Tutorial",
              url: "https://example.com/old",
              space: "public",
              confirm: "tok_123",
            },
          },
        };
      }
      return { status: 200, body: { ok: true, data: { deleted: true } } };
    });

    try {
      const preview = await client.callTool({
        name: "delete_link",
        arguments: { id: "lnk_1" },
      });
      expect(preview.isError).toBeFalsy();
      expect(textOf(preview)).toContain("CONFIRMATION REQUIRED - nothing deleted");
      expect(textOf(preview)).toContain("token: tok_123");

      const confirmed = await client.callTool({
        name: "delete_link",
        arguments: { id: "lnk_1", confirm: "tok_123" },
      });
      expect(confirmed.isError).toBeFalsy();
      expect(textOf(confirmed)).toBe("deleted");
      expect(calls[1]?.headers["x-confirm"]).toBe("tok_123");
    } finally {
      await close();
    }
  });

  it("returns CONFIG error when LC_BASE_URL or LC_AGENT_KEY is missing", async () => {
    const { client, calls, close } = await setupClient(
      () => ({ status: 200, body: { ok: true, data: {} } }),
      {},
    );

    try {
      const result = await client.callTool({ name: "list_albums", arguments: {} });
      expect(result.isError).toBe(true);
      expect(textOf(result)).toContain("ERROR CONFIG:");
      expect(calls).toHaveLength(0);
    } finally {
      await close();
    }
  });
});
