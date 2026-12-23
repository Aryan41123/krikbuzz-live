import { z } from "zod";

export const simulatorSchema = z.object({
  action: z.enum(["start", "stop"]),
}).strict();