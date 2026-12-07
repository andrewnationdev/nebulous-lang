# INTRODUÇÃO

Nebulous é uma linguagem de programação de script baseada em JavaScript e escrita em TypeScript.

# EXECUTAR
`deno run -A nebli.ts`

Para abrir um arquivo, use: `deno run -A nebli.ts [nome_do_arquivo]`

# CÓDIGO DE EXEMPLO

```ts
fn soma(x, y) {
    x + y
}

print(soma(10, 5))
```

# FUNÇÕES NATIVAS

- `print(args)`: escreve na tela o conteúdo de uma string, variável ou função.
- `time()`: obtém a data e hora atuais em milissegundos.

# DECLARAÇÃO DE VARIÁVEIS

```ts
let x = 16;
let y = soma(x, 13);
const bar = 7;
```

# BLOCOS IF E ELSE

```ts
if (x > 10) {
    print("X é maior que 10")
}
```

# BLOCOS FOR

```ts
for (let i = 0; i < limite; i++) {
  contador = contador + i
  print(i)
}
```

# INSTALAR DENO

```bash
curl -fsSL https://deno.land/install.sh | sh
```

# EXEMPLO

```ts
let contador = 0;
const limite = 5;
let x = 15;
let y = 10;

let somaBasica = x + y;
let resto = x % 4;
let mensagem = "Nebulous test";
print(mensagem)
print(somaBasica)
print(resto)

if (x > 10 && y == 10) {
  print("Condicao verdadeira no if");
} else if (x == 10 || y > 20) {
  print("Caiu no else if")
} else {
  print("Caiu no else")
}

for (let i = 0; i < limite; i++) {
  contador = contador + i
  print(i)
}

print("Soma acumulada no for:")
print(contador)
```
