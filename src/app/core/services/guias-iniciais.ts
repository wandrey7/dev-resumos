import { Conteudo, ExemploCodigo, Tecnologia } from '../models/models';

interface AssuntoInicial {
  slug: string;
  titulo: string;
  texto: string;
  ordem: number;
  exemplos: { titulo: string; codigo: string; explicacao?: string }[];
}

interface GuiaInicial {
  tecnologiaId: string;
  linguagem: string;
  assuntos: AssuntoInicial[];
}

export const novasTecnologiasIniciais: Tecnologia[] = [
  { id: 't-typescript', nome: 'TypeScript', slug: 'typescript', descricao: 'JavaScript com verificação estática de tipos.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
  { id: 't-c', nome: 'C', slug: 'c', descricao: 'Linguagem compilada de propósito geral.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
  { id: 't-cpp', nome: 'C++', slug: 'cpp', descricao: 'Linguagem compilada com recursos de programação orientada a objetos e genérica.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
  { id: 't-csharp', nome: 'C#', slug: 'csharp', descricao: 'Linguagem da plataforma .NET.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
  { id: 't-go', nome: 'Go', slug: 'go', descricao: 'Linguagem compilada voltada à simplicidade e à concorrência.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
  { id: 't-php', nome: 'PHP', slug: 'php', descricao: 'Linguagem usada especialmente no desenvolvimento web no servidor.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
  { id: 't-ruby', nome: 'Ruby', slug: 'ruby', descricao: 'Linguagem dinâmica com foco em simplicidade e expressividade.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
  { id: 't-kotlin', nome: 'Kotlin', slug: 'kotlin', descricao: 'Linguagem concisa que pode ser executada na JVM.', categoriaId: 'c-linguagens', categoriaNome: 'Linguagens', popular: false, recente: true },
];

const guias: GuiaInicial[] = [
  {
    tecnologiaId: 't-java', linguagem: 'java', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Classe e método principal', ordem: -20,
        texto: 'Em Java, o código fica em classes. Para iniciar um programa, declare uma classe e o método public static void main(String[] args). O nome do arquivo deve corresponder ao da classe pública.',
        exemplos: [{
          titulo: 'Primeira classe',
          codigo: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Olá, mundo!");\n    }\n}',
          explicacao: 'Salve como Main.java; compile com javac Main.java e execute com java Main.',
        }],
      },
      {
        slug: 'variaveis-e-metodos', titulo: 'Variáveis e métodos', ordem: -10,
        texto: 'Declare variáveis com um tipo e um nome. Métodos agrupam instruções e podem receber parâmetros e retornar valores.',
        exemplos: [{
          titulo: 'Declarando variáveis e um método',
          codigo: 'public class Main {\n    static int somar(int a, int b) {\n        return a + b;\n    }\n\n    public static void main(String[] args) {\n        int idade = 20;\n        String nome = "Ana";\n        System.out.println(nome + ": " + somar(idade, 1));\n    }\n}',
        }],
      },
    ],
  },
  {
    tecnologiaId: 't-js', linguagem: 'javascript', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Primeiro programa', ordem: -20,
        texto: 'JavaScript pode ser executado no navegador ou no Node.js. Instruções são executadas em sequência; blocos usam chaves.',
        exemplos: [{
          titulo: 'Exibindo uma mensagem',
          codigo: 'const mensagem = "Olá, mundo!";\nconsole.log(mensagem);',
          explicacao: 'No Node.js, salve como inicio.js e execute node inicio.js. No navegador, use o console das ferramentas de desenvolvimento.',
        }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: -10,
        texto: 'Use const para uma referência que não será reatribuída e let quando precisar reatribuir. Uma condição if executa um bloco quando a expressão é verdadeira.',
        exemplos: [{ titulo: 'Usando let e if', codigo: 'let idade = 20;\nif (idade >= 18) {\n  console.log("Maior de idade");\n}' }],
      },
    ],
  },
  {
    tecnologiaId: 't-python', linguagem: 'python', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Primeiro programa', ordem: -20,
        texto: 'Em Python, a indentação define os blocos de código. Um arquivo .py pode ser executado pelo interpretador.',
        exemplos: [{
          titulo: 'Exibindo uma mensagem',
          codigo: 'def main():\n    print("Olá, mundo!")\n\nif __name__ == "__main__":\n    main()',
          explicacao: 'Salve como inicio.py e execute python inicio.py.',
        }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: -10,
        texto: 'Variáveis recebem valores por atribuição, sem declaração obrigatória de tipo. O bloco de if é indicado por dois-pontos e indentação.',
        exemplos: [{ titulo: 'Atribuição e if', codigo: 'nome = "Ana"\nidade = 20\nif idade >= 18:\n    print(f"{nome} é maior de idade")' }],
      },
    ],
  },
  {
    tecnologiaId: 't-sql', linguagem: 'sql', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Criando uma tabela', ordem: -20,
        texto: 'SQL descreve operações em bancos de dados relacionais. Antes de consultar dados, uma tabela pode ser definida com CREATE TABLE, nomes de colunas e tipos.',
        exemplos: [{ titulo: 'Tabela de usuários', codigo: 'CREATE TABLE usuarios (\n    id INTEGER PRIMARY KEY,\n    nome VARCHAR(100) NOT NULL,\n    email VARCHAR(255)\n);', explicacao: 'Tipos e detalhes de sintaxe podem variar conforme o banco de dados.' }],
      },
      {
        slug: 'inserindo-dados', titulo: 'Inserindo dados', ordem: -10,
        texto: 'INSERT INTO adiciona linhas à tabela. Informe as colunas e os valores na mesma ordem.',
        exemplos: [{ titulo: 'Inserindo um usuário', codigo: "INSERT INTO usuarios (id, nome, email)\nVALUES (1, 'Ana', 'ana@example.com');" }],
      },
    ],
  },
  {
    tecnologiaId: 't-html', linguagem: 'html', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Estrutura de uma página', ordem: -20,
        texto: 'HTML organiza o conteúdo de uma página com elementos. O head contém metadados; o body contém o conteúdo exibido.',
        exemplos: [{
          titulo: 'Documento HTML básico',
          codigo: '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <title>Minha página</title>\n</head>\n<body>\n  <h1>Olá, mundo!</h1>\n  <p>Minha primeira página.</p>\n</body>\n</html>',
          explicacao: 'Salve em um arquivo .html e abra-o no navegador.',
        }],
      },
      {
        slug: 'links-e-listas', titulo: 'Links e listas', ordem: -10,
        texto: 'Use a para criar links, ul para listas não ordenadas e li para cada item.',
        exemplos: [{ titulo: 'Link e lista', codigo: '<a href="https://example.com">Visitar site</a>\n<ul>\n  <li>Primeiro item</li>\n  <li>Segundo item</li>\n</ul>' }],
      },
    ],
  },
  {
    tecnologiaId: 't-typescript', linguagem: 'typescript', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Primeiro programa', ordem: 1,
        texto: 'TypeScript acrescenta tipos ao JavaScript. O compilador verifica o código e gera JavaScript para execução.',
        exemplos: [{ titulo: 'Programa com tipo explícito', codigo: 'const mensagem: string = "Olá, mundo!";\nconsole.log(mensagem);', explicacao: 'Salve como inicio.ts, compile com tsc inicio.ts e execute o JavaScript gerado com node inicio.js.' }],
      },
      {
        slug: 'tipos-e-funcoes', titulo: 'Tipos e funções', ordem: 2,
        texto: 'Anotações podem descrever parâmetros e o retorno de uma função. Interfaces descrevem a estrutura esperada de objetos.',
        exemplos: [{ titulo: 'Interface e função', codigo: 'interface Pessoa {\n  nome: string;\n  idade: number;\n}\n\nfunction apresentar(pessoa: Pessoa): string {\n  return `${pessoa.nome}, ${pessoa.idade} anos`;\n}\n\nconsole.log(apresentar({ nome: "Ana", idade: 20 }));' }],
      },
      {
        slug: 'classes', titulo: 'Classes', ordem: 3,
        texto: 'Uma classe reúne dados e comportamentos. O construtor inicializa cada instância criada com new.',
        exemplos: [{ titulo: 'Criando uma classe', codigo: 'class Pessoa {\n  constructor(public nome: string) {}\n\n  saudar(): string {\n    return `Olá, ${this.nome}!`;\n  }\n}\n\nconsole.log(new Pessoa("Ana").saudar());' }],
      },
    ],
  },
  {
    tecnologiaId: 't-c', linguagem: 'c', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Estrutura de um programa', ordem: 1,
        texto: 'Um programa C costuma incluir cabeçalhos e começa pela função main. A função retorna um código de saída ao sistema.',
        exemplos: [{ titulo: 'Primeiro programa em C', codigo: '#include <stdio.h>\n\nint main(void) {\n    printf("Olá, mundo!\\n");\n    return 0;\n}', explicacao: 'Com GCC instalado, compile com gcc inicio.c -o inicio e execute o programa gerado.' }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: 2,
        texto: 'Variáveis são declaradas com tipos como int e double. Use if para executar código condicionalmente.',
        exemplos: [{ titulo: 'Declaração e if', codigo: 'int idade = 20;\nif (idade >= 18) {\n    printf("Maior de idade\\n");\n}', explicacao: 'Este trecho deve estar dentro de uma função e requer o cabeçalho stdio.h.' }],
      },
      {
        slug: 'funcoes', titulo: 'Funções', ordem: 3,
        texto: 'Funções declaram o tipo de retorno e os tipos dos parâmetros. Defina ou declare a função antes de chamá-la.',
        exemplos: [{ titulo: 'Somando valores', codigo: 'int somar(int a, int b) {\n    return a + b;\n}\n\nint main(void) {\n    int resultado = somar(2, 3);\n    return resultado == 5 ? 0 : 1;\n}' }],
      },
    ],
  },
  {
    tecnologiaId: 't-cpp', linguagem: 'cpp', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Estrutura de um programa', ordem: 1,
        texto: 'Um programa C++ começa pela função main. Cabeçalhos disponibilizam recursos da biblioteca padrão.',
        exemplos: [{ titulo: 'Primeiro programa em C++', codigo: '#include <iostream>\n\nint main() {\n    std::cout << "Olá, mundo!\\n";\n    return 0;\n}', explicacao: 'Com um compilador C++ instalado, compile com g++ inicio.cpp -o inicio e execute o programa gerado.' }],
      },
      {
        slug: 'variaveis-e-funcoes', titulo: 'Variáveis e funções', ordem: 2,
        texto: 'Declare variáveis com seus tipos. Funções podem receber parâmetros e retornar um resultado.',
        exemplos: [{ titulo: 'Função de soma', codigo: '#include <iostream>\n\nint somar(int a, int b) {\n    return a + b;\n}\n\nint main() {\n    int resultado = somar(2, 3);\n    std::cout << resultado << "\\n";\n}' }],
      },
      {
        slug: 'classes', titulo: 'Classes', ordem: 3,
        texto: 'Uma classe define atributos e métodos. A seção public disponibiliza seus membros para quem usa o objeto.',
        exemplos: [{ titulo: 'Definindo uma classe', codigo: '#include <iostream>\n#include <string>\n\nclass Pessoa {\npublic:\n    std::string nome;\n    void saudar() const {\n        std::cout << "Olá, " << nome << "!\\n";\n    }\n};\n\nint main() {\n    Pessoa pessoa;\n    pessoa.nome = "Ana";\n    pessoa.saudar();\n}' }],
      },
    ],
  },
  {
    tecnologiaId: 't-csharp', linguagem: 'csharp', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Classe e método principal', ordem: 1,
        texto: 'Em C#, uma classe pode conter o método Main, ponto de entrada do programa. Console.WriteLine exibe uma linha no terminal.',
        exemplos: [{ titulo: 'Primeira classe', codigo: 'using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Olá, mundo!");\n    }\n}', explicacao: 'Crie um projeto de console com dotnet new console, substitua o conteúdo de Program.cs e execute dotnet run na pasta do projeto.' }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: 2,
        texto: 'Declare variáveis com tipos como int e string. O comando if executa um bloco quando a condição é verdadeira.',
        exemplos: [{ titulo: 'Declaração e if', codigo: 'int idade = 20;\nstring nome = "Ana";\nif (idade >= 18)\n{\n    Console.WriteLine($"{nome} é maior de idade");\n}', explicacao: 'Use este trecho dentro de Main e inclua using System no início do arquivo.' }],
      },
      {
        slug: 'metodos', titulo: 'Métodos', ordem: 3,
        texto: 'Métodos organizam o comportamento de uma classe. Declare o tipo de retorno e os parâmetros necessários.',
        exemplos: [{ titulo: 'Método de soma', codigo: 'using System;\n\nclass Program\n{\n    static int Somar(int a, int b)\n    {\n        return a + b;\n    }\n\n    static void Main()\n    {\n        Console.WriteLine(Somar(2, 3));\n    }\n}' }],
      },
    ],
  },
  {
    tecnologiaId: 't-go', linguagem: 'go', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Pacote e função principal', ordem: 1,
        texto: 'Um executável Go usa package main e começa pela função main. Imports disponibilizam funcionalidades de outros pacotes.',
        exemplos: [{ titulo: 'Primeiro programa em Go', codigo: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Olá, mundo!")\n}', explicacao: 'Salve como inicio.go e execute go run inicio.go.' }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: 2,
        texto: 'Dentro de funções, := declara e inicializa uma variável com tipo inferido. Em if, a condição não exige parênteses.',
        exemplos: [{ titulo: 'Declaração e if', codigo: 'idade := 20\nif idade >= 18 {\n    fmt.Println("Maior de idade")\n}', explicacao: 'Use este trecho dentro de main e importe o pacote fmt.' }],
      },
      {
        slug: 'funcoes', titulo: 'Funções', ordem: 3,
        texto: 'Uma função declara os tipos dos parâmetros e, quando necessário, seu tipo de retorno.',
        exemplos: [{ titulo: 'Somando valores', codigo: 'package main\n\nimport "fmt"\n\nfunc somar(a int, b int) int {\n    return a + b\n}\n\nfunc main() {\n    fmt.Println(somar(2, 3))\n}' }],
      },
    ],
  },
  {
    tecnologiaId: 't-php', linguagem: 'php', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Primeiro programa', ordem: 1,
        texto: 'Um arquivo PHP inicia o código com a marca <?php. A instrução echo escreve conteúdo na saída.',
        exemplos: [{ titulo: 'Primeiro arquivo PHP', codigo: '<?php\n\necho "Olá, mundo!\\n";', explicacao: 'Salve como inicio.php e execute php inicio.php no terminal.' }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: 2,
        texto: 'Nomes de variáveis começam com $. Use if e chaves para executar instruções conforme uma condição.',
        exemplos: [{ titulo: 'Declaração e if', codigo: '<?php\n\n$idade = 20;\nif ($idade >= 18) {\n    echo "Maior de idade\\n";\n}' }],
      },
      {
        slug: 'funcoes', titulo: 'Funções', ordem: 3,
        texto: 'Declare funções com function. É possível informar tipos para parâmetros e retorno.',
        exemplos: [{ titulo: 'Somando valores', codigo: '<?php\n\nfunction somar(int $a, int $b): int {\n    return $a + $b;\n}\n\necho somar(2, 3);' }],
      },
    ],
  },
  {
    tecnologiaId: 't-ruby', linguagem: 'ruby', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Primeiro programa', ordem: 1,
        texto: 'Ruby executa instruções de um arquivo em sequência. O método puts escreve uma linha na saída.',
        exemplos: [{ titulo: 'Primeiro arquivo Ruby', codigo: 'puts "Olá, mundo!"', explicacao: 'Salve como inicio.rb e execute ruby inicio.rb.' }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: 2,
        texto: 'Variáveis locais são atribuídas sem declaração de tipo. Um bloco if termina com end.',
        exemplos: [{ titulo: 'Declaração e if', codigo: 'idade = 20\nif idade >= 18\n  puts "Maior de idade"\nend' }],
      },
      {
        slug: 'classes-e-metodos', titulo: 'Classes e métodos', ordem: 3,
        texto: 'Uma classe reúne comportamento e estado. initialize configura um novo objeto e @nome é uma variável de instância.',
        exemplos: [{ titulo: 'Definindo uma classe', codigo: 'class Pessoa\n  def initialize(nome)\n    @nome = nome\n  end\n\n  def saudar\n    "Olá, #{@nome}!"\n  end\nend\n\nputs Pessoa.new("Ana").saudar' }],
      },
    ],
  },
  {
    tecnologiaId: 't-kotlin', linguagem: 'kotlin', assuntos: [
      {
        slug: 'estrutura-inicial', titulo: 'Função principal', ordem: 1,
        texto: 'Em Kotlin, a execução começa pela função main. Um programa simples não precisa declarar uma classe.',
        exemplos: [{ titulo: 'Primeiro programa em Kotlin', codigo: 'fun main() {\n    println("Olá, mundo!")\n}', explicacao: 'Com o compilador Kotlin instalado, execute kotlinc inicio.kt -include-runtime -d inicio.jar e depois java -jar inicio.jar.' }],
      },
      {
        slug: 'variaveis-e-condicoes', titulo: 'Variáveis e condições', ordem: 2,
        texto: 'Use val para uma referência que não será reatribuída e var quando precisar alterá-la. Kotlin pode inferir o tipo a partir do valor.',
        exemplos: [{ titulo: 'Declaração e if', codigo: 'fun main() {\n    val nome = "Ana"\n    var idade = 20\n    if (idade >= 18) {\n        println("$nome é maior de idade")\n    }\n}' }],
      },
      {
        slug: 'classes-e-funcoes', titulo: 'Classes e funções', ordem: 3,
        texto: 'Uma classe pode declarar propriedades no construtor. Funções declaram parâmetros e podem retornar valores.',
        exemplos: [{ titulo: 'Criando uma classe', codigo: 'class Pessoa(val nome: String) {\n    fun saudar(): String = "Olá, $nome!"\n}\n\nfun main() {\n    println(Pessoa("Ana").saudar())\n}' }],
      },
    ],
  },
];

export const conteudosIntrodutorios: Conteudo[] = guias.flatMap((guia) =>
  guia.assuntos.map((assunto) => ({
    id: `c-intro-${guia.tecnologiaId}-${assunto.slug}`,
    tecnologiaId: guia.tecnologiaId,
    titulo: assunto.titulo,
    slug: assunto.slug,
    texto: assunto.texto,
    ordem: assunto.ordem,
  })),
);

export const exemplosIntrodutorios: ExemploCodigo[] = guias.flatMap((guia) =>
  guia.assuntos.flatMap((assunto) =>
    assunto.exemplos.map((exemplo, indice) => ({
      id: `e-intro-${guia.tecnologiaId}-${assunto.slug}-${indice + 1}`,
      conteudoId: `c-intro-${guia.tecnologiaId}-${assunto.slug}`,
      linguagem: guia.linguagem,
      ...exemplo,
    })),
  ),
);
