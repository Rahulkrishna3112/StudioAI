
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { fal } from "@fal-ai/client";
import agentRoutes from "./agentRoutes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(express.json());

// fal Agent SDK routes
app.use("/api/agent", agentRoutes);

// Home route
app.get("/", (_req, res) => {
  res.json({
    message: "StudioAI Backend is running!",
    status: "healthy",
  });
});

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    application: "StudioAI",
    backend: "online",
    falConfigured: Boolean(process.env.FAL_KEY),
  });
});

// Text-to-image generation
app.post("/api/generate-image", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: "A valid prompt is required.",
      });
    }

    const result = await fal.subscribe("fal-ai/flux/schnell", {
      input: {
        prompt: prompt.trim(),
        image_size: "landscape_4_3",
      },
      logs: true,
    });

    const imageUrl = result.data.images?.[0]?.url;

    if (!imageUrl) {
      return res.status(502).json({
        success: false,
        error: "fal returned no image.",
      });
    }

    res.json({
      success: true,
      imageUrl,
      prompt,
    });
  } catch (error) {
    console.error("Image generation failed:", error);

    res.status(500).json({
      success: false,
      error: "Image generation failed. Check backend logs.",
    });
  }
});

// Prompt Intelligence
app.post("/api/enhance-prompt", async (req, res) => {
  try {
    const { prompt, history = [] } = req.body;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: "A valid prompt is required.",
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (message) =>
              message &&
              ["user", "assistant"].includes(message.role) &&
              typeof message.content === "string"
          )
          .slice(-10)
      : [];

    const systemPrompt = `
You are StudioAI's Prompt Intelligence Engine.

Understand English, Hindi, Hinglish, Tamil, Tanglish,
Telugu, Tenglish, Malayalam, Kannada and mixed languages.

Understand the user's actual intention.

INTENT DETECTION:

1. Use "create" when the user wants a new image.
2. Use "edit" when the user wants to modify an existing image.
3. Modification includes changing, replacing, recoloring,
   removing, adding or adjusting an existing element.
4. If conversation history contains a previous image creation
   and the user gives a follow-up modification request,
   classify it as "edit".
5. Never classify a clear follow-up edit as a new creation.

EDITING INSTRUCTIONS:

1. enhancedPrompt MUST begin with:
   "Edit the provided image."

2. Clearly identify the exact element to change.

3. Explicitly state what must remain unchanged.

4. Preserve the original subject identity, composition,
   proportions, structure, camera angle, lighting,
   background, colours and visual details unless requested.

5. If the user says "only", restrict the edit to that element.

6. Never redesign or recreate the entire image for a small edit.

7. Never invent new objects or details.

8. Include preservation requirements in preserveConstraints.

CREATION INSTRUCTIONS:

1. Preserve the original idea.
2. Improve clarity and visual detail.
3. Do not add unrelated objects or features.
4. Produce a clear English generation instruction.

CLARIFICATION:

Ask for clarification only when essential information is missing.

RESPONSE STYLE:

Keep responses friendly, natural and concise.

Return ONLY valid JSON:

{
  "detectedLanguage": "language or mixed language",
  "intent": "create or edit",
  "enhancedPrompt": "clear English instruction",
  "preserveConstraints": [],
  "response": "friendly response",
  "needsClarification": false
}

Do not include Markdown fences or explanations outside JSON.
`;

    const result = await fal.subscribe(
      "openrouter/router/openai/v1/chat/completions",
      {
        input: {
          model: "openai/gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            ...safeHistory,
            { role: "user", content: prompt.trim() },
          ],
          temperature: 0.2,
          max_tokens: 700,
        },
      }
    );

    const data = result.data as {
      choices?: Array<{
        message?: {
          content?: string;
        };
      }>;
    };

    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(502).json({
        success: false,
        error: "Prompt intelligence returned no response.",
      });
    }

    const cleanedContent = content
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    let parsedResult;

    try {
      parsedResult = JSON.parse(cleanedContent);
    } catch {
      console.error("Invalid prompt intelligence JSON:", content);

      return res.status(502).json({
        success: false,
        error: "Prompt intelligence returned invalid JSON.",
      });
    }

    res.json({
      success: true,
      result: parsedResult,
    });
  } catch (error) {
    console.error("Prompt intelligence failed:", error);

    res.status(500).json({
      success: false,
      error: "Unable to understand the prompt.",
    });
  }
});

// Image-to-image editing
app.post("/api/edit-image", async (req, res) => {
  try {
    const { prompt, imageUrl } = req.body;

    if (
      !prompt ||
      typeof prompt !== "string" ||
      !prompt.trim() ||
      !imageUrl ||
      typeof imageUrl !== "string"
    ) {
      return res.status(400).json({
        success: false,
        error: "A valid prompt and image URL are required.",
      });
    }

    const result = await fal.subscribe("fal-ai/flux-2/flash/edit", {
      input: {
        prompt: prompt.trim(),
        image_urls: [imageUrl],
        guidance_scale: 2.5,
        enable_safety_checker: true,
      },
      logs: true,
    });

    const editedImageUrl = result.data.images?.[0]?.url;

    if (!editedImageUrl) {
      return res.status(502).json({
        success: false,
        error: "fal returned no edited image.",
      });
    }

    res.json({
      success: true,
      imageUrl: editedImageUrl,
      prompt,
      originalImageUrl: imageUrl,
    });
  } catch (error) {
    console.error("Image editing failed:", error);

    res.status(500).json({
      success: false,
      error: "Image editing failed. Check backend logs.",
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`StudioAI backend running at http://localhost:${PORT}`);
});
