package com.vp.plugin.sequencegen;

import java.awt.Point;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.google.gson.Gson;

import com.vp.plugin.ApplicationManager;
import com.vp.plugin.DiagramManager;
import com.vp.plugin.ProjectManager;
import com.vp.plugin.diagram.IDiagramTypeConstants;
import com.vp.plugin.diagram.IInteractionDiagramUIModel;
import com.vp.plugin.diagram.IShapeUIModel;
import com.vp.plugin.diagram.connector.IMessageUIModel;
import com.vp.plugin.diagram.shape.IActivationUIModel;
import com.vp.plugin.diagram.shape.ICombinedFragmentUIModel;
import com.vp.plugin.diagram.shape.IInteractionOperandUIModel;
import com.vp.plugin.model.IActivation;
import com.vp.plugin.model.IClass;
import com.vp.plugin.model.ICombinedFragment;
import com.vp.plugin.model.IFrame;
import com.vp.plugin.model.IInteractionActor;
import com.vp.plugin.model.IInteractionConstraint;
import com.vp.plugin.model.IInteractionLifeLine;
import com.vp.plugin.model.IInteractionOperand;
import com.vp.plugin.model.IMessage;
import com.vp.plugin.model.IModel;
import com.vp.plugin.model.IModelElement;
import com.vp.plugin.model.factory.IModelElementFactory;

/**
 * Builds one Sequence Diagram in the currently open VP project from a JSON spec,
 * then saves the project.
 *
 * JSON spec shape:
 * {
 *   "diagramName": "SD1 - ...",
 *   "participants": [ {"id":"GiaSu","name":"Gia su"}, {"id":"FE","name":"Frontend"} ],
 *   "messages": [
 *     {"from":"GiaSu","to":"FE","text":"...","seq":"1"},
 *     {"from":"FE","to":"FE","text":"self call","seq":"2","self":true},
 *     {"from":"PG","to":"PTS","text":"ket qua","seq":"3","reply":true},
 *     {
 *       "type": "fragment",
 *       "operator": "alt",
 *       "operands": [
 *         { "guard": "x > 10", "messages": [ {"from":"FE","to":"PG","text":"...","seq":"4.1"} ] },
 *         { "guard": "else",   "messages": [ {"from":"FE","to":"PG","text":"...","seq":"4.1"} ] }
 *       ]
 *     }
 *   ]
 * }
 *
 * An entry with "type":"fragment" renders as a UML combined fragment (alt/loop/opt/...);
 * every other entry is a plain message. Operands (branches) may themselves contain nested
 * fragments. Everything else is laid out as a plain top-to-bottom sequence.
 */
public class SequenceDiagramBuilder {

	static class Participant {
		String id;
		String name;
		String stereotype; // "boundary" | "control" | "entity" | "actor" | null (plain class)
	}

	static class Operand {
		String guard;
		List<Msg> messages;
	}

	static class Msg {
		// message fields
		String from;
		String to;
		String text;
		String seq;
		Boolean self;
		Boolean async;
		Boolean reply; // dashed return message

		// combined-fragment fields (present when type == "fragment")
		String type; // null, or "fragment"
		String operator; // "alt" | "loop" | "opt" | "par" | "break" | "critical" | "neg" | "ignore" | "consider" | "assert" | "seq" | "strict"
		List<Operand> operands;
	}

	static class Spec {
		String diagramName;
		List<Participant> participants;
		List<Msg> messages;
	}

	private static final int LANE_WIDTH = 170;
	private static final int LANE_MARGIN_X = 80;
	private static final int LIFELINE_TOP_Y = 25;
	private static final int MESSAGE_TOP_Y = 100;
	private static final int MESSAGE_STEP_Y = 55;
	private static final int BOTTOM_PADDING = 80;

	// Combined-fragment (alt/loop/...) layout
	private static final int FRAGMENT_HEADER_H = 30; // room for the operator pentagon label ("alt", "loop", ...)
	private static final int FRAGMENT_BOTTOM_PAD = 15;
	private static final int FRAGMENT_SIDE_PAD = 40; // how far the frame extends past the outermost covered lifeline
	private static final int OPERAND_GUARD_H = 25; // room for an operand's guard condition text
	private static final int OPERAND_DIVIDER_GAP = 15; // vertical gap rendered between stacked operands
	private static final int GAP_AFTER_FRAGMENT = 20;

