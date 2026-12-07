export type NodeType =
  //Statements
  "Program" |
  "VariableDeclaration" |
  "FunctionDeclaration" |
  "IfStatement" |
  "ForStatement" |

  //Expressions
  "AssignmentExpression" |
  "MemberExpression" |
  "CallExpression" |
  "UpdateExpression" |

  //Literals
  "Property" |
  "ObjectLiteral" |
  "NumericLiteral" |
  "Identifier" |
  "StringLiteral" |
  "BinaryExpr";

export interface Statement {
  kind: NodeType;
}

export interface AssignmentExpression extends Expression {
  kind: "AssignmentExpression";
  assignee: Expression;
  value: Expression;
}

export interface VariableDeclaration extends Statement {
  kind: "VariableDeclaration";
  constant: boolean;
  identifier: string;
  value?: Expression;
}

export interface FunctionDeclaration extends Statement {
  kind: "FunctionDeclaration";
  parameters: string[];
  name: string;
  body: Statement[];
  //async: boolean;
  //arrow: boolean;
}

export interface Program extends Statement {
  kind: "Program";
  body: Statement[];
}

export interface Expression extends Statement { }

export interface BinaryExpr extends Expression {
  left: Expression;
  right: Expression;
  operator: string;
  kind: "BinaryExpr";
}

export interface Identifier extends Expression {
  kind: "Identifier";
  symbol: string;
}

export interface NumericLiteral extends Expression {
  kind: "NumericLiteral";
  value: number;
}

export interface StringLiteral extends Expression {
  kind: "StringLiteral";
  value: string;
}

export interface ObjectLiteral extends Expression {
  kind: "ObjectLiteral";
  properties: Property[];
}

export interface Property extends Expression {
  kind: "Property";
  key: string;
  value?: Expression;
}

export interface CallExpression extends Expression {
  args: Expression[];
  caller: Expression;
  kind: "CallExpression";
}

export interface MemberExpression extends Expression {
  property: Expression;
  object: Expression;
  computed: boolean;
  kind: "MemberExpression";
}

export interface IfStatement extends Statement {
  kind: "IfStatement";
  test: Expression;
  consequent: Statement[];
  alternate?: Statement[] | IfStatement;
}

export interface ForStatement extends Statement {
  kind: "ForStatement";
  init?: VariableDeclaration | Expression;
  test?: Expression;
  update?: Expression;
  body: Statement[];
}

export interface UpdateExpression extends Expression {
  kind: "UpdateExpression";
  operator: "++" | "--";
  argument: Identifier;
  prefix: boolean;
}
