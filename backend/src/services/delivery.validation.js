
import { z } from "zod";

export const deliverySchema = z
  .object({
    batterRuns: z.number().int().min(0).default(0),
    extraType: z
      .enum(["none", "wide", "noBall", "bye", "legBye"])
      .default("none"),
    extraRuns: z.number().int().min(0).default(0),
    isWicket: z.boolean().default(false),
    wicketType: z.string().trim().min(1).optional().nullable(),
    dismissedBatter: z.string().trim().optional().nullable(),
    batsman: z.string().trim().min(1).default("Batter"),
    bowler: z.string().trim().min(1).default("Bowler"),
  })
  .superRefine((data, ctx) => {
    if (
      ["wide", "noBall"].includes(data.extraType) &&
      data.extraRuns < 1
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["extraRuns"],
        message: "Wide and no-ball require at least one penalty run",
      });
    }

    if (
      ["wide", "bye", "legBye"].includes(data.extraType) &&
      data.batterRuns !== 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["batterRuns"],
        message: "This extra type cannot include batter runs",
      });
    }

    if (
      data.extraType === "none" &&
      data.extraRuns !== 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["extraRuns"],
        message: "Extra runs require an extra type",
      });
    }

    if (data.isWicket && !data.wicketType) {
      ctx.addIssue({
        code: "custom",
        path: ["wicketType"],
        message: "Wicket type is required",
      });
    }
  });
