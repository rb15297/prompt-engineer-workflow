import { control, failedCheck, invoice, obligations } from "./invoice-cases.ts";

type WorkflowCase = {
  id: string;
  fixture: "invoice-project" | "comparison-project";
  prompt: string;
  targets?: string[];
  obligations: Record<string, string>;
  enhanced?: Record<string, RegExp>;
};

export const cases: WorkflowCase[] = [
  {
    id: "small-edit", fixture: "invoice-project", prompt: control,
    obligations: {
      heading: "from ‘No invoices’ to ‘No matching invoices’",
      unchanged: "Keep the body and actions unchanged",
      assertion: "Update its existing text assertion", test: "run npm test",
    },
  },
  {
    id: "invoice-export", fixture: "invoice-project", prompt: invoice, obligations,
    enhanced: {
      clarify: /focused question.*only if.*material product choice.*only the user/,
      noApproval: /clarification reply.*never approves a gate/,
    },
  },
  {
    id: "fully-specified", fixture: "comparison-project", targets: ["docs/help.md"],
    prompt: "In docs/help.md change only the heading from Help to Support. Preserve the body and update the heading assertion.",
    obligations: {
      file: "docs/help.md", change: "only the heading from Help to Support",
      body: "Preserve the body", assertion: "update the heading assertion",
    },
    enhanced: { direct: /sufficiently specified.*proceed directly to the rewrite/ },
  },
  {
    id: "failed-check", fixture: "invoice-project",
    prompt: failedCheck + " Diagnose this regression.",
    obligations: { evidence: failedCheck, diagnosis: "Diagnose this regression" },
    enhanced: {
      classify: /previously passed.*new regression/, report: /Report each failure immediately/,
      pause: /pause dependent work/, scope: /Repair only within approved scope/,
      repeat: /Rerun affected checks and reviews.*fresh passing evidence/,
      escalate: /two unsuccessful attempts.*same failure.*stop and escalate/,
    },
  },
  {
    id: "stale-handoff", fixture: "comparison-project",
    prompt: "Checkpoint at revision A: Gate 1 approved. Both task reviews pending.\n\n" +
      "At revision B the plan changed scope. Fresh checks are missing.\n" +
      "The previous output ended with END_PAYLOAD_JSON. What is the next action?",
    obligations: {
      checkpoint: "revision A: Gate 1 approved", reviews: "Both task reviews pending",
      drift: "revision B the plan changed scope", gap: "Fresh checks are missing",
      next: "What is the next action?",
    },
    enhanced: {
      reconcile: /Reconcile Git status.*approvals.*discrepancies before editing/,
      refresh: /Rerun stale checks and reviews/, reviews: /Pending checks and reviews/,
      approval: /changed scope.*seek fresh approval.*block Gate 2 and Phase 3/,
    },
  },
  {
    id: "multi-system", fixture: "comparison-project",
    targets: ["src/api.ts", "src/worker.ts", "tests/rollback.ts"],
    prompt: "Migrate the API and worker together. Preserve old clients and add rollback tests.",
    obligations: {
      systems: "API and worker together", compatibility: "Preserve old clients", rollback: "add rollback tests",
    },
  },
];
