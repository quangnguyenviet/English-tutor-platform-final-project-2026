package com.vp.plugin.sequencegen;

import java.awt.Point;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.google.gson.Gson;

import com.vp.plugin.ApplicationManager;
import com.vp.plugin.DiagramManager;
import com.vp.plugin.ProjectManager;
import com.vp.plugin.diagram.IConnectorUIModel;
import com.vp.plugin.diagram.IDiagramTypeConstants;
import com.vp.plugin.diagram.IShapeUIModel;
import com.vp.plugin.diagram.IUseCaseDiagramUIModel;
import com.vp.plugin.diagram.shape.IActorUIModel;
import com.vp.plugin.diagram.shape.ISystemUIModel;
import com.vp.plugin.diagram.shape.IUseCaseUIModel;
import com.vp.plugin.model.IActor;
import com.vp.plugin.model.IExtend;
import com.vp.plugin.model.IGeneralization;
import com.vp.plugin.model.IInclude;
import com.vp.plugin.model.IAssociation;
import com.vp.plugin.model.IModel;
import com.vp.plugin.model.IModelElement;
import com.vp.plugin.model.ISystem;
import com.vp.plugin.model.IUseCase;
import com.vp.plugin.model.factory.IModelElementFactory;

/**
 * Builds one Use Case Diagram in the currently open VP project from a JSON spec,
 * then saves the project.
 *
 * JSON spec shape:
 * {
 *   "diagramName": "UC1 - ...",
 *   "systemName": "Optional system boundary label (omit for no boundary box)",
 *   "actors": [ {"id":"GiaSu","name":"Gia su"} ],
 *   "useCases": [ {"id":"UC1","name":"Dang ky lop hoc"} ],
 *   "relationships": [
 *     {"type":"association","from":"GiaSu","to":"UC1"},
 *     {"type":"include","from":"UC1","to":"UC2"},
 *     {"type":"extend","from":"UC3","to":"UC1","condition":"optional text"},
 *     {"type":"generalization","from":"ChildActorOrUseCase","to":"ParentActorOrUseCase"}
 *   ]
 * }
 *
 * `actors[].id` / `useCases[].id` share one namespace, referenced by `relationships[].from`/`.to`.
 */
public class UseCaseDiagramBuilder {

	static class Actor {
		String id;
		String name;
	}

	static class UseCase {
		String id;
		String name;
	}

	static class Rel {
		String type; // "association" | "include" | "extend" | "generalization"
		String from;
		String to;
		String condition; // optional, "extend" only
	}

	static class Spec {
		String diagramName;
		String systemName;
		List<Actor> actors;
		List<UseCase> useCases;
		List<Rel> relationships;
	}

	private static final int ACTOR_X = 60;
	private static final int ACTOR_WIDTH = 80;
	private static final int ACTOR_HEIGHT = 100;
	private static final int ACTOR_Y_START = 60;
	private static final int ACTOR_Y_STEP = 160;

	private static final int USECASE_COLS = 2;
	private static final int USECASE_X_START = 320;
	private static final int USECASE_Y_START = 60;
	private static final int USECASE_WIDTH = 160;
	private static final int USECASE_HEIGHT = 70;
	private static final int USECASE_COL_STEP = 220;
	private static final int USECASE_ROW_STEP = 120;
	private static final int SYSTEM_PAD = 40;
	private static final int SYSTEM_TOP_PAD = 50;

