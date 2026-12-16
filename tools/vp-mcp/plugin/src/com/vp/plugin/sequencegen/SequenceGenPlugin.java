package com.vp.plugin.sequencegen;

import com.vp.plugin.VPPlugin;
import com.vp.plugin.VPPluginCommandLineSupport;
import com.vp.plugin.VPPluginInfo;

/**
 * Entry point loaded by Visual Paradigm. When run through scripts/Plugin.bat
 * (headless mode), VP calls invoke(String[]) directly -- no GUI/action click
 * needed.
 *
 * args[0] = path to a JSON spec file (see SequenceDiagramBuilder /
 *           UseCaseDiagramBuilder). The spec's own shape decides which kind of
 *           diagram gets built: a top-level "useCases" or "actors" key routes
 *           to UseCaseDiagramBuilder, otherwise it's treated as a Sequence
 *           Diagram spec.
 * args[1] = optional output .vpp path. When given, a brand new blank project
 *           is created in memory (ignoring whatever Plugin.bat opened via
 *           -project) and saved to this path. When absent, the diagram is
 *           added to the project Plugin.bat already opened, which is then
 *           saved in place.
 */
public class SequenceGenPlugin implements VPPlugin, VPPluginCommandLineSupport {

	@Override
	public void loaded(VPPluginInfo info) {
	}

	@Override
	public void unloaded() {
	}

	@Override
	public void invoke(String[] args) {
		if (args == null || args.length < 1 || args[0] == null || args[0].trim().isEmpty()) {
			System.out.println("[sequencegen] Missing spec file path in -pluginargs");
			return;
		}
		try {
			java.io.File specFile = new java.io.File(args[0].trim());
			String outputPath = (args.length >= 2 && args[1] != null && !args[1].trim().isEmpty())
					? args[1].trim()
					: null;
			java.io.File outputProjectFile = outputPath == null ? null : new java.io.File(outputPath);

			if (isUseCaseSpec(specFile)) {
				UseCaseDiagramBuilder.buildAndSave(specFile, outputProjectFile);
			} else {
				SequenceDiagramBuilder.buildAndSave(specFile, outputProjectFile);
			}
		} catch (Exception e) {
			System.out.println("[sequencegen] FAILED: " + e);
			e.printStackTrace(System.out);
		}
	}

	/** Routes on the spec's own shape: a Use Case spec has a top-level "actors" or "useCases" array. */
	private static boolean isUseCaseSpec(java.io.File specFile) throws Exception {
		try (java.io.InputStreamReader reader = new java.io.InputStreamReader(
				new java.io.FileInputStream(specFile), java.nio.charset.StandardCharsets.UTF_8)) {
			com.google.gson.JsonObject root = new com.google.gson.JsonParser().parse(reader).getAsJsonObject();
			return root.has("useCases") || root.has("actors");
		}
	}
}