	public static void buildAndSave(File specFile, File outputProjectFile) throws Exception {
		if (!specFile.exists()) {
			throw new IllegalArgumentException("Spec file not found: " + specFile.getAbsolutePath());
		}
		Spec spec;
		try (InputStreamReader reader = new InputStreamReader(new FileInputStream(specFile), StandardCharsets.UTF_8)) {
			spec = new Gson().fromJson(reader, Spec.class);
		}
		if (spec == null || spec.participants == null || spec.participants.isEmpty()) {
			throw new IllegalArgumentException("Spec must have at least one participant");
		}
		if (spec.messages == null) {
			spec.messages = new java.util.ArrayList<>();
		}

		ApplicationManager am = ApplicationManager.instance();
		ProjectManager pm = am.getProjectManager();
		if (outputProjectFile != null) {
			boolean created = pm.newProject();
			System.out.println("[sequencegen] newProject()=" + created);
		}
		DiagramManager dm = am.getDiagramManager();

		String diagramName = (spec.diagramName == null || spec.diagramName.trim().isEmpty())
				? "Sequence Diagram"
				: spec.diagramName.trim();

		for (com.vp.plugin.diagram.IDiagramUIModel existing : pm.getProject().toDiagramArray()) {
			if (diagramName.equals(existing.getName())) {
				existing.delete();
				System.out.println("[sequencegen] Deleted existing diagram named '" + diagramName + "' before re-creating it");
			}
		}

		int lifelineHeight = MESSAGE_TOP_Y + Math.max(MESSAGE_STEP_Y, measureItems(spec.messages)) + BOTTOM_PADDING;

		IInteractionDiagramUIModel sequence = (IInteractionDiagramUIModel) dm
				.createDiagram(IDiagramTypeConstants.DIAGRAM_TYPE_INTERACTION_DIAGRAM);
		sequence.setName(diagramName);
		IFrame rootFrame = sequence.getRootFrame(true);

		IModel model = IModelElementFactory.instance().createModel();
		model.setName(diagramName + " model");
		model.addSubDiagram(sequence);

		Map<String, IShapeUIModel> lifelineShapes = new HashMap<>();
		Map<String, IModelElement> lifelineModels = new HashMap<>();
		Map<String, IActivation> activations = new HashMap<>();

		int i = 0;
		for (Participant p : spec.participants) {
			int x = LANE_MARGIN_X + i * LANE_WIDTH;
			String stereotype = p.stereotype == null ? null : p.stereotype.trim().toLowerCase();

			if ("actor".equals(stereotype)) {
				// Real UML actor (stick-figure icon). Actors have no activation bar in VP.
				IInteractionActor interactionActor = IModelElementFactory.instance().createInteractionActor();
				interactionActor.setName(p.name == null ? p.id : p.name);
				rootFrame.addChild(interactionActor);

				IShapeUIModel actorShape = (IShapeUIModel) dm.createDiagramElement(sequence, interactionActor);
				actorShape.setBounds(x, LIFELINE_TOP_Y, 110, lifelineHeight);
				actorShape.resetCaption();

				lifelineShapes.put(p.id, actorShape);
				lifelineModels.put(p.id, interactionActor);
			} else {
				IClass clazz = IModelElementFactory.instance().createClass();
				clazz.setName(p.name == null ? p.id : p.name);
				clazz.setVisibility(IClass.VISIBILITY_PUBLIC);
				if ("boundary".equals(stereotype) || "control".equals(stereotype) || "entity".equals(stereotype)) {
					clazz.addStereotype(stereotype);
				}
				model.addChild(clazz);

				IInteractionLifeLine lifeline = IModelElementFactory.instance().createInteractionLifeLine();
				rootFrame.addChild(lifeline);
				// Naming the lifeline itself (instead of leaving it blank) and hiding the
				// classifier suffix avoids VP's default anonymous-instance caption ": ClassName".
				lifeline.setName(p.name == null ? p.id : p.name);
				lifeline.setBaseClassifier(clazz);

				IShapeUIModel lifelineShape = (IShapeUIModel) dm.createDiagramElement(sequence, lifeline);
				lifelineShape.setBounds(x, LIFELINE_TOP_Y, 110, lifelineHeight);
				lifelineShape.resetCaption();
				if (lifelineShape instanceof com.vp.plugin.diagram.shape.IInteractionLifeLineUIModel) {
					((com.vp.plugin.diagram.shape.IInteractionLifeLineUIModel) lifelineShape).setShowClassifier(false);
				}

				IActivation activation = IModelElementFactory.instance().createActivation();
				lifeline.addActivation(activation);
				IActivationUIModel activationShape = (IActivationUIModel) dm.createDiagramElement(sequence, activation);
				activationShape.setBounds(x + 51, MESSAGE_TOP_Y - 10, IActivationUIModel.BODY_WIDTH,
						lifelineHeight - MESSAGE_TOP_Y - 40);

				lifelineShapes.put(p.id, lifelineShape);
				lifelineModels.put(p.id, lifeline);
				activations.put(p.id, activation);
			}
			i++;
		}

		Ctx ctx = new Ctx();
		ctx.dm = dm;
		ctx.sequence = sequence;
		ctx.rootFrame = rootFrame;
		ctx.lifelineShapes = lifelineShapes;
		ctx.lifelineModels = lifelineModels;
		ctx.activations = activations;

		renderItems(ctx, spec.messages, MESSAGE_TOP_Y, null);

		boolean saved = (outputProjectFile != null)
				? pm.saveProjectAs(outputProjectFile)
				: pm.saveProject();
		System.out.println("[sequencegen] Diagram '" + diagramName + "' created with "
				+ spec.participants.size() + " participants and " + countMessages(spec.messages)
				+ " messages. saved=" + saved
				+ (outputProjectFile != null ? (" -> " + outputProjectFile.getAbsolutePath()) : ""));
	}

