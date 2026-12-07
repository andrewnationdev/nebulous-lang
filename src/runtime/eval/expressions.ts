import { FunctionValue, NativeFunctionValue, NumericValue, ObjectValue, RuntimeValue, makeNull } from "../values.ts"
import { AssignmentExpression, BinaryExpr, CallExpression, FunctionDeclaration, Identifier,ObjectLiteral,UpdateExpression,VariableDeclaration } from "../../lang/ast.ts"
import Environment from "../environment.ts";
import { evaluate } from "../interpreter.ts";

export function evaluate_numeric_binary_expression(left: NumericValue, right: NumericValue, operator: string): NumericValue {
  let result: number;

  if (operator == "+") {
    result = left.value + right.value;
  } else if (operator == "-") {
    result = left.value - right.value;
  } else if (operator == "*") {
    result = left.value * right.value;
  } else if (operator == "/") {
    //TODO: Division by zero
    result = left.value / right.value;
  } else result = left.value % right.value;

  return {
    value: result,
    type: "number"
  };
}

export function evaluate_assignment(node: AssignmentExpression, environment: Environment): RuntimeValue {
  if (node.assignee.kind !== "Identifier") {
    throw `Invalid left side inside assignment expression ${JSON.stringify(node.assignee)}`;
  }

  const identifier = (node.assignee as Identifier).symbol;

  return environment.assign(identifier, evaluate(node.value, environment));
}

export function evaluate_identifier(identifier: Identifier, environment: Environment): RuntimeValue {
  const value = environment.lookupVariable(identifier.symbol);

  return value;
}

export function evaluate_object_expression(object: ObjectLiteral, environment: Environment): RuntimeValue {
  const obj = { type: "object", properties: new Map() } as ObjectValue;

  for (const { key, value } of object.properties) {
    //key: pair
    const runtimeValue = (value == undefined) ?
      environment.lookupVariable(key) :
      evaluate(value, environment);

    obj.properties.set(key, runtimeValue);
  }

  return obj;
}

export function evaluate_call_expression(
  expression: CallExpression,
  environment: Environment
): RuntimeValue {
  const args = expression.args.map((arg) =>
    evaluate(arg, environment
    ));

  const fn = evaluate(expression.caller, environment);

  if (fn.type == "native-function") {
    let result = (fn as NativeFunctionValue).call(args, environment);

    return result;
  }

  if (fn.type == "function") {
    const func = fn as FunctionValue;
    const scope = new Environment(func.declarationEnv);

    //Criar variáveis para a lista de parâmetros
    for (let i = 0; i < func.parameters.length; i++){
      //TODO: Checagem
      const varname = func.parameters[i];
      scope.declareVariable(varname, args[i], false);
    }

    let result: RuntimeValue = makeNull();

    //Avaliar o corpo da função linha a linha
    for (const statement of func.body) {
      result = evaluate(statement, scope);
    }

    return result;
  }

   throw `Cannot call value that is not a function: ` + JSON.stringify(fn);
}

function isTruthy(val: RuntimeValue): boolean {
  if (val.type === "null") return false;
  if (val.type === "boolean") return Boolean((val as { value: boolean }).value);
  if (val.type === "number") return (val as NumericValue).value !== 0;
  if (val.type === "string") return (val as { value: string }).value.length > 0;
  return true;
}

export function evaluate_binary_expression(binaryOperation: BinaryExpr, environment: Environment): RuntimeValue {
  if (binaryOperation.operator === "&&") {
    const left = evaluate(binaryOperation.left, environment);
    return isTruthy(left) ? evaluate(binaryOperation.right, environment) : left;
  }
  if (binaryOperation.operator === "||") {
    const left = evaluate(binaryOperation.left, environment);
    return isTruthy(left) ? left : evaluate(binaryOperation.right, environment);
  }

  const leftHandSide = evaluate(binaryOperation.left, environment);
  const rightHandSide = evaluate(binaryOperation.right, environment);

  if (leftHandSide.type == "number" && rightHandSide.type == "number") {
    const l = (leftHandSide as NumericValue).value;
    const r = (rightHandSide as NumericValue).value;

    switch (binaryOperation.operator) {
      case "<": return { type: "boolean", value: l < r } as RuntimeValue;
      case "<=": return { type: "boolean", value: l <= r } as RuntimeValue;
      case ">": return { type: "boolean", value: l > r } as RuntimeValue;
      case ">=": return { type: "boolean", value: l >= r } as RuntimeValue;
      case "==": return { type: "boolean", value: l === r } as RuntimeValue;
      case "!=": return { type: "boolean", value: l !== r } as RuntimeValue;
      default:
        return evaluate_numeric_binary_expression(leftHandSide as NumericValue, rightHandSide as NumericValue, binaryOperation.operator);
    }
  }

  if (binaryOperation.operator === "==") {
    return { type: "boolean", value: (leftHandSide as { value: unknown }).value === (rightHandSide as { value: unknown }).value } as RuntimeValue;
  }
  if (binaryOperation.operator === "!=") {
    return { type: "boolean", value: (leftHandSide as { value: unknown }).value !== (rightHandSide as { value: unknown }).value } as RuntimeValue;
  }

  return makeNull();
}

export function evaluate_update_expression(expr: UpdateExpression, environment: Environment): RuntimeValue {
  const current = environment.lookupVariable(expr.argument.symbol);
  if (current.type !== "number") {
    throw `Cannot apply ${expr.operator} to non-number.`;
  }

  const oldVal = (current as NumericValue).value;
  const newVal = expr.operator === "++" ? oldVal + 1 : oldVal - 1;
  environment.assign(expr.argument.symbol, { type: "number", value: newVal } as NumericValue);

  return { type: "number", value: expr.prefix ? newVal : oldVal } as NumericValue;
}
