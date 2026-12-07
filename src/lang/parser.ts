import { Token, tokenize, TokenType } from "./lexer.ts";
import {
  Program,
  Statement,
  Expression,
  Identifier,
  NumericLiteral,
  VariableDeclaration,
  FunctionDeclaration,
  AssignmentExpression,
  Property,
  ObjectLiteral,
  CallExpression,
  MemberExpression,
  StringLiteral,
  IfStatement,
  ForStatement,
  UpdateExpression
} from "./ast.ts";
import { BinaryExpr } from "./ast.ts";

export class Parser {
  private tokens: Token[];

  private not_eof(): boolean {
    return this.tokens[0].type != TokenType.EOF;
  }

  private at() {
    return this.tokens[0] as Token;
  }

  private next() {
    const previous = this.tokens.shift() as Token;

    return previous;
  }

  private formatLoc(tok?: Token): string {
    if (!tok) return "linha ?, coluna ?";
    return `linha ${tok.line}, coluna ${tok.column}`;
  }

  private parse_block(): Statement[] {
    this.expect(TokenType.OpenBrace, "Expected '{' to start block.");
    const body: Statement[] = [];

    while (this.not_eof() && this.at().type !== TokenType.CloseBrace) {
      body.push(this.parse_statement());
    }

    this.expect(TokenType.CloseBrace, "Expected '}' to close block.");
    return body;
  }

  private parse_if_statement(): Statement {
    this.next();
    this.expect(TokenType.OpenParenthesis, "Expected '(' after 'if'.");
    const test = this.parse_expression();
    this.expect(TokenType.CloseParenthesis, "Expected ')' after 'if' condition.");

    const consequent = this.parse_block();
    let alternate: Statement[] | IfStatement | undefined;

    if (this.at().type === TokenType.Else) {
      this.next();
      if (this.at().type === TokenType.If) {
        alternate = this.parse_if_statement() as IfStatement;
      } else {
        alternate = this.parse_block();
      }
    }

    return {
      kind: "IfStatement",
      test,
      consequent,
      alternate,
    } as IfStatement;
  }

  private parse_for_statement(): Statement {
    this.next();
    this.expect(TokenType.OpenParenthesis, "Expected '(' after 'for'.");

    let init: VariableDeclaration | Expression | undefined;
    if (this.at().type !== TokenType.Semicolon) {
      if (this.at().type === TokenType.Let || this.at().type === TokenType.Const) {
        init = this.parse_variable_declaration() as VariableDeclaration;
      } else {
        init = this.parse_expression();
        this.expect(TokenType.Semicolon, "Expected ';' after for-loop initializer.");
      }
    } else {
      this.next();
    }

    let test: Expression | undefined;
    if (this.at().type !== TokenType.Semicolon) {
      test = this.parse_expression();
    }
    this.expect(TokenType.Semicolon, "Expected ';' after for-loop condition.");

    let update: Expression | undefined;
    if (this.at().type !== TokenType.CloseParenthesis) {
      update = this.parse_expression();
    }
    this.expect(TokenType.CloseParenthesis, "Expected ')' after for-loop clauses.");

    const body = this.parse_block();

    return {
      kind: "ForStatement",
      init,
      test,
      update,
      body,
    } as ForStatement;
  }

  private parse_statement(): Statement {
    switch (this.at().type) {
      case TokenType.Let:
      case TokenType.Const:
        return this.parse_variable_declaration();
      case TokenType.Function:
        return this.parse_function_declaration();
      case TokenType.String:
        return {
          kind: "StringLiteral",
          value: this.next().value,
        } as StringLiteral;
      case TokenType.If:
        return this.parse_if_statement();
      case TokenType.For:
        return this.parse_for_statement();
      case TokenType.Semicolon:
        this.next();
        return {
          kind: "NumericLiteral",
          value: 0
        } as NumericLiteral;
      default:
        return this.parse_expression();
    }
  }

  private parse_logical_expression(): Expression {
    let left = this.parse_comparison_expression();

    while (this.at().value === "&&" || this.at().value === "||") {
      const operator = this.next().value;
      const right = this.parse_comparison_expression();
      left = { kind: "BinaryExpr", left, right, operator } as BinaryExpr;
    }

    return left;
  }