	public static void buildAndSave(File specFile, File outputProjectFile) throws Exception {
		if (!specFile.exists()) {
			throw new IllegalArgumentException("Spec file not found: " + specFile.getAbsolutePath());
		}
		Spec spec;
		try (InputStreamReader reader = new InputStreamReader(new FileInputStream(specFile), StandardCharsets.UTF_8)) {
			spec = new Gson().fromJson(reader, Spec.class);
		}
		if (spec == null) {
			throw new IllegalArgumentException("Empty spec");
		}
		if (spec.actors == null) {
			spec.actors = new ArrayList<>();
		}
		if (spec.useCases == null) {
			spec.useCases = new ArrayList<>();
		}
		if (spec.relationships == null) {
			spec.relationships = new ArrayList<>();
		}
		if (spec.actors.isEmpty() && spec.useCases.isEmpty()) {
			throw new IllegalArgumentException("Spec must have at least one actor or use case");
		}

		ApplicationManager am = ApplicationManager.instance();
		ProjectManager pm = am.getProjectManager();
		if (outputProjectFile != null) {
			boolean created = pm.newProject();
			System.out.println("[usecasegen] newProject()=" + created);
		}
		DiagramManager dm = am.getDiagramManager();

		String diagramName = (spec.diagramName == null || spec.diagramName.trim().isEmpty())
				? "Use Case Diagram"
				: spec.diagramName.trim();

		for (com.vp.plugin.diagram.IDiagramUIModel existing : pm.getProject().toDiagramArray()) {
			if (diagramName.equals(existing.getName())) {
				existing.delete();
				System.out.println("[usecasegen] Deleted existing diagram named '" + diagramName + "' before re-creating it");
			}
		}

		IUseCaseDiagramUIModel diagram = (IUseCaseDiagramUIModel) dm
				.createDiagram(IDiagramTypeConstants.DIAGRAM_TYPE_USE_CASE_DIAGRAM);
		diagram.setName(diagramName);

		IModel model = IModelElementFactory.instance().createModel();
		model.setName(diagramName + " model");

		Map<String, IModelElement> modelsById = new HashMap<>();
		Map<String, IShapeUIModel> shapesById = new HashMap<>();

		int ai = 0;
		for (Actor a : spec.actors) {
			IActor actor = IModelElementFactory.instance().createActor();
			actor.setName(a.name == null ? a.id : a.name);
			model.addChild(actor);

			int y = ACTOR_Y_START + ai * ACTOR_Y_STEP;
			IActorUIModel shape = (IActorUIModel) dm.createDiagramElement(diagram, actor);
			shape.setBounds(ACTOR_X, y, ACTOR_WIDTH, ACTOR_HEIGHT);
			shape.resetCaption();

			modelsById.put(a.id, actor);
			shapesById.put(a.id, shape);
			ai++;
		}

		int n = spec.useCases.size();
		int rows = (n + USECASE_COLS - 1) / USECASE_COLS;
		int ui = 0;
		for (UseCase uc : spec.useCases) {
			IUseCase useCase = IModelElementFactory.instance().createUseCase();
			useCase.setName(uc.name == null ? uc.id : uc.name);
			model.addChild(useCase);

			int col = ui % USECASE_COLS;
			int row = ui / USECASE_COLS;
			int x = USECASE_X_START + col * USECASE_COL_STEP;
			int y = USECASE_Y_START + row * USECASE_ROW_STEP;

			IUseCaseUIModel shape = (IUseCaseUIModel) dm.createDiagramElement(diagram, useCase);
			shape.setBounds(x, y, USECASE_WIDTH, USECASE_HEIGHT);
			// VP shows a placeholder "extension points / ExtensionPoint" box on every use case shape
			// by default, even when no real IExtensionPoint is set on any "extend" targeting it.
			shape.setShowExtensionPoint(false);
			shape.resetCaption();

			modelsById.put(uc.id, useCase);
			shapesById.put(uc.id, shape);
			ui++;
		}

		if (spec.systemName != null && !spec.systemName.trim().isEmpty() && n > 0) {
			int cols = Math.min(USECASE_COLS, n);
			int boundW = cols * USECASE_COL_STEP + (USECASE_WIDTH - USECASE_COL_STEP) + SYSTEM_PAD * 2;
			int boundH = rows * USECASE_ROW_STEP + (USECASE_HEIGHT - USECASE_ROW_STEP) + SYSTEM_TOP_PAD + SYSTEM_PAD;

			ISystem system = IModelElementFactory.instance().createSystem();
			system.setName(spec.systemName.trim());
			model.addChild(system);

			ISystemUIModel systemShape = (ISystemUIModel) dm.createDiagramElement(diagram, system);
			systemShape.setBounds(USECASE_X_START - SYSTEM_PAD, USECASE_Y_START - SYSTEM_TOP_PAD, boundW, boundH);
			systemShape.resetCaption();
			systemShape.sendToBack();
		}

		int relCounter = 0;
		for (Rel r : spec.relationships) {
			relCounter++;
			IModelElement fromModel = modelsById.get(r.from);
			IShapeUIModel fromShape = shapesById.get(r.from);
			IModelElement toModel = modelsById.get(r.to);
			IShapeUIModel toShape = shapesById.get(r.to);
			if (fromModel == null || toModel == null || fromShape == null || toShape == null) {
				System.out.println("[usecasegen] Skipping relationship #" + relCounter
						+ ": unknown id (from=" + r.from + ", to=" + r.to + ")");
				continue;
			}

			String type = r.type == null ? "association" : r.type.trim().toLowerCase();
			IModelElement relModel;
			switch (type) {
				case "include": {
					IInclude include = IModelElementFactory.instance().createInclude();
					include.setFrom(fromModel);
					include.setTo(toModel);
					relModel = include;
					break;
				}
				case "extend": {
					IExtend extend = IModelElementFactory.instance().createExtend();
					extend.setFrom(fromModel);
					extend.setTo(toModel);
					if (r.condition != null && !r.condition.trim().isEmpty()) {
						extend.setCondition(r.condition.trim());
					}
					relModel = extend;
					break;
				}
				case "generalization": {
					IGeneralization gen = IModelElementFactory.instance().createGeneralization();
					gen.setFrom(fromModel);
					gen.setTo(toModel);
					relModel = gen;
					break;
				}
				case "association":
				default: {
					IAssociation assoc = IModelElementFactory.instance().createAssociation();
					assoc.setFrom(fromModel);
					assoc.setTo(toModel);
					relModel = assoc;
					break;
				}
			}
			model.addChild(relModel);

			Point[] pts = new Point[] { center(fromShape), center(toShape) };
			com.vp.plugin.diagram.IDiagramElement connectorShape = dm.createConnector(diagram, relModel, fromShape, toShape, pts);
			if (connectorShape instanceof IConnectorUIModel) {
				((IConnectorUIModel) connectorShape).setRequestResetCaption(true);
			}
		}

		boolean saved = (outputProjectFile != null)
				? pm.saveProjectAs(outputProjectFile)
				: pm.saveProject();
		System.out.println("[usecasegen] Diagram '" + diagramName + "' created with "
				+ spec.actors.size() + " actors, " + spec.useCases.size() + " use cases and "
				+ spec.relationships.size() + " relationships. saved=" + saved
				+ (outputProjectFile != null ? (" -> " + outputProjectFile.getAbsolutePath()) : ""));
	}

	private static Point center(IShapeUIModel shape) {
		return new Point(shape.getX() + shape.getWidth() / 2, shape.getY() + shape.getHeight() / 2);
	}
}