	/** Bundles the per-diagram context the recursive renderer needs, to avoid long parameter lists. */
	private static class Ctx {
		DiagramManager dm;
		IInteractionDiagramUIModel sequence;
		IFrame rootFrame;
		Map<String, IShapeUIModel> lifelineShapes;
		Map<String, IModelElement> lifelineModels;
		Map<String, IActivation> activations;
		final int[] msgCounter = new int[] { 0 };
	}

	private static boolean isFragment(Msg it) {
		return "fragment".equalsIgnoreCase(it.type);
	}

	private static int countMessages(List<Msg> items) {
		if (items == null) {
			return 0;
		}
		int n = 0;
		for (Msg it : items) {
			if (isFragment(it)) {
				if (it.operands != null) {
					for (Operand op : it.operands) {
						n += countMessages(op.messages);
					}
				}
			} else {
				n++;
			}
		}
		return n;
	}

	private static void collectIds(Msg it, Set<String> out) {
		if (isFragment(it)) {
			if (it.operands != null) {
				for (Operand op : it.operands) {
					if (op.messages != null) {
						for (Msg m : op.messages) {
							collectIds(m, out);
						}
					}
				}
			}
		} else {
			if (it.from != null) {
				out.add(it.from);
			}
			if (it.to != null) {
				out.add(it.to);
			}
		}
	}

	private static String mapOperator(String operator) {
		String op = operator == null ? "alt" : operator.trim().toLowerCase();
		switch (op) {
			case "loop":
				return ICombinedFragment.INTERACTION_OPERATOR_LOOP;
			case "opt":
				return ICombinedFragment.INTERACTION_OPERATOR_OPT;
			case "par":
				return ICombinedFragment.INTERACTION_OPERATOR_PAR;
			case "break":
				return ICombinedFragment.INTERACTION_OPERATOR_BREAK;
			case "critical":
				return ICombinedFragment.INTERACTION_OPERATOR_CRITICAL;
			case "neg":
				return ICombinedFragment.INTERACTION_OPERATOR_NEG;
			case "ignore":
				return ICombinedFragment.INTERACTION_OPERATOR_IGNORE;
			case "consider":
				return ICombinedFragment.INTERACTION_OPERATOR_CONSIDER;
			case "assert":
				return ICombinedFragment.INTERACTION_OPERATOR_ASSERT;
			case "seq":
				return ICombinedFragment.INTERACTION_OPERATOR_SEQ;
			case "strict":
				return ICombinedFragment.INTERACTION_OPERATOR_STRICT;
			default:
				return ICombinedFragment.INTERACTION_OPERATOR_ALT;
		}
	}

