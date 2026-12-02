import type { ReactNode } from "react";

import { MAX_SUMMARY_WORDS } from "@/lib/validation";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6">
      <h2 className="text-[19px] font-bold tracking-tight text-[var(--ink-primary)]">
        {title}
      </h2>
      <div className="mt-3 flex flex-col gap-3 text-sm leading-relaxed text-[var(--ink-body)]">
        {children}
      </div>
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-[#62aef0]/20 bg-[#02093a] p-4 text-xs leading-relaxed text-white">
      <code>{children}</code>
    </pre>
  );
}

const COMMANDS: readonly { command: string; does: string }[] = [
  { command: "search [text] [--domain D] [--album ID] [--no-album] [--fav] [--limit N] [--offset N]", does: "Find links. Matches title, URL and summary. Add --private --passcode for the private space." },
  { command: "show ID", does: "Everything about one link: URL, thumbnail, summary." },
  { command: "add URL [--title T] [--thumb U] [--summary S]", does: "Save a link, or update it if the URL is already saved. Only the fields you pass change." },
  { command: "edit ID [--title] [--url] [--thumb] [--summary] [--fav | --unfav]", does: "Edit a link. --summary \"\" clears the summary." },
  { command: "delete ID", does: "Preview only. Nothing is deleted; it prints the title, URL and a token." },
  { command: "delete ID --confirm TOKEN", does: "Delete for real, after you said yes." },
  { command: "albums / album-new NAME", does: "List albums with counts / create one." },
  { command: "file ALBUM_ID ID [ID...]", does: "Put many links into one album at once (up to 200)." },
];

const PROMPTS: readonly { tag: string; tone: string; text: string }[] = [
  { tag: "Search", tone: "bg-[#ffb110] text-[#111111]", text: "Find my saved links about hotels in Bali." },
  { tag: "Save", tone: "bg-[#e6f3fe] text-[#111111]", text: "Save https://example.com/article and add a short summary." },
  { tag: "Organise", tone: "bg-[#f6d5b8] text-[#111111]", text: "Which of my links are not in any album yet? Group them and propose albums." },
  { tag: "Summarise", tone: "bg-[#62aef0] text-[#111111]", text: "Give the link about “Lofi Beats” a summary of at most 20 words." },
  { tag: "Safe Delete", tone: "bg-[#f64932] text-white", text: "Delete the link about the old Next.js tutorial." },
  { tag: "Private", tone: "bg-[#02093a] text-white border border-[#62aef0]/25", text: "Look in my private space for “Finance Tracker” — the passcode is …" },
];

const TROUBLESHOOTING: readonly { code: string; meaning: string }[] = [
  { code: "401 UNAUTHORIZED", meaning: "LC_AGENT_KEY is missing or does not match AGENT_API_KEY on the server." },
  { code: "403 PASSCODE_REQUIRED", meaning: "The private space was asked for with a wrong passcode. Ask the owner again." },
  { code: "404 NOT_FOUND", meaning: "No such link or album — or it is private and no passcode was sent." },
  { code: "409 CONFIRMATION_REQUIRED", meaning: "Not an error: a delete is waiting for the owner's yes. Show the preview." },
  { code: "409 CONFLICT", meaning: "Duplicate album name, a URL already saved elsewhere, or a URL change that would cross the public/private line." },
  { code: "503 UNCONFIGURED", meaning: "AGENT_API_KEY (or LOCKED_PASSCODE, for the private space) is not set on the server." },
];

