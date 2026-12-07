import { Statement } from "../lang/ast.ts";
import Environment from "./environment.ts";

export type ValueType = "null" |
  "number" |
  "boolean" |
  "object" |
  "string" |
  "native-function" |
  "function";

export interface RuntimeValue {
  type: ValueType;
}

export interface StringValue extends RuntimeValue {
  type: "string";
  value: string;
}

export interface NullValue extends RuntimeValue {
  type: "null";
  value: null;
}

export interface NumericValue extends RuntimeValue {
  type: "number";
  value: number;
}

export interface BooleanValue extends RuntimeValue {
  type: "boolean";
  value: boolean;
}

export function makeBoolean(b = true) {
  return {
    type: "boolean",
    value: b
  } as BooleanValue;
}

export function makeNumber(number = 0) {
  return { type: "number", value: number } as NumericValue;
}

export function makeNull() {
  return { type: "null", value: null } as NullValue;
}

export interface ObjectValue extends RuntimeValue {
  type: "object";
  properties: Map<string, RuntimeValue>;
}

export interface NativeFunctionValue extends RuntimeValue {
  type: "native-function";
  call: FunctionCall;
}

export type FunctionCall = (
  args: RuntimeValue[],
  environment: Environment
) => RuntimeValue;

export function makeNativeFunction(call: FunctionCall) {
  return {
    type: "native-function",
    call
    } as NativeFunctionValue
}

export interface FunctionValue extends RuntimeValue {
  type: "function";
  name: string;
  parameters: string[];
  declarationEnv: Environment;
  body: Statement[];
}

export function makeFunction(call: FunctionCall) {
  return {
    type: "function",
    call
    } as FunctionValue
}
