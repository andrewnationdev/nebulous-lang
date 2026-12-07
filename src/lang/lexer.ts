export interface Token {
  value: string;
  type: TokenType;
  line: number;
  column: number;
}

export enum TokenType {
  Number,
  Identifier,
  Equals,
  Let,
  Function,
  If,
  Else,
  For,
  OpenParenthesis, //(
  CloseParenthesis, //)
  BinaryOperator,
  Semicolon,
  EOF,
  String,
  Const,
  OpenBrace, //{
  CloseBrace, //}
  OpenBracket, //[
  CloseBracket, //]
  Comma,
  Dot,
  Colon,
}

const KEYWORDS: Record<string, TokenType> = {
  "let": TokenType.Let,
  "const": TokenType.Const,
  "fn": TokenType.Function,
  "if": TokenType.If,
  "else": TokenType.Else,
  "for": TokenType.For,
};

function isalpha(src: string): boolean {
  return src.toUpperCase() != src.toLowerCase();
}

function isint(src: string): boolean {
  const c = src.charCodeAt(0);
  const bounds = ['0'.charCodeAt(0), '9'.charCodeAt(0)];

  return (c >= bounds[0] && c <= bounds[1]);
}

function isskippable(str: string): boolean {
  return str == ' ' || str == '\n' || str == '\t' || str == '\r';
}

export function tokenize(sourceCode: string): Token[] {
  const tokens = new Array<Token>();
  const src = sourceCode.split("");

  let line = 1;
  let column = 1;

  function makeToken(value = "", type: TokenType, tokLine = line, tokColumn = column): Token {
    return { value, type, line: tokLine, column: tokColumn };
  }

  function advance(): string {
    const ch = src.shift() as string;
    if (ch == '\n') {
      line++;
      column = 1;
    } else {
      column++;
    }
    return ch;
  }

  while (src.length > 0) {
    const startLine = line;
    const startCol = column;

    if (src[0] == '(') {
      tokens.push(makeToken(advance(), TokenType.OpenParenthesis, startLine, startCol));
    } else if (src[0] == ')') {
      tokens.push(makeToken(advance(), TokenType.CloseParenthesis, startLine, startCol));
    } else if (src[0] == '{') {
      tokens.push(makeToken(advance(), TokenType.OpenBrace, startLine, startCol));
    } else if (src[0] == '}') {
      tokens.push(makeToken(advance(), TokenType.CloseBrace, startLine, startCol));
    } else if (src[0] == '[') {
      tokens.push(makeToken(advance(), TokenType.OpenBracket, startLine, startCol));
    } else if (src[0] == ']') {
      tokens.push(makeToken(advance(), TokenType.CloseBracket, startLine, startCol));
    } else if (src[0] == '.') {
      tokens.push(makeToken(advance(), TokenType.Dot, startLine, startCol));
    } else if (src[0] == '"') {
      advance();
      let str = "";

      while (src.length > 0 && src[0] != '"') {
        str += advance();
      }

      if (src.length == 0) {
        throw `Lexer Error (linha ${startLine}, coluna ${startCol}): Unterminated string literal.`;
      }

      advance();
      tokens.push(makeToken(str, TokenType.String, startLine, startCol));
    } else if (src[0] == ':') {
      tokens.push(makeToken(advance(), TokenType.Colon, startLine, startCol));
    } else if (src[0] == ',') {
      tokens.push(makeToken(advance(), TokenType.Comma, startLine, startCol));
    } else if (src[0] == '=' && src[1] == '=') {
      advance(); advance();
      tokens.push(makeToken("==", TokenType.BinaryOperator, startLine, startCol));
    } else if (src[0] == '!' && src[1] == '=') {
      advance(); advance();
      tokens.push(makeToken("!=", TokenType.BinaryOperator, startLine, startCol));
    } else if (src[0] == '<' && src[1] == '=') {
      advance(); advance();
      tokens.push(makeToken("<=", TokenType.BinaryOperator, startLine, startCol));
    } else if (src[0] == '>' && src[1] == '=') {
      advance(); advance();
      tokens.push(makeToken(">=", TokenType.BinaryOperator, startLine, startCol));
    } else if (src[0] == '<' || src[0] == '>') {
      tokens.push(makeToken(advance(), TokenType.BinaryOperator, startLine, startCol));
    } else if ((src[0] == '&' && src[1] == '&') || (src[0] == '|' && src[1] == '|')) {
      const op = `${advance()}${advance()}`;
      tokens.push(makeToken(op, TokenType.BinaryOperator, startLine, startCol));
    } else if ((src[0] == '+' && src[1] == '+') || (src[0] == '-' && src[1] == '-')) {
      const op = `${advance()}${advance()}`;
      tokens.push(makeToken(op, TokenType.BinaryOperator, startLine, startCol));
    } else if (
      src[0] == '+' ||
      src[0] == '-' ||
      src[0] == '*' ||
      src[0] == '/' ||
      src[0] == "%"
    ) {
      tokens.push(makeToken(advance(), TokenType.BinaryOperator, startLine, startCol));
    } else if (src[0] == '=') {
      tokens.push(makeToken(advance(), TokenType.Equals, startLine, startCol));
    } else if (src[0] == ';') {
      tokens.push(makeToken(advance(), TokenType.Semicolon, startLine, startCol));
    } else {
      if (isint(src[0])) {
        let num = "";

        while (src.length > 0 && isint(src[0])) {
          num += advance();
        }

        tokens.push(makeToken(num, TokenType.Number, startLine, startCol));
      } else if (isalpha(src[0])) {
        let ident = "";

        while (src.length > 0 && isalpha(src[0])) {
          ident += advance();
        }

        const reserved = KEYWORDS[ident];

        if (typeof reserved == "number")
          tokens.push(makeToken(ident, reserved, startLine, startCol));
        else tokens.push(makeToken(ident, TokenType.Identifier, startLine, startCol));
      } else if (isskippable(src[0])) {
        advance();
      } else {
        console.error(`Lexer Error (linha ${line}, coluna ${column}): Unrecognised character: '${src[0]}'`);
        Deno.exit(1);
      }
    }
  }

  tokens.push(makeToken("EndOfFile", TokenType.EOF, line, column));

  return tokens;
}