export function HermesGuide({ baseUrl }: { baseUrl: string }) {
  return (
    <div className="flex flex-col gap-5">
      <Section title="What this does">
        <p>
          Hermes Agent can manage your saved links through conversation: search them, save new
          ones, edit any field, write a short summary, sort loose links into albums, and delete
          with your confirmation. It talks to this app through a small command-line tool, so it
          stays cheap in tokens.
        </p>
      </Section>

      <Section title="1. Set it up (once)">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            In your hosting settings (Vercel) add an environment variable{" "}
            <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              AGENT_API_KEY
            </code>{" "}
            with a long random value, then redeploy. Locally, put it in{" "}
            <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              .env.local
            </code>
            .
          </li>
          <li>
            Copy the folder{" "}
            <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              agent-skill/link-collector
            </code>{" "}
            from the project into Hermes&apos; skills folder (for example{" "}
            <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              ~/.hermes/skills/
            </code>{" "}
            — see Hermes&apos; documentation for the exact place). It holds{" "}
            <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              SKILL.md
            </code>
            , the instructions Hermes reads, and{" "}
            <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              lc.py
            </code>
            , the tool it runs.
          </li>
          <li>
            Give Hermes these two environment variables, on the machine it runs on. The key is
            the same value as{" "}
            <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              AGENT_API_KEY
            </code>
            ; it is never shown here.
          </li>
        </ol>
        <Code>{`export LC_BASE_URL=${baseUrl}\nexport LC_AGENT_KEY=<the value of AGENT_API_KEY>`}</Code>
        <ol className="list-decimal space-y-2 pl-5" start={4}>
          <li>Test it from that machine. You should see your newest links:</li>
        </ol>
        <Code>{"cd <skills folder>/link-collector\npython lc.py search --limit 3"}</Code>
        <p>It needs Python 3 and nothing else: there is nothing to install.</p>
      </Section>

      <Section title="1b. Or use the MCP Server (copy-pasteable prompt)">
        <p>
          Prefer MCP instead of the Python skill (for example in Claude Desktop, Cursor, OpenCode,
          or any MCP-capable agent)? Run{" "}
          <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
            agent-mcp/server.mjs
          </code>{" "}
          over stdio. Copy and paste this prompt to your agent so it sets up the MCP config for
          you:
        </p>
        <Code>{`Configure the "link-collector" MCP server in your MCP config using stdio transport:

- command: node
- args: ["<ABSOLUTE_PATH_TO_REPO>/agent-mcp/server.mjs"]
- env:
  - LC_BASE_URL: ${baseUrl}
  - LC_AGENT_KEY: <the value of AGENT_API_KEY>

Once configured, verify it by calling the "list_albums" or "search_links" tool (with limit: 3).
Remember the rules: stay in the public space by default, never store my private-space passcode, and always ask for confirmation before passing a delete token.`}</Code>
        <p>Raw JSON snippet if you prefer editing your MCP config file directly:</p>
        <Code>{`{
  "mcpServers": {
    "link-collector": {
      "command": "node",
      "args": ["<ABSOLUTE_PATH_TO_REPO>/agent-mcp/server.mjs"],
      "env": {
        "LC_BASE_URL": "${baseUrl}",
        "LC_AGENT_KEY": "<the value of AGENT_API_KEY>"
      }
    }
  }
}`}</Code>
      </Section>

      <section>
        <h2 className="mb-3 text-[19px] font-bold tracking-tight text-[var(--ink-primary)]">
          2. Things you can ask Hermes
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PROMPTS.map((prompt) => (
            <div
              key={prompt.text}
              className={`flex flex-col gap-2 rounded-xl p-5 ${prompt.tone}`}
            >
              <span className="inline-flex self-start rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#111111]">
                {prompt.tag}
              </span>
              <p className="text-sm font-semibold leading-snug">{prompt.text}</p>
            </div>
          ))}
        </div>
      </section>

      <Section title="3. The rules Hermes follows">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[var(--ink-primary)]">Public by default.</strong> Hermes only sees the links on the main page. The
            private space (the locked area) stays closed.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Private needs your passcode, every time.</strong> When you want Hermes to look
            at or change anything private, tell it the passcode in that message. It uses the
            passcode for that one request and never stores, saves or remembers it; next time it
            asks again. Keep in mind the passcode is visible in the chat you type it into.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Deleting always asks first.</strong> Hermes first gets a preview (title and
            URL) and shows it to you. Nothing is deleted until you say yes; only then does it
            send the confirmation token, which expires after 5 minutes and stops working if the
            link was edited in the meantime. The server enforces this, not just Hermes.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Summaries are at most {MAX_SUMMARY_WORDS} words.</strong> Optional, and Hermes
            should only write one from what it actually knows about the page.
          </li>
        </ul>
      </Section>

      <Section title="4. Commands (what Hermes runs)">
        <p>
          You normally never type these; they are here so you can see what Hermes does or try them
          yourself. Run them as{" "}
          <code className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
            python lc.py &lt;command&gt;
          </code>
          .
        </p>
        <dl className="flex flex-col gap-3">
          {COMMANDS.map((item) => (
            <div
              key={item.command}
              className="border-b border-[var(--border-hairline)] pb-3 last:border-b-0 last:pb-0"
            >
              <dt className="font-mono text-xs font-semibold text-[var(--color-cta-ghost-text)]">
                {item.command}
              </dt>
              <dd className="mt-1">{item.does}</dd>
            </div>
          ))}
        </dl>
        <Code>{"python lc.py search --no-album --limit 50\npython lc.py search --private --passcode <passcode>\npython lc.py delete <id>\npython lc.py delete <id> --confirm <token>"}</Code>
      </Section>

      <Section title="5. When something goes wrong">
        <dl className="flex flex-col gap-3">
          {TROUBLESHOOTING.map((item) => (
            <div
              key={item.code}
              className="border-b border-[var(--border-hairline)] pb-3 last:border-b-0 last:pb-0"
            >
              <dt className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
                {item.code}
              </dt>
              <dd className="mt-1">{item.meaning}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
