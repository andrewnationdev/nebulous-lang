import { FunctionValue, RuntimeValue, makeNull } from "../values.ts"
import { ForStatement, FunctionDeclaration, IfStatement, Program, Statement, VariableDeclaration } from "../../lang/ast.ts"
import Environment from "../environment.ts";
import { evaluate } from "../interpreter.ts";

export function evaluate_variable_declaration(statement: VariableDeclaration, environment: Environment): RuntimeValue {
  const value = statement.value
    ? evaluate(statement.value, environment)
    : makeNull();

  console.log("declarando:", statement.identifier, value);

  return environment.declareVariable(statement.identifier, value, statement.constant);
}

export function evaluate_function_declaration(declaration: FunctionDeclaration, environment: Environment): RuntimeValue {
  const fn = {
    type: "function",
    name: declaration.name,
    parameters: declaration.parameters,
    declarationEnv: environment,
    body: declaration.body,
  } as FunctionValue;

  return environment.declareVariable(declaration.name, fn, true);
}

export function evaluate_program(program: Program, environment: Environment): RuntimeValue {
  let lastEvaluated: RuntimeValue = makeNull();

  for (const statement of program.body) {
    lastEvaluated = evaluate(statement, environment);
  }

  return lastEvaluated;
}

export function evaluate_if_statement(stmt: IfStatement, environment: Environment): RuntimeValue {
  const condition = evaluate(stmt.test, environment);
  const truthy = condition.type !== "null" &&
    !(condition.type === "boolean" && !(condition as { value: boolean }).value) &&
    !(condition.type === "number" && (condition as { value: number }).value === 0);

  let result: RuntimeValue = makeNull();

  if (truthy) {
    const scope = new Environment(environment);
    for (const s of stmt.consequent) {
      result = evaluate(s, scope);
    }
  } else if (stmt.alternate) {
    if ("kind" in stmt.alternate && stmt.alternate.kind === "IfStatement") {
      result = evaluate_if_statement(stmt.alternate, environment);
    } else {
      const scope = new Environment(environment);
      for (const s of stmt.alternate as Statement[]) {
        result = evaluate(s, scope);
      }
    }
  }

  return result;
}

export function evaluate_for_statement(stmt: ForStatement, environment: Environment): RuntimeValue {
  const loopEnv = new Environment(environment);
  let result: RuntimeValue = makeNull();

  if (stmt.init) {
    evaluate(stmt.init, loopEnv);
  }

  while (true) {
    if (stmt.test) {
      const cond = evaluate(stmt.test, loopEnv);
      const isFalse = cond.type === "null" ||
        (cond.type === "boolean" && !(cond as { value: boolean }).value) ||
        (cond.type === "number" && (cond as { value: number }).value === 0);
      if (isFalse) break;
    }

    const bodyScope = new Environment(loopEnv);
    for (const s of stmt.body) {
      result = evaluate(s, bodyScope);
    }

    if (stmt.update) {
      evaluate(stmt.update, loopEnv);
    }
  }

  return result;
}
