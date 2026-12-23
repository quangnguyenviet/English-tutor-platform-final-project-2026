# vp-mcp

MCP server + Visual Paradigm (VP) Open API plugin that builds a Sequence
Diagram or a Use Case Diagram inside an existing `.vpp` project from a JSON
spec, by driving VP headlessly (`scripts\Plugin.bat`) -- no GUI clicking, no
screenshots.

Status: **working end-to-end**, verified live against the real project
`D:\code\VPProjects\tutor.vpp`:
- Sequence Diagram: "SD4 - Soan quiz voi Tro ly AI".
- Use Case Diagram: "UC-T-03 - Thanh toán phí nhận lớp qua QR PayOS".

## How it works

1. **`plugin/`** -- a small VP Open API plugin (`com.doan.vpmcp.sequencegen`).
   Its main class (`SequenceGenPlugin`) implements `VPPluginCommandLineSupport`,
   so when VP runs it through
   `scripts\Plugin.bat -pluginid com.doan.vpmcp.sequencegen -pluginargs "..."`
   it gets `invoke(String[] args)` called directly -- the officially
   supported headless entry point. It peeks at the spec JSON's top-level keys
   to decide which builder to run:
   - a top-level `actors` or `useCases` key routes to
     `UseCaseDiagramBuilder`, which uses the Open API
     (`DiagramManager`, `IModelElementFactory`, ...) to create actors, use
     cases, an optional system-boundary box, and
     association/include/extend/generalization relationships between them;
   - otherwise it's treated as a Sequence Diagram spec and routes to
     `SequenceDiagramBuilder`, which creates lifelines/actors, activations
     and messages.
   Either way the project is saved at the end.
2. **`mcp-server/`** -- a Node MCP server exposing `vp_add_sequence_diagram`,
   `vp_add_use_case_diagram` and `vp_export_xml`, which shell out to VP's own
   `scripts\Plugin.bat` / `ExportXML.bat`.

## One-time setup