	/** Pure arithmetic mirror of {@link #renderItems}, used to size the lifelines/activations up front. */
	private static int measureItems(List<Msg> items) {
		if (items == null) {
			return 0;
		}
		int h = 0;
		for (Msg it : items) {
			h += isFragment(it) ? measureFragment(it) : MESSAGE_STEP_Y;
		}
		return h;
	}

	private static int measureFragment(Msg it) {
		int h = FRAGMENT_HEADER_H;
		List<Operand> operands = it.operands == null ? Collections.<Operand>emptyList() : it.operands;
		for (int i = 0; i < operands.size(); i++) {
			h += OPERAND_GUARD_H;
			h += measureItems(operands.get(i).messages);
			if (i < operands.size() - 1) {
				h += OPERAND_DIVIDER_GAP;
			}
		}
		h += FRAGMENT_BOTTOM_PAD + GAP_AFTER_FRAGMENT;
		return h;
	}

	/**
	 * Renders a list of messages/fragments starting at vertical position {@code y}, returning the
	 * next free y. {@code parentOperand} is null for the diagram's top-level items, or the enclosing
	 * operand when recursing into a fragment's branch (so nested messages/fragments attach to it,
	 * per VP's own combined-fragment sample).
	 */
	private static int renderItems(Ctx ctx, List<Msg> items, int y, IInteractionOperand parentOperand) {
		if (items == null) {
			return y;
		}
		for (Msg it : items) {
			if (isFragment(it)) {
				y = renderFragment(ctx, it, y, parentOperand);
			} else {
				renderMessage(ctx, it, y, parentOperand);
				y += MESSAGE_STEP_Y;
			}
		}
		return y;
	}

	private static void renderMessage(Ctx ctx, Msg m, int y, IInteractionOperand parentOperand) {
		IShapeUIModel fromShape = ctx.lifelineShapes.get(m.from);
		IShapeUIModel toShape = ctx.lifelineShapes.get(m.to);
		ctx.msgCounter[0]++;
		if (fromShape == null || toShape == null) {
			System.out.println("[sequencegen] Skipping message #" + ctx.msgCounter[0]
					+ ": unknown participant id (from=" + m.from + ", to=" + m.to + ")");
			return;
		}
		IActivation fromAct = ctx.activations.get(m.from);
		IActivation toAct = ctx.activations.get(m.to);

		IMessage message = IModelElementFactory.instance().createMessage();
		message.setName(m.text == null ? "" : m.text);
		message.setSequenceNumber(m.seq == null ? String.valueOf(ctx.msgCounter[0]) : m.seq);
		if (Boolean.TRUE.equals(m.async)) {
			message.setAsynchronous(true);
		}

		boolean selfMsg = Boolean.TRUE.equals(m.self) || m.from.equals(m.to);
		if (selfMsg) {
			message.setType(IMessage.TYPE_SELF_MESSAGE);
			if (fromAct != null) {
				message.setFromActivation(fromAct);
				message.setToActivation(fromAct);
			}
		} else {
			if (fromAct != null) {
				message.setFromActivation(fromAct);
			}
			if (toAct != null) {
				message.setToActivation(toAct);
			}
			if (Boolean.TRUE.equals(m.reply)) {
				message.setActionType(IModelElementFactory.instance().createActionTypeReturn());
			}
		}

		// Parenting the message under its enclosing operand is what makes it move with the
		// combined fragment (per VP's own sample); top-level messages skip this.
		if (parentOperand != null) {
			parentOperand.addMessage(message);
		}

		IMessageUIModel shapeMessage;
		if (selfMsg) {
			int fx = fromShape.getX() + 55;
			Point[] pts = new Point[] {
					new Point(fx, y),
					new Point(fx + 50, y),
					new Point(fx + 50, y + 25),
					new Point(fx, y + 25)
			};
			shapeMessage = (IMessageUIModel) ctx.dm.createConnector(ctx.sequence, message, fromShape, fromShape, pts);
		} else {
			int fx = fromShape.getX() + 55;
			int tx = toShape.getX() + 55;
			Point[] pts = new Point[] { new Point(fx, y), new Point(tx, y) };
			shapeMessage = (IMessageUIModel) ctx.dm.createConnector(ctx.sequence, message, fromShape, toShape, pts);
		}
		shapeMessage.resetCaption();
	}

