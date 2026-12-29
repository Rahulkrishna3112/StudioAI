import { Router } from "express";
import { randomUUID } from "crypto";
import { agent } from "./agentClient";

const router = Router();

// Start a new Agent task
router.post("/run", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: "A valid prompt is required.",
      });
    }

    const response = await agent.run({
      input: prompt.trim(),
    });

    res.json({
      success: true,
      responseId: response.id,
      status: response.status,
      phase: response.fal?.phase,
      message: response.output_text,
      pendingInputs: response.pending_inputs,
      artifacts: response.artifacts,
      error: response.error,
    });
  } catch (error) {
    console.error("Agent execution failed:", error);

    res.status(500).json({
      success: false,
      error: "Agent execution failed.",
    });
  }
});

// Approve or reject a pending Agent action
router.post("/answer", async (req, res) => {
  try {
    const {
      responseId,
      inputRequestId,
      decision,
      idempotencyKey,
    } = req.body;

    if (
      !responseId ||
      !inputRequestId ||
      !["approve", "reject"].includes(decision)
    ) {
      return res.status(400).json({
        success: false,
        error: "Valid response ID, input request ID and decision are required.",
      });
    }

    const approvalResult = await agent.responses.answer(
      responseId,
      {
        input_request_id: inputRequestId,
        answer: {
          kind: "approval",
          decision,
        },
      },
      {
        idempotencyKey: idempotencyKey || randomUUID(),
      }
    );

    // Rejection does not require waiting for generation.
    if (decision === "reject") {
      return res.json({
        success: true,
        message: "Agent action rejected.",
        response: approvalResult,
      });
    }

    // Resume the same Agent response after approval.
    const result = await agent.responses.wait(responseId);

    res.json({
      success: true,
      responseId: result.id,
      status: result.status,
      phase: result.fal?.phase,
      message: result.output_text,
      pendingInputs: result.pending_inputs,
      artifacts: result.artifacts,
      error: result.error,
    });
  } catch (error) {
    console.error("Agent approval failed:", error);

    res.status(500).json({
      success: false,
      error: "Unable to process Agent approval.",
    });
  }
});

export default router;