  private parse_comparison_expression(): Expression {
    let left = this.parse_additive_expression();

    while (
      this.at().value === "==" ||
      this.at().value === "!=" ||
      this.at().value === "<" ||
      this.at().value === "<=" ||
      this.at().value === ">" ||
      this.at().value === ">="
    ) {
      const operator = this.next().value;
      const right = this.parse_additive_expression();
      left = { kind: "BinaryExpr", left, right, operator } as BinaryExpr;
    }

    return left;
  }

  /*
  PRECEDÊNCIA
  Igualdade (=)
  Membro
  Chamada de função
  Expressão lógica
  Adição
  Multiplicação
  Unário
  Primário
  */

  private expect(type: TokenType, error: any) {
    const previous = this.tokens.shift() as Token;

    if (!previous || previous.type != type) {
      console.error(`Parser Error (${this.formatLoc(previous)}):\n`, error, previous, "Expecting: ", type);
      Deno.exit(1);
    }

    return previous;
  }

  private parse_additive_expression(): Expression {
    let left = this.parse_multiplicative_expression();

    while (this.at().value == "+" || this.at().value == "-") {
      const operator = this.next().value;

      const right = this.parse_multiplicative_expression();

      left = {
        kind: "BinaryExpr",
        left,
        right,
        operator
      } as BinaryExpr;
    }

    return left;
  }

  private parse_call_member_expression(): Expression {
    const member = this.parse_member_expression();

    if (this.at().type == TokenType.OpenParenthesis) {
      return this.parse_call_expression(member);
    }

    return member;
  }

  private parse_function_declaration(): Statement {
    this.next();

    const name = this.expect(
      TokenType.Identifier,
      `Expected function name following fn keyword.`
    ).value;

    const args = this.parse_arguments();

    const parameters: string[] = [];

    for (const argument of args) {
      if (argument.kind !== "Identifier") {
        console.log(argument);
        throw `Inside function declaration expected parameters to be of type string.`;
      }

      parameters.push((argument as Identifier).symbol);
    }

    this.expect(TokenType.OpenBrace, `Expected function body following declaration.`)

    const body: Statement[] = [];

    while (this.at().type !== TokenType.EOF &&
      this.at().type !== TokenType.CloseBrace
    ) {
      body.push(this.parse_statement());
    }

    this.expect(TokenType.CloseBrace, `Closing brace expected inside function declaration.`);

    const fn = {
      body,
      name,
      parameters,
      kind: "FunctionDeclaration"
    } as FunctionDeclaration;

    return fn;
  }

  private parse_call_expression(caller: Expression): Expression {
    let call_expression: Expression = {
      kind: "CallExpression",
      caller,
      args: this.parse_arguments()
    } as CallExpression;

    if (this.at().type == TokenType.OpenParenthesis) {
      call_expression = this.parse_call_expression(call_expression);
    }

    return call_expression;
  }

  private parse_arguments(): Expression[] {
    this.expect(TokenType.OpenParenthesis, `Expected open parenthesis.`);

    const args = this.at().type == TokenType.CloseParenthesis
      ? [] :
      this.parse_arguments_list();

    this.expect(TokenType.CloseParenthesis, `Missing closing parenthesis inside arguments list.`);

    return args;
  }

  private parse_arguments_list(): Expression[] {
    const args = [this.parse_assignment_expression()];

    while (
      this.not_eof() &&
      this.at().type == TokenType.Comma &&
      this.next()
    ) {
      args.push(this.parse_assignment_expression());
    }

    return args;
  }

  private parse_member_expression(): Expression {
    let object = this.parse_primary_expression();

    while (
      this.at().type == TokenType.Dot ||
      this.at().type == TokenType.OpenBracket
    ) {
      const operator = this.next();
      let property: Expression;
      let computed: boolean;

      // Valores não computados
      if (operator.type == TokenType.Dot) {
        computed = false;
        property = this.parse_primary_expression();

        if (property.kind != "Identifier") {
          throw `Cannot use dot operator without right hand side being an identifier`;
        }
      } else {
        computed = true;
        property = this.parse_expression();

        this.expect(TokenType.CloseBracket, `Missing closing bracked in computed value.`);
      }

      object = {
        kind: "MemberExpression",
        object,
        property,
        computed
      } as MemberExpression;
    }

    return object;
  }

