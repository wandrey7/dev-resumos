# Devresumos

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Autenticação e usuários

O login, cadastro, recuperação de senha e o CRUD de usuários usam a API NestJS
em `backend/`. As senhas são armazenadas com hash bcrypt e o acesso é protegido
por token JWT com expiração.

O administrador inicial é criado pelo seed a partir das variáveis
`ADMIN_EMAIL` e `ADMIN_SENHA` (veja `backend/.env.example`). Não há credenciais
fixas no código do front-end.

```bash
cd backend
cp .env.example .env   # preencha banco, JWT_SECRET, ADMIN_EMAIL e ADMIN_SENHA
npm install
npm run db:migrate
npm run db:seed
npm run start:dev
```

Tecnologias e conteúdos ainda são armazenados localmente no navegador; contas
de usuário e categorias são sincronizadas com o servidor.

## Categorias

As telas `/categorias` e `/categorias/:slug` e a seção Categorias do painel
admin usam a API (`backend/src/categorias`). As categorias iniciais vêm do
seed (`npm run db:seed`).

| Método   | Rota                         | Acesso  | Observações                                    |
| -------- | ---------------------------- | ------- | ---------------------------------------------- |
| `GET`    | `/api/categorias`            | Público | Lista ordenada por `ordem` e nome.             |
| `GET`    | `/api/categorias/:id`        | Público | `404` se não existir.                          |
| `GET`    | `/api/categorias/slug/:slug` | Público | `404` se não existir.                          |
| `POST`   | `/api/categorias`            | Admin   | `nome` obrigatório e único; o `slug` é gerado. |
| `PATCH`  | `/api/categorias/:id`        | Admin   | Mudar o `nome` atualiza o `slug`.              |
| `DELETE` | `/api/categorias/:id`        | Admin   | `409` se houver tecnologias vinculadas.        |

Rotas de escrita retornam `401` sem token e `403` sem perfil `admin`. Nome
(ou slug) duplicado retorna `409`; nome sem letras ou números, `400`.

## Consulta de tecnologias

Os cartões da página inicial abrem `/tecnologia/:slug`, com os resumos e
exemplos cadastrados. Os resultados da pesquisa também podem abrir um assunto
diretamente usando `/tecnologia/:slug#slug-do-assunto`.
Os guias começam pela estrutura básica e incluem exemplos. Além dos conteúdos
originais, estão disponíveis TypeScript, C, C++, C#, Go, PHP, Ruby e Kotlin.
Os novos guias são adicionados uma vez aos dados locais existentes sem
sobrescrever tecnologias ou assuntos personalizados.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
