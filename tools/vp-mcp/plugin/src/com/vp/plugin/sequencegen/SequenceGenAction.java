package com.vp.plugin.sequencegen;

import javax.swing.JOptionPane;

import com.vp.plugin.action.VPAction;
import com.vp.plugin.action.VPActionController;

/**
 * Toolbar entry point (only used if someone opens VP with a GUI and clicks the
 * button). The real, supported entry point for automation is
 * SequenceGenPlugin.invoke(String[]), called by scripts/Plugin.bat headlessly.
 */
public class SequenceGenAction implements VPActionController {

	@Override
	public void performAction(VPAction action) {
		JOptionPane.showMessageDialog(null,
				"This plugin is meant to be run headlessly via scripts\\Plugin.bat "
						+ "with -pluginargs \"<path to spec.json>\".");
	}

	@Override
	public void update(VPAction action) {
	}
}
