import "dotenv/config";
import { createFalClient } from "@fal-ai/client";

export const agent = createFalClient().agent;
