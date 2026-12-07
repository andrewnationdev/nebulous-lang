import { NumericValue, ObjectValue, RuntimeValue, StringValue, makeNull } from "./values.ts";
import {
  AssignmentExpression,
  BinaryExpr,
  CallExpression,
  ForStatement,
  FunctionDeclaration,
  Identifier,
  IfStatement,
  MemberExpression,
  NumericLiteral,
  ObjectLiteral,
  Program,
  Statement,
  StringLiteral,
  UpdateExpression,
  VariableDeclaration,
} from "../lang/ast.ts";
import Environment from "./environment.ts";
import {
  evaluate_for_statement,
  evaluate_function_declaration,
  evaluate_if_statement,
  evaluate_program,
  evaluate_variable_declaration,
} from "./eval/statements.ts";
import {
  evaluate_identifier,
  evaluate_binary_expression,
  evaluate_assignment,
  evaluate_object_expression,
  evaluate_call_expression,
  evaluate_update_expression,
} from "./eval/expressions.ts";

function evaluate_member_expression(expr: MemberExpression, environment: Environment): RuntimeValue {
  const target = evaluate(expr.object, environment);

  if (target.type !== "object") {
    throw `Cannot access property of non-object value (${target.type}).`;
  }

  const obj = target as ObjectValue;
  let propKey: string;

  if (!expr.computed) {
    if (expr.property.kind !== "Identifier") {
      throw `Non-computed member access requires an identifier property.`;
    }
    propKey = (expr.property as Identifier).symbol;
  } else {
    const propVal = evaluate(expr.property, environment);
    if (propVal.type === "string") {
      propKey = (propVal as StringValue).value;
    } else if (propVal.type === "number") {
      propKey = String((propVal as NumericValue).value);
    } else {
      throw `Computed property must evaluate to a string or number.`;
    }
  }

  return obj.properties.get(propKey) ?? makeNull();
}

export function evaluate(astNode: Statement, environment: Environment): RuntimeValue {
  switch (astNode.kind) {
    case "NumericLiteral":
      return {
        value: (astNode as NumericLiteral).value,
        type: "number",
      } as NumericValue;
    case "Identifier":
      return evaluate_identifier(astNode as Identifier, environment);
    case "BinaryExpr":
      return evaluate_binary_expression(astNode as BinaryExpr, environment);
    case "AssignmentExpression":
      return evaluate_assignment(astNode as AssignmentExpression, environment);
    case "CallExpression":
      return evaluate_call_expression(astNode as CallExpression, environment);
    case "ObjectLiteral":
      return evaluate_object_expression(astNode as ObjectLiteral, environment);
    case "MemberExpression":
      return evaluate_member_expression(astNode as MemberExpression, environment);
    case "Program":
      return evaluate_program(astNode as Program, environment);
    case "StringLiteral":
      return { type: "string", value: (astNode as StringLiteral).value } as StringValue;
    case "VariableDeclaration":
      return evaluate_variable_declaration(astNode as VariableDeclaration, environment);
    case "FunctionDeclaration":
      return evaluate_function_declaration(astNode as FunctionDeclaration, environment);
    case "IfStatement":
      return evaluate_if_statement(astNode as IfStatement, environment);
    case "ForStatement":
      return evaluate_for_statement(astNode as ForStatement, environment);
    case "UpdateExpression":
      return evaluate_update_expression(astNode as UpdateExpression, environment);
    default:
      console.error("This ASNT Node has not yet been setup for interpretation.", astNode);
      Deno.exit(0);
  }
}