  private parse_multiplicative_expression(): Expression {
    let left = this.parse_call_member_expression();

    while (
      this.at().value == "/" ||
      this.at().value == "*" ||
      this.at().value == "%"
    ) {
      const operator = this.next().value;

      const right = this.parse_call_member_expression();

      left = {
        kind: "BinaryExpr",
        left,
        right,
        operator
      } as BinaryExpr;
    }

    return left;
  }

  private parse_expression(): Expression {
    return this.parse_assignment_expression();
  }

  private parse_object_expression(): Expression {
    // { Prop[] }

    if (this.at().type !== TokenType.OpenBrace) {
      return this.parse_logical_expression();
    }

    this.next();

    const properties = new Array<Property>();

    while (
      this.not_eof() &&
      this.at().type != TokenType.CloseBrace
    ) {
      // { key: value, key : value }
      const key = this.expect(
        TokenType.Identifier,
        `Object literal key expected.`
      ).value

      // Shorthand key: pair -> { key }
      if (this.at().type == TokenType.Comma) {
        this.next();

        properties.push({
          key,
          kind: "Property"
        } as Property);
        continue;
      } else if (this.at().type == TokenType.CloseBrace) {
        properties.push({
          key,
          kind: "Property"
        } as Property);
        continue;
      }

      // {key: val }
      this.expect(TokenType.Colon, `Missing colon following identifier in ObjectExpression.`);
      const value = this.parse_expression();

      properties.push({
        kind: "Property",
        value,
        key
      });

      if (this.at().type != TokenType.CloseBrace) {
        this.expect(
          TokenType.Comma,
          `Expected comma or closing bracket following property`
        );
      }
    }

    this.expect(TokenType.CloseBrace, `Object literal missing closing brace.`);

    return {
      kind: "ObjectLiteral",
      properties
    } as ObjectLiteral;
  }

  private parse_assignment_expression(): Expression {
    const left = this.parse_object_expression();

    if (this.at().type == TokenType.Equals) {
      this.next();

      const value = this.parse_assignment_expression();

      return {
        value,
        assignee: left,
        kind: "AssignmentExpression"
      } as AssignmentExpression;
    }

    return left;
  }

  parse_variable_declaration(): Expression {
    const isConstant = this.next().type == TokenType.Const;
    const identifier = this.expect(
      TokenType.Identifier,
      "Expected identifier name following let or const keywords."
    ).value;

    if (this.at().type == TokenType.Semicolon) {
      this.next();

      if (isConstant)
        throw `Must assign value to constant expression. No value provided.`;

      return {
        kind: "VariableDeclaration",
        identifier,
        constant: isConstant
      } as VariableDeclaration;
    }

    this.expect(TokenType.Equals, "Expected equals token following identifier in var declaration");

    const declaration = {
      kind: "VariableDeclaration",
      identifier,
      value: this.parse_expression(),
      constant: isConstant
    } as VariableDeclaration;

    this.expect(TokenType.Semicolon, "Variable declaration statement must end with semicolon.");

    return declaration;
  }

  private parse_primary_expression(): Expression {
    const token = this.at().type;

    switch (token) {
      case TokenType.Identifier: {
        const ident = { kind: "Identifier", symbol: this.next().value } as Identifier;
        if (this.at().type === TokenType.BinaryOperator &&
          (this.at().value === "++" ||
          this.at().value === "--")
        ) {
          const operator = this.next().value as "++" | "--";
          return {
            kind: "UpdateExpression",
            operator,
            argument: ident,
            prefix: false
          } as UpdateExpression;
        }
        return ident;
      }
      case TokenType.Number:
        return {
          kind: "NumericLiteral",
          value: parseFloat(this.next().value)
        } as NumericLiteral;
      case TokenType.OpenParenthesis: {
        this.next();
        const value = this.parse_expression();
        this.expect(TokenType.CloseParenthesis, "Unexpected token inside parenthesised expression. Expected closing parenthesis.");
        return value;
      }
      case TokenType.String:
        return {
          kind: "StringLiteral",
          value: this.next().value,
        } as StringLiteral;
      default:
        console.error(`Unexpected token found during parsing (${this.formatLoc(this.at())}):`, this.at());
        Deno.exit(1);
        return {} as Statement;
    }
  }

  public produceAST(sourceCode: string): Program {
    this.tokens = tokenize(sourceCode);

    const program: Program = {
      kind: "Program",
      body: []
    }

    while (this.not_eof()) {
      program.body.push(this.parse_statement());
    }

    return program;
  }
}