	private static int renderFragment(Ctx ctx, Msg it, int y, IInteractionOperand parentOperand) {
		Set<String> ids = new LinkedHashSet<>();
		collectIds(it, ids);

		int minX = Integer.MAX_VALUE;
		int maxX = Integer.MIN_VALUE;
		for (String id : ids) {
			IShapeUIModel s = ctx.lifelineShapes.get(id);
			if (s == null) {
				continue;
			}
			int cx = s.getX() + 55;
			minX = Math.min(minX, cx);
			maxX = Math.max(maxX, cx);
		}
		if (minX == Integer.MAX_VALUE) {
			minX = LANE_MARGIN_X + 55;
			maxX = minX;
		}
		int fx = minX - FRAGMENT_SIDE_PAD;
		int fw = (maxX - minX) + FRAGMENT_SIDE_PAD * 2;

		int fragStartY = y;
		y += FRAGMENT_HEADER_H;

		ICombinedFragment cf = IModelElementFactory.instance().createCombinedFragment();
		cf.setName(it.operator == null ? "alt" : it.operator.trim().toLowerCase());
		cf.setInteractionOperator(mapOperator(it.operator));
		for (String id : ids) {
			IModelElement lifelineModel = ctx.lifelineModels.get(id);
			if (lifelineModel != null) {
				cf.addCoveredLifeLine(lifelineModel);
			}
		}
		if (parentOperand == null) {
			ctx.rootFrame.addChild(cf);
		} else {
			parentOperand.addCombinedFragment(cf);
		}
		ICombinedFragmentUIModel cfShape = (ICombinedFragmentUIModel) ctx.dm.createDiagramElement(ctx.sequence, cf);

		List<Operand> operands = it.operands == null ? Collections.<Operand>emptyList() : it.operands;
		for (int oi = 0; oi < operands.size(); oi++) {
			Operand op = operands.get(oi);
			int operandStartY = y;
			y += OPERAND_GUARD_H;

			IInteractionOperand operandModel = IModelElementFactory.instance().createInteractionOperand();
			operandModel.setName(op.guard == null ? "" : op.guard);
			if (op.guard != null && !op.guard.trim().isEmpty()) {
				IInteractionConstraint guard = IModelElementFactory.instance().createInteractionConstraint();
				guard.setName(op.guard);
				guard.setConstraint(op.guard);
				operandModel.setGuard(guard);
			}
			cf.addOperand(operandModel);

			y = renderItems(ctx, op.messages, y, operandModel);

			IInteractionOperandUIModel operandShape = (IInteractionOperandUIModel) ctx.dm.createDiagramElement(ctx.sequence,
					operandModel);
			int operandHeight = Math.max(y - operandStartY, OPERAND_GUARD_H);
			operandShape.setBounds(fx, operandStartY, fw, operandHeight);
			cfShape.addChild(operandShape);

			if (oi < operands.size() - 1) {
				y += OPERAND_DIVIDER_GAP;
			}
		}

		int fragEndY = y + FRAGMENT_BOTTOM_PAD;
		cfShape.setBounds(fx, fragStartY, fw, fragEndY - fragStartY);
		cfShape.resetCaption();

		return fragEndY + GAP_AFTER_FRAGMENT;
	}
}
