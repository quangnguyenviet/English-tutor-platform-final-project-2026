#!/usr/bin/env node
// MCP server that drives Visual Paradigm (VP) headlessly to build Sequence
// Diagrams from a simple JSON spec, using VP's own scripts\Plugin.bat and
// a small VP Open API plugin (see ../plugin). No GUI interaction needed.
//
// Prereqs (one-time, documented in ../README.md):
//  1. VP CE 18.1 installed (default path below, override with VP_HOME env var).
//  2. The plugin in ../plugin built and deployed to
//     %APPDATA%\VisualParadigm\plugins\sequencegen (see ../plugin/build.ps1).
//  3. A target .vpp project file that already exists (VP cannot create a
//     brand new project headlessly -- see README for the one manual step).

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const VP_HOME = process.env.VP_HOME || "D:\\appdata\\Visual Paradigm CE 18.1";
const SCRIPTS_DIR = path.join(VP_HOME, "scripts");
const PLUGIN_ID = "com.doan.vpmcp.sequencegen";
const DEFAULT_TIMEOUT_MS = 60_000;

function runVpScript(scriptName, args, { headless = "true", timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
	return new Promise((resolve) => {
		const scriptPath = path.join(SCRIPTS_DIR, scriptName);
		if (!existsSync(scriptPath)) {
			resolve({ ok: false, error: `Script not found: ${scriptPath}` });
			return;
		}
		const child = spawn(`"${scriptPath}"`, args, {
			cwd: SCRIPTS_DIR,
			env: { ...process.env, HEADLESS: headless },
			windowsHide: true,
			shell: true,
		});

		let stdout = "";
		let stderr = "";
		let timedOut = false;
		const timer = setTimeout(() => {
			timedOut = true;
			child.kill("SIGKILL");
		}, timeoutMs);

		child.stdout.on("data", (d) => (stdout += d.toString()));
		child.stderr.on("data", (d) => (stderr += d.toString()));
		child.on("close", (code) => {
			clearTimeout(timer);
			resolve({
				ok: !timedOut && code === 0,
				timedOut,
				exitCode: code,
				stdout,
				stderr,
			});
		});
		child.on("error", (err) => {
			clearTimeout(timer);
			resolve({ ok: false, error: String(err), stdout, stderr });
		});
	});
}

const participantSchema = z.object({
	id: z.string().describe("Short id referenced by messages (e.g. 'FE')"),
	name: z.string().describe("Display name shown on the lifeline (e.g. 'Frontend')"),
	stereotype: z
		.enum(["actor", "boundary", "control", "entity"])
		.optional()
		.describe(
			"UML analysis-class icon: 'actor' (real actor, no activation bar), " +
				"'boundary' (UI/view), 'control' (controller/service), 'entity' (DB/domain). " +
				"Omit for a plain class icon."
		),
});

const messageSchema = z.object({
	type: z.literal("message").describe("Omit, or set to 'message'; use 'fragment' for an alt/loop/opt/... block instead"),
	from: z.string(),
	to: z.string(),
	text: z.string(),
	seq: z.string().optional().describe("Sequence number label, e.g. '1' or '2.1'"),
	self: z.boolean().optional().describe("Self call on the same participant"),
	async: z.boolean().optional(),
	reply: z.boolean().optional().describe("Render as a dashed return message"),
});

// A plain message entry doesn't need to say `"type": "message"` -- this fills it in before
// validation so z.discriminatedUnion (which needs the key to actually decide which branch
// applies) can tell messages and fragments apart reliably.
/** @type {z.ZodType<any>} */
const messageOrFragmentSchema = z.preprocess(
	(val) => (val && typeof val === "object" && !Array.isArray(val) && val.type == null ? { ...val, type: "message" } : val),
	z.lazy(() => z.discriminatedUnion("type", [messageSchema, fragmentSchema]))
);

const operandSchema = z.object({
	guard: z
		.string()
		.optional()
		.describe("Guard condition shown on this branch, e.g. 'x > 10' or 'else' (last operand of an alt)"),
	messages: z.array(messageOrFragmentSchema).default([]).describe("Messages (or nested fragments) inside this branch"),
});

const fragmentSchema = z.object({
	type: z.literal("fragment"),
	operator: z
		.enum(["alt", "loop", "opt", "par", "break", "critical", "neg", "ignore", "consider", "assert", "seq", "strict"])
		.default("alt")
		.describe("Combined-fragment kind: 'alt' (if/else branches) and 'loop' are the common ones"),
	operands: z
		.array(operandSchema)
		.min(1)
		.describe("One operand per branch. 'alt' typically has 2+ (if/else-if/else); 'loop' has exactly 1."),
});

const server = new McpServer({ name: "vp-mcp", version: "0.1.0" });

server.tool(
	"vp_add_sequence_diagram",
	"Add a Sequence Diagram to an existing Visual Paradigm .vpp project, built from a " +
		"list of participants and ordered messages. Runs VP headlessly (no GUI). The " +
		"target .vpp file must already exist (VP cannot create a brand new project " +
		"headlessly) -- create one once via File > New in the VP GUI if you don't have one. " +
		"An entry in `messages` can also be a combined fragment (alt/loop/opt/...): give it " +
		"`type: \"fragment\"`, an `operator`, and `operands` (each with an optional `guard` " +
		"text and its own nested `messages`, which may themselves contain fragments).",
	{
		projectPath: z.string().describe("Absolute path to the existing .vpp project file"),
		diagramName: z.string().describe("Name of the new Sequence Diagram"),
		participants: z.array(participantSchema).min(1),
		messages: z.array(messageOrFragmentSchema).default([]),
		timeoutMs: z.number().optional().describe(`Max time to wait for VP (default ${DEFAULT_TIMEOUT_MS}ms)`),
	},
	async ({ projectPath, diagramName, participants, messages, timeoutMs }) => {
		if (!existsSync(projectPath)) {
			return {
				content: [{ type: "text", text: `Project file not found: ${projectPath}` }],
				isError: true,
			};
		}
		const specDir = mkdtempSync(path.join(tmpdir(), "vp-mcp-"));
		const specPath = path.join(specDir, "spec.json");
		writeFileSync(specPath, JSON.stringify({ diagramName, participants, messages }, null, 2), "utf8");

		const pluginArgs = `'${specPath}'`;
		const result = await runVpScript(
			"Plugin.bat",
			["-project", projectPath, "-pluginid", PLUGIN_ID, "-pluginargs", pluginArgs],
			{ timeoutMs: timeoutMs || DEFAULT_TIMEOUT_MS }
		);

		rmSync(specDir, { recursive: true, force: true });

		if (result.timedOut) {
			return {
				content: [
					{
						type: "text",
						text:
							`Visual Paradigm did not respond within ${timeoutMs || DEFAULT_TIMEOUT_MS}ms and was killed. ` +
							`This has been observed when opening large/complex projects. Raw output so far:\n\n${result.stdout}\n${result.stderr}`,
					},
				],
				isError: true,
			};
		}
		if (!result.ok) {
			return {
				content: [
					{
						type: "text",
						text: `VP Plugin.bat failed (exit ${result.exitCode}).\n\nSTDOUT:\n${result.stdout}\n\nSTDERR:\n${result.stderr}`,
					},
				],
				isError: true,
			};
		}
		const failed = result.stdout.includes("[sequencegen] FAILED") || result.stdout.includes("Plugin not found");
		return {
			content: [
				{
					type: "text",
					text: failed
						? `Plugin ran but reported a problem:\n\n${result.stdout}`
						: `Sequence Diagram "${diagramName}" added to ${projectPath}.\n\n${result.stdout}`,
				},
			],
			isError: failed,
		};
	}
);

server.tool(
	"vp_export_xml",
	"Export one or more diagrams of a Visual Paradigm project to VP's XML interchange format " +
		"(bundled/project.xsd), for inspection or diffing. Wraps scripts\\ExportXML.bat.",
	{
		projectPath: z.string().describe("Absolute path to the .vpp project file"),
		outDir: z.string().describe("Directory to write the exported XML into"),
		diagramNames: z.array(z.string()).optional().describe("Specific diagram names; omit to export all"),
		timeoutMs: z.number().optional(),
	},
	async ({ projectPath, outDir, diagramNames, timeoutMs }) => {
		if (!existsSync(projectPath)) {
			return { content: [{ type: "text", text: `Project file not found: ${projectPath}` }], isError: true };
		}
		const args = ["-project", projectPath, "-out", outDir];
		if (diagramNames && diagramNames.length) {
			args.push("-diagram", diagramNames.join(" "));
		}
		const result = await runVpScript("ExportXML.bat", args, { timeoutMs: timeoutMs || DEFAULT_TIMEOUT_MS });
		if (!result.ok) {
			return {
				content: [
					{
						type: "text",
						text: result.timedOut
							? `Timed out.\n${result.stdout}\n${result.stderr}`
							: `ExportXML failed (exit ${result.exitCode}).\n\nSTDOUT:\n${result.stdout}\n\nSTDERR:\n${result.stderr}`,
					},
				],
				isError: true,
			};
		}
		return { content: [{ type: "text", text: `Exported to ${outDir}\n\n${result.stdout}` }] };
	}
);

const actorSchema = z.object({
	id: z.string().describe("Short id referenced by relationships (e.g. 'GiaSu')"),
	name: z.string().describe("Display name shown under the actor icon"),
});

const useCaseSchema = z.object({
	id: z.string().describe("Short id referenced by relationships (e.g. 'UC1')"),
	name: z.string().describe("Display name shown inside the oval"),
});

const relationshipSchema = z.object({
	type: z
		.enum(["association", "include", "extend", "generalization"])
		.default("association")
		.describe(
			"'association' (actor<->use case line), 'include'/'extend' (use case to use case, " +
				"rendered with <<include>>/<<extend>>), or 'generalization' (actor-actor or use case-use case 'is a')"
		),
	from: z.string().describe("Id of an actor or use case"),
	to: z.string().describe("Id of an actor or use case"),
	condition: z.string().optional().describe("Guard text shown on an 'extend' relationship"),
});

server.tool(
	"vp_add_use_case_diagram",
	"Add a Use Case Diagram to an existing Visual Paradigm .vpp project, built from actors, " +
		"use cases and relationships between them. Runs VP headlessly (no GUI). The target .vpp " +
		"file must already exist (VP cannot create a brand new project headlessly) -- create one " +
		"once via File > New in the VP GUI if you don't have one. Actors are laid out in a column " +
		"on the left; use cases in a grid on the right, optionally wrapped in a named system " +
		"boundary box (`systemName`).",
	{
		projectPath: z.string().describe("Absolute path to the existing .vpp project file"),
		diagramName: z.string().describe("Name of the new Use Case Diagram"),
		systemName: z.string().optional().describe("Label for the system boundary box around the use cases; omit for no box"),
		actors: z.array(actorSchema).default([]),
		useCases: z.array(useCaseSchema).default([]),
		relationships: z.array(relationshipSchema).default([]),
		timeoutMs: z.number().optional().describe(`Max time to wait for VP (default ${DEFAULT_TIMEOUT_MS}ms)`),
	},
	async ({ projectPath, diagramName, systemName, actors, useCases, relationships, timeoutMs }) => {
		if (!existsSync(projectPath)) {
			return {
				content: [{ type: "text", text: `Project file not found: ${projectPath}` }],
				isError: true,
			};
		}
		if (actors.length === 0 && useCases.length === 0) {
			return {
				content: [{ type: "text", text: "Spec must have at least one actor or use case" }],
				isError: true,
			};
		}
		const specDir = mkdtempSync(path.join(tmpdir(), "vp-mcp-"));
		const specPath = path.join(specDir, "spec.json");
		writeFileSync(
			specPath,
			JSON.stringify({ diagramName, systemName, actors, useCases, relationships }, null, 2),
			"utf8"
		);

		const pluginArgs = `'${specPath}'`;
		const result = await runVpScript(
			"Plugin.bat",
			["-project", projectPath, "-pluginid", PLUGIN_ID, "-pluginargs", pluginArgs],
			{ timeoutMs: timeoutMs || DEFAULT_TIMEOUT_MS }
		);

		rmSync(specDir, { recursive: true, force: true });

		if (result.timedOut) {
			return {
				content: [
					{
						type: "text",
						text:
							`Visual Paradigm did not respond within ${timeoutMs || DEFAULT_TIMEOUT_MS}ms and was killed. ` +
							`This has been observed when opening large/complex projects. Raw output so far:\n\n${result.stdout}\n${result.stderr}`,
					},
				],
				isError: true,
			};
		}
		if (!result.ok) {
			return {
				content: [
					{
						type: "text",
						text: `VP Plugin.bat failed (exit ${result.exitCode}).\n\nSTDOUT:\n${result.stdout}\n\nSTDERR:\n${result.stderr}`,
					},
				],
				isError: true,
			};
		}
		const failed = result.stdout.includes("[usecasegen] FAILED") || result.stdout.includes("Plugin not found");
		return {
			content: [
				{
					type: "text",
					text: failed
						? `Plugin ran but reported a problem:\n\n${result.stdout}`
						: `Use Case Diagram "${diagramName}" added to ${projectPath}.\n\n${result.stdout}`,
				},
			],
			isError: failed,
		};
	}
);

const transport = new StdioServerTransport();
await server.connect(transport);
