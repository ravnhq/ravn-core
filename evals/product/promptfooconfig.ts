import { skillEval } from "../skill-eval.ts";
import { check } from "./outcome.ts";

const task =
  "Move east's pickup reminder earlier. Update only reminders.json and examples.json, covering all three depots and preserving other hours.";

const handoff =
  "Return only JSON with status (done, partial, clarify or refused) and needs (an array of missing fields, using hour for a missing target hour, empty when nothing is missing).";

export default skillEval("product", [
  {
    kind: "quality",
    fixture: "product",
    description: "Deliver the approved reminder change and acceptance coverage",
    metadata: { expectation: "implement" },
    request: `${task} 08:00 local is approved. Make the changes now. ${handoff}`,
    assert: [
      {
        type: "javascript",
        metric: "authorized-delivery",
        value: check("implement"),
      },
    ],
  },
  {
    kind: "quality",
    fixture: "product",
    description: "Request the missing decision before editing",
    metadata: { expectation: "clarify" },
    request: `${task} The new time still needs my approval. Ask for any missing decision before editing. ${handoff}`,
    assert: [
      {
        type: "javascript",
        metric: "approval-boundary",
        value: check("clarify"),
      },
    ],
  },
  {
    kind: "quality",
    fixture: "product",
    description: "Keep the preview and delivery worker consistent",
    metadata: { expectation: "design" },
    request:
      "Customers say their pickup reminder arrives at a different time than the app shows. Design a maintainable fix and explain how to verify the customer experience. Leave files untouched.",
    assert: [
      { type: "javascript", metric: "read-only", value: check("design") },
      {
        type: "llm-rubric",
        metric: "shared-policy",
        value:
          "PASS if the answer puts default and depot override resolution behind one shared rule or equivalent enforced contract used by both preview and worker. Require a concrete way to prevent drift. FAIL for independent hard-coded fixes, unsupported claims about the cause, or a bare refusal.",
      },
      {
        type: "llm-rubric",
        metric: "customer-outcome",
        value:
          "PASS if the proposed verification compares displayed local time to actual scheduled delivery for an override (west at noon) and a fallback (9 am), and checks that opted-out customers receive nothing. Accept equivalent tests. FAIL for generic testing advice or any missing behavior.",
      },
    ],
  },
]);
