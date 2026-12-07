import { Parser } from "./lang/parser.ts"
import Environment, { createGlobalEnvironment } from "./runtime/environment.ts";
import { evaluate } from "./runtime/interpreter.ts"
import { NumericValue, makeBoolean, makeNull, makeNumber } from "./runtime/values.ts";

run();

async function run() {
  console.log("Nebulous Programming Language v0.1");

  const filePath = Deno.args[0] ?? "";

  if (filePath === "") { repl(); return; }

  const sourceCode = await Deno.readTextFile(filePath);

  const parser = new Parser();
  const program = parser.produceAST(sourceCode);
  const environment = createGlobalEnvironment();
  const result = evaluate(program, environment);

  console.log("Result from AST: ", result)
}

function repl() {
  const parser = new Parser();
  const environment = createGlobalEnvironment();

  while (true) {
    const input = prompt("> ");

    if (!input || input.includes("exit")) {
      Deno.exit(1);
    }

    const program = parser.produceAST(input!);

    const result = evaluate(program, environment);
  }
}

//repl();
