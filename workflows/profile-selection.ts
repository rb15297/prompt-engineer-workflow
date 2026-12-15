export type ResolvedProfile = "standard" | "enhanced";
export type Selection =
  | { kind: "selected"; profile: ResolvedProfile; reason: string }
  | { kind: "ask"; question: string };

// Recognize whole instructions. Unknown clauses, examples, negations and code
// are not evidence, even when they contain an otherwise decisive phrase.
const edit = /^(only )?(?:change|edit|update|rename|replace) (only )?(?:the |a )?(?:existing )?/;
const owner = /^(?:[a-z-]+|[a-z-]+ [a-z-]+)['’]s /;
const copyTarget = /^(?:(?:empty-state|page|button|dialog|section) )?(?:heading|label|title|placeholder|button text)(.*)$/;
const replacement = /^ from [\p{L}\p{N}-]+ to [\p{L}\p{N}-]+$/u;
const destination = /^ to [\p{L}\p{N}-]+$/u;
const preserve = /^(?:keep (?:the )?(?:body(?: and actions)?|actions|rest|everything else) unchanged|preserve (?:the )?(?:body(?: and actions)?|actions|rest|everything else))$/;
const assertion = /^update (?:its |the )?(?:existing )?(?:(?:text|heading|label|title) )?assertions?$/;
const testCommand = /^run (?:npm (?:run )?test|yarn test|pnpm test|the tests)$/;

function boundedEdit(command: string, rest: string[]): boolean {
  const match = edit.exec(command);
  if (!match || !rest.every(step => preserve.test(step) || assertion.test(step) || testCommand.test(step))) {
    return false;
  }
  const [, onlyBefore, onlyAfter] = match;
  const target = command.slice(match[0].length).replace(owner, "");
  const change = copyTarget.exec(target)?.[1];
  if (change === undefined) return false;
  if (replacement.test(change)) return true;
  if (change && !destination.test(change)) return false;
  return !!(onlyBefore || onlyAfter || rest.some(step => preserve.test(step)));
}

const paired = /^migrate (?:the |a |an )?(api|worker|frontend|backend|client|server|database) and (?:the |a |an )?(api|worker|frontend|backend|client|server|database)(?: together)?(?: with rollback tests)?$/;
const across = /^migrate (?:across |(?:authentication|data|storage|billing|users|payments) across )?(?:multiple|several|two|all) (?:systems|services|databases)(?: and databases)?$/;
const migrationStep = /^(?:preserve (?:old clients|backward compatibility)|add rollback tests)$/;

function coordinatedMigration(command: string, rest: string[]): boolean {
  const pair = paired.exec(command);
  return !!(pair && pair[1] !== pair[2] || across.test(command)) &&
    rest.every(step => migrationStep.test(step) || testCommand.test(step));
}

export function selectProfile(prompt: string): Selection {
  // Only replacement values are opaque. Leave all other quotes and code
  // delimiters in place so they cannot turn an example into an instruction.
  const request = prompt.trim().toLowerCase().replace(/\s+/g, " ")
    .replace(/\b(from|to) (?:"[^"]+"|'[^']+'|“[^”]+”|‘[^’]+’)/g, "$1 value")
    .replace(/^in [\w./-]+\.\w+,? /, "")
    .replace(/\.$/, "");
  const [command, ...rest] = request.split(/\. |,? and (?=update |run |add )/);
  if (boundedEdit(command, rest)) {
    return { kind: "selected", profile: "standard", reason: "The request limits the change to a specific text edit." };
  }
  if (coordinatedMigration(command, rest)) {
    return { kind: "selected", profile: "enhanced", reason: "The migration requires coordination across components or systems." };
  }
  return { kind: "ask", question: "Which profile should I use, Standard for bounded edits or Enhanced for extra verification?" };
}
