import { makeNativeFunction, makeNumber, RuntimeValue } from "./values.ts";
import { makeBoolean, makeNull } from "../runtime/values.ts";

export function createGlobalEnvironment() {
  const environment = new Environment();
  environment.declareVariable("true", makeBoolean(true), true);
  environment.declareVariable("false", makeBoolean(false), true);
  environment.declareVariable("null", makeNull(), true);

  //Funções nativas
  environment.declareVariable("print", makeNativeFunction((args, scope) => {
    console.log(...args);

    return makeNull();
  }), true);

  function timeFunction(_args: RuntimeValue, _env: Environment) {
    return makeNumber(Date.now());
  }

  environment.declareVariable("time", makeNativeFunction(timeFunction), true);

  return environment;
}

export default class Environment {
  private parent?: Environment;
  private variables: Map<string, RuntimeValue>;
  private constants: Set<string>;

  constructor(parentENV?: Environment) {
    this.parent = parentENV;
    this.variables = new Map();
    this.constants = new Set();
  }

  public declareVariable(identifier: string, value: RuntimeValue, constant: boolean): RuntimeValue {
    if (this.variables.has(identifier)) {
      throw `Cannot declare variable ${identifier} as it's already defined.`
    }

    this.variables.set(identifier, value);

    if (constant) this.constants.add(identifier);

    return value;
  }

  public assign(identifier: string, value: RuntimeValue): RuntimeValue {
    const environment = this.resolve(identifier);

    if (environment.constants.has(identifier)) {
      throw `Cannot reasing to variable ${identifier} as it was declared constant.`
    }

    environment.variables.set(identifier, value);

    return value;
  }

  public lookupVariable(identifier: string): RuntimeValue {
    const environment = this.resolve(identifier);

    return environment.variables.get(identifier) as RuntimeValue;
  }

  public resolve(identifier: string): Environment {
    if (this.variables.has(identifier))
      return this;

    if (this.parent == undefined)
      throw `Cannot resolve ${identifier} as it doesn't exist.`;

    return this.parent.resolve(identifier);
  }
}
