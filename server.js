import express from "express";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from
  "@modelcontextprotocol/sdk/server/streamableHttp.js";

import {
  registerAppTool,
  registerAppResource,
  RESOURCE_MIME_TYPE
} from "@modelcontextprotocol/ext-apps/server";

import { z } from "zod";

const app = express();
const PORT = process.env.PORT || 3000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const RESOURCE_URI = "ui://kompetencekompasset/competencies.html";

function createServer() {
  const server = new McpServer({
    name: "KompetenceKompasset MCP PoC",
    version: "1.0.0"
  });

  registerAppTool(
    server,
    "review_competencies",
    {
      title: "Review Competencies",
      description:
        "Display competencies identified during the conversation " +
        "in an interactive interface for user review.",

      inputSchema: {
        competencies: z.array(z.string())
          .describe("Competencies identified during the conversation")
      },

      _meta: {
        ui: {
          resourceUri: RESOURCE_URI
        }
      }
    },

    async ({ competencies }) => {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ competencies })
          }
        ],
        structuredContent: {
          competencies
        }
      };
    }
  );

  registerAppResource(
    server,
    RESOURCE_URI,
    RESOURCE_URI,
    {
      mimeType: RESOURCE_MIME_TYPE
    },

    async () => {
      const html = await readFile(
        path.join(__dirname, "dist", "competencies.html"),
        "utf8"
      );

      return {
        contents: [
          {
            uri: RESOURCE_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: html
          }
        ]
      };
    }
  );

  return server;
}

app.use(express.json());

app.get("/", (req, res) => {
  res.send("KompetenceKompasset MCP PoC is running");
});

app.all("/mcp", async (req, res) => {
  const server = createServer();

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });

  try {
    await server.connect(transport);

    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error(error);

    if (!res.headersSent) {
      res.status(500).json({
        error: "MCP server error"
      });
    }
  } finally {
    res.on("close", () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MCP server running on port ${PORT}`);
});