1. Build and deploy the plugin (requires a JDK targeting Java 11 bytecode --
   VP 18.1 CE ships a Java 11 JRE and refuses newer class files):

   ```powershell
   tools\vp-mcp\plugin\build.ps1
   ```

   This compiles against VP's own `openapi.jar` + `lib*.jar` and copies the
   result to the **only** folder this VP install reads plugins from:
   `%APPDATA%\VisualParadigm\plugins\sequencegen` (confirmed at runtime via
   VP's own log line `Visual Paradigm will only read the plugins stored in
   ...`; the old `<install_dir>\Application\plugins` location documented for
   VP <= 13.0 does not apply to 18.1). Re-run this script any time
   `plugin/src/**/*.java` changes.

2. Install Node deps for the MCP server (already done in this repo):

   ```bash
   cd tools/vp-mcp/mcp-server
   npm install
   ```

3. Register the server with your MCP client, e.g. for Claude Code (already
   done for this project):

   ```bash
   claude mcp add vp-mcp -- node "D:\code\do-an\tools\vp-mcp\mcp-server\index.js"
   ```

   Override `VP_HOME` as an env var if VP is not installed at
   `D:\appdata\Visual Paradigm CE 18.1`.

4. **You need an existing `.vpp` project file.** VP's command-line tools
   (`Plugin.bat`, `ImportXML.bat`, `ExportXML.bat`) all refuse to run if
   `-project` points to a file that doesn't exist yet ("`File ... not
   found!`") -- there is no headless way to create a brand-new project from
   nothing. Create one once via the normal GUI (**File > New**, pick any
   blank UML project, **File > Save**), then point `vp_add_sequence_diagram`
   at that file from then on.

## IMPORTANT: close Visual Paradigm's GUI before running this

VP keeps a `.lck` lock file next to the project (e.g.
`D:\code\VPProjects\.tutor.vpp.lck`) while its own GUI has that project
open. Running `Plugin.bat` against the **same file** while the GUI holds it
open will make `Plugin.bat` hang indefinitely at the "Opening Project" step
(this was mistaken for a VP/CE bug earlier -- it isn't; closing the GUI
fixed it immediately).

Before writing to a real project, always check:

```powershell
Get-Process -Name "Visual Paradigm" -ErrorAction SilentlyContinue
```

If it's running, ask the user to close it (or close the project tab) first.
A stale `.lck` file with no VP process running is harmless and can be
ignored/deleted.

## Spec JSON shape

```json
{
  "diagramName": "SD4 - Soan quiz voi Tro ly AI",
  "participants": [
    { "id": "GiaSu", "name": "Gia su", "stereotype": "actor" },
    { "id": "FE", "name": "Frontend", "stereotype": "boundary" },
    { "id": "QC", "name": "QuizController", "stereotype": "control" },
    { "id": "DB", "name": "Database", "stereotype": "entity" }
  ],
  "messages": [
    { "from": "GiaSu", "to": "FE", "text": "Nhap yeu cau", "seq": "1" },
    { "from": "FE", "to": "QC", "text": "aiChatQuiz(classId, prompt)", "seq": "2" },
    { "from": "QC", "to": "FE", "text": "Tra ket qua", "seq": "3", "reply": true },
    { "from": "QC", "to": "QC", "text": "self check", "seq": "4", "self": true }
  ]
}
```

### `participants[]`

- `id` (required): short key referenced by `messages[].from`/`.to`. Not shown
  on the diagram.
- `name` (required): display name under the lifeline, e.g. `: Frontend`.
- `stereotype` (optional): controls the UML analysis-class icon shown above
  the lifeline. One of:
  - `"actor"` -- real stick-figure actor (`IInteractionActor`, a VP model
    element distinct from a lifeline; it has **no activation bar**, which is
    correct UML -- actors don't execute logic).
  - `"boundary"` -- circle with a bar (UI/view/external-system layer).
  - `"control"` -- circle with an arrow (controller/service/business-logic
    layer).
  - `"entity"` -- circle with an underline (database/domain-object layer).
  - omitted -- plain class icon (rectangle), used for anything that doesn't
    fit the boundary/control/entity/actor convention.

  These four map onto the classic robustness-diagram layering: **View =
  boundary, Controller/Service = control, Entity = entity.** Both a
  Controller and a Service class should use `"control"` -- that's correct
  UML, not a bug (UML has no separate "service" icon).

### `messages[]`

- `from`, `to` (required): must match a `participants[].id`.
- `text` (required): the label drawn in the middle of the arrow.
- `seq` (optional): sequence number prefix (e.g. `"1"`, `"2.1"`). Defaults to
  the message's position in the array.
- `self` (optional): true for a call a participant makes to itself.
- `async` (optional): true for an asynchronous message (open arrowhead).
- `reply` (optional): true for a dashed return/reply message (cosmetic flag
  only right now -- see Known gaps).

**Writing `text` for a real method call:** there is no separate
"method name" field -- VP's `IMessage` API only has a free-text label
(`setName`), it does not link to a real `IOperation` of the target class.
So when a message represents an actual method invocation, write the label
as `TargetClassName.methodName()` (the class/participant **being called**,
not the caller), matching how the use-case `.md` docs phrase it ("gọi
phương thức X của Y" -> `Y.X()`). Example: step 3 of UC-T-06 SD4 is
`"text": "AiQuizService.aiChatQuiz()"`. For messages that are just plain
descriptions (DB lookups, UI actions, replies), keep natural-language text.

### Re-running with the same `diagramName`

The plugin **deletes any existing diagram with the same name** in the
project before creating the new one, so iterating on a spec (fixing text,
icons, etc.) and re-running is safe -- it replaces in place instead of
piling up duplicates. Diagrams with different names are left untouched.

## Use Case Diagram spec JSON shape

```json
{
  "diagramName": "UC-T-03 - Thanh toán phí nhận lớp qua QR PayOS",
  "systemName": "Hệ thống EnglishPath",
  "actors": [
    { "id": "GiaSu", "name": "Gia sư" },
    { "id": "PayOS", "name": "Cổng thanh toán PayOS" },
    { "id": "KeToan", "name": "Kế toán/Admin" }
  ],
  "useCases": [
    { "id": "UC1", "name": "Thanh toán phí nhận lớp qua QR PayOS" },
    { "id": "UC2", "name": "Xử lý giao dịch bất thường" }
  ],
  "relationships": [
    { "type": "association", "from": "GiaSu", "to": "UC1" },
    { "type": "association", "from": "PayOS", "to": "UC1" },
    { "type": "association", "from": "KeToan", "to": "UC2" },
    { "type": "extend", "from": "UC2", "to": "UC1", "condition": "Giao dịch ANOMALY/ORPHAN" }
  ]
}
```

### `actors[]` / `useCases[]`

- `id` (required): short key referenced by `relationships[].from`/`.to`.
  `actors` and `useCases` share one id namespace. Not shown on the diagram.
- `name` (required): display label (under the actor stick figure, or inside
  the use case oval).

Actors are laid out in a column on the left; use cases in a (2-column) grid
on the right.

### `systemName` (optional)

Label for a system-boundary rectangle drawn around all use cases. Omit it
for no boundary box.

### `relationships[]`

- `type` (optional, default `"association"`): one of
  - `"association"` -- plain line, actor <-> use case (no arrowhead; this is
    correct UML, associations in use case diagrams are undirected).
  - `"include"` -- dashed arrow with `<<include>>`, use case -> use case.
    `from` is the base use case, `to` is the included use case.
  - `"extend"` -- dashed arrow with `<<extend>>`, use case -> use case.
    `from` is the extending use case, `to` is the base use case it extends
    (matches UML direction: the arrow points at the base).
  - `"generalization"` -- solid line with a hollow triangle, actor -> actor
    or use case -> use case ("is a"). `from` is the child, `to` is the
    parent.
- `from`, `to` (required): must match an `actors[].id` or `useCases[].id`.
- `condition` (optional, `"extend"` only): guard text shown on the arrow.

## Workflow

1. Write/update the spec JSON (e.g. in the scratchpad directory).
2. Confirm VP's GUI is closed (see above) if targeting a real project file.
3. Run the plugin via `Plugin.bat`:

   ```bash
   cd "D:/appdata/Visual Paradigm CE 18.1/scripts"
   HEADLESS=false ./Plugin.bat -project "D:\path\to\project.vpp" \
     -pluginid com.doan.vpmcp.sequencegen -pluginargs "'C:\path\to\spec.json'"
   ```

   (`HEADLESS=false` is required -- VP's own Swing internals need a
   non-visible `JFrame` even when run from the command line; `true` throws
   `HeadlessException`.) The spec file's own shape (a top-level `actors` or
   `useCases` key) decides which diagram builder runs. Look for
   `[sequencegen] Diagram '...' created with N participants and M messages.
   saved=true` (Sequence) or `[usecasegen] Diagram '...' created with N
   actors, M use cases and K relationships. saved=true` (Use Case) in the
   output. Via the MCP tools `vp_add_sequence_diagram` /
   `vp_add_use_case_diagram`, this whole step is done for you.
4. **Always visually verify before telling the user it's done.** Export a
   PNG and read it:

   ```powershell
   & "D:\appdata\Visual Paradigm CE 18.1\scripts\ExportDiagramImage.bat" `
     -project "D:\path\to\project.vpp" -out "C:\path\to\out.png" `
     -diagram "Exact Diagram Name" -type png_with_background
   ```

   Then open `out.png` with the Read tool. (Run `ExportDiagramImage.bat` via
   the PowerShell tool, not Bash -- Bash's cygpath/quoting through this
   particular `.bat` has repeatedly failed with "not recognized as an
   internal or external command"; PowerShell's native path handling works.)
   If text is too small to read confidently, crop+upscale the header row
   with Pillow before reading it (see scratch history for the exact
   crop/resize snippet) rather than guessing from a tiny image.

## Known gaps / not implemented

- **Combined fragments (`alt`/`loop`) are not modeled.** Messages are always
  laid out as a plain top-to-bottom sequence regardless of branching in the
  spec. The API for this exists and is confirmed usable
  (`ICombinedFragment`, `IInteractionOperand`, `IInteractionConstraint` --
  see VP's own sample at https://github.com/VPRainWong/SequenceDiagram) but
  is not wired into `SequenceDiagramBuilder` yet.
- **`reply: true` is currently cosmetic only** -- it does not change how the
  arrow is drawn (no dashed-return rendering yet); it's reserved for future
  use. Reply messages today render identically to regular messages, just
  with their own `text`/`seq`.
- **No diagram-deletion tool** is exposed via MCP yet (only via same-name
  replace, see above). To remove a diagram outright without replacing it,
  you'd need to add a small `vp_delete_diagram` tool/plugin command, or do
  it manually in the VP GUI.
- **Use Case extend's "extension points" box is suppressed, not supported.**
  `UseCaseDiagramBuilder` sets `IUseCaseUIModel.setShowExtensionPoint(false)`
  on every use case shape, because VP otherwise draws an empty placeholder
  "extension points / ExtensionPoint" compartment on any use case targeted by
  an `extend` relationship, even with no real `IExtensionPoint` defined. The
  spec has no field yet to define an actual named extension point.
- The old concern about `saveProject()` throwing an internal VP
  `NullPointerException` on **pre-18.1-format projects** (reproduced once on
  VP's own bundled `BaggageSchemas.vpp` sample) is real but irrelevant for
  projects already native to this VP 18.1 CE install (like `tutor.vpp`) --
  those save fine. If you ever point this at a very old imported/converted
  `.vpp`, that NPE may resurface; the earlier fix attempt
  (`ConvertProjectToLatestVersion.bat`) reported `Convert: Failed` and
  wasn't pursued further.

## Files

- `plugin/plugin.xml` -- VP plugin descriptor.
- `plugin/src/com/vp/plugin/sequencegen/SequenceGenPlugin.java` -- headless
  entry point (`invoke(String[] args)`); peeks at the spec JSON to route to
  `SequenceDiagramBuilder` or `UseCaseDiagramBuilder`.
- `plugin/src/com/vp/plugin/sequencegen/SequenceDiagramBuilder.java` -- all
  the Sequence Diagram-building logic; start here to add features (combined
  fragments, real `reply` rendering, a delete tool, etc.).
- `plugin/src/com/vp/plugin/sequencegen/UseCaseDiagramBuilder.java` -- all
  the Use Case Diagram-building logic (actors, use cases, system boundary,
  association/include/extend/generalization relationships).
- `plugin/src/com/vp/plugin/sequencegen/SequenceGenAction.java` -- toolbar
  button fallback, not the real automation path, safe to ignore.
- `plugin/build.ps1` -- compile + deploy to
  `%APPDATA%\VisualParadigm\plugins\sequencegen`.
- `mcp-server/index.js` -- the MCP server (`vp_add_sequence_diagram`,
  `vp_add_use_case_diagram`, `vp_export_xml`).
