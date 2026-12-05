# Relatório de testes — DevResumos

**Gerado:** 2026-12-05T15:16:25-03:00

**Projeto:** `C:\dev-resumos`

**Branch/commit:** `feat/port-back-navigation` / `9a9b5b4`

**Escopo:** validação da interface Angular e tentativa de execução integrada com API NestJS e PostgreSQL.

## Resumo

| Etapa | Status | Exit code | Evidência |
|---|---:|---:|---|
| Disponibilidade do front-end | ✅ PASS | n/a | `http://127.0.0.1:4200` abriu no Chromium; a porta já estava servida antes desta execução, então o processo preexistente foi preservado. |
| Build do front-end | ✅ PASS | 0 | `npm.cmd run build`. |
| Testes existentes do front-end | ✅ PASS | 0 | 9 arquivos e 43 testes aprovados com `npm.cmd test -- --watch=false`. |
| Build da API | ✅ PASS | 0 | `npm.cmd run build --prefix backend`. |
| Inicialização da API com PostgreSQL | ❌ FAIL | 1 | `npm.cmd run start:prod --prefix backend` carregou as rotas, mas Prisma falhou com `P1001`: PostgreSQL indisponível em `localhost:5433`; a API não abriu a porta 3333. |
| Testes existentes da API | ❌ FAIL | 1 | Jest não encontrou testes: 15 arquivos verificados, 0 `*.spec.ts`. |
| Verificações E2E no navegador | ⚠️ PARCIAL | n/a | Chromium/Playwright executou as jornadas de front-end abaixo; 11 verificações passaram e 2 falharam. |
| Execução integral front + API + banco | ❌ NÃO VALIDADA | n/a | Docker, PostgreSQL local e `backend/.env` não estão disponíveis. |

**Resultado geral:** ❌ FAIL para a matriz de ponta a ponta. Os resultados marcados como bloqueados não significam necessariamente defeito funcional: não puderam ser confirmados sem API e banco ativos.

## Ambiente e evidências

- **Node.js:** disponível, versão `v24.21.0`.
- **Playwright/Chromium:** instalação de Chromium concluída com `npx.cmd --yes playwright install chromium`; os fluxos de navegador foram executados contra `http://127.0.0.1:4200`.
- **Servidor front-end:** a aplicação já estava acessível na porta 4200 antes dos testes; não encerrei esse processo preexistente.
- **Docker:** indisponível; `docker info` falhou porque o comando `docker` não está instalado/disponível.
- **PostgreSQL local:** indisponível; `psql` não está no PATH, nenhum serviço PostgreSQL foi encontrado e as portas 5432/5433 estavam fechadas.
- **Configuração:** `backend/.env` não existe. Para diagnosticar a inicialização, foram usadas variáveis temporárias apenas no processo; nenhum `.env` ou segredo foi criado no projeto. A API terminou a inicialização com erro Prisma `P1001`.
- **Persistência do conteúdo:** o README informa que categorias, tecnologias e conteúdos permanecem no `localStorage`; os controladores atuais da API cobrem autenticação, saúde e usuários, não o CRUD de conteúdo.
- **Estratégia de teste:** não há plano/estratégia de testes versionado; foi usada a matriz fornecida na solicitação.

## Matriz de execução

Legenda: ✅ passou no escopo descrito; ❌ falhou ou ficou bloqueado. A coluna “Resultado” informa qual dos dois casos se aplica.

### Cadastro e login

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Cadastro válido | Nome, e-mail e senha válidos enviados à API | HTTP 201 e senha persistida como hash | ❌ Bloqueado: API e banco indisponíveis; não foi possível verificar status nem hash. |
| Cadastro com campos vazios | Formulário de cadastro vazio no navegador | Mensagens de obrigatoriedade, sem envio | ✅ Validado no front-end: nome, e-mail, senha e confirmação exibiram erros. |
| Cadastro com e-mail inválido | `email-invalido` no formulário | Validação do e-mail | ✅ Validado no front-end: “Informe um endereço de e-mail válido.” |
| Cadastro com e-mail duplicado | E-mail já existente enviado à API | HTTP 409 e mensagem adequada | ❌ Bloqueado: exige API e banco ativos. |
| Cadastro com senha curta | Senha `123` no formulário | Rejeitar senha menor que 8 caracteres | ✅ Validado no front-end: “A senha deve ter no mínimo 8 caracteres.” |
| Cadastro enviando `perfil: admin` | Corpo direto para `POST /api/auth/cadastro` com `perfil: admin` | Perfil ignorado; novo usuário permanece comum | ❌ Bloqueado: API e banco indisponíveis; teste direto não executado. |
| Login com senha correta | Credenciais válidas | Login, token e perfil retornados | ❌ Bloqueado: não há banco nem usuário de teste. |
| Login com senha incorreta | E-mail existente e senha incorreta | Resposta genérica, igual à de e-mail inexistente | ❌ Bloqueado: API e banco indisponíveis. |
| Login com e-mail inexistente | E-mail sem cadastro | Mesma resposta genérica do login inválido | ❌ Bloqueado: API e banco indisponíveis. |
| Token expirado | Token JWT expirado em rota protegida | HTTP 401 e sessão encerrada | ❌ Bloqueado: API e banco indisponíveis. |
| Logout | Logout com token válido | Sessão/token encerrado | ❌ Bloqueado: API e banco indisponíveis. |
| Recuperar senha | E-mail válido pela tela e API | Resposta genérica, sem revelar existência do e-mail | ❌ Bloqueado: API indisponível; não foi possível confirmar resposta da API. |

### Autorização

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| `/admin` sem login | Navegação anônima para `/admin` | Redirecionar para login | ✅ Validado no navegador: redirecionou para `/login?redirectUrl=%2Fadmin`. |
| `/admin` com usuário comum | Login de usuário comum e abertura de `/admin` | Redirecionar/bloquear acesso | ❌ Bloqueado: não foi possível autenticar usuário sem API/banco. |
| API administrativa sem token | `GET /api/usuarios` sem `Authorization` | HTTP 401 | ❌ Bloqueado: a API não iniciou porque o PostgreSQL está indisponível. |
| API administrativa com token comum | `GET /api/usuarios` com token de usuário comum | HTTP 403 | ❌ Bloqueado: exige API, banco e usuário comum autenticado. |

### CRUD

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Categoria: criar, editar e excluir | Operações CRUD autenticadas | Dados persistidos no banco | ❌ Bloqueado: CRUD de categorias ainda não possui endpoint na API; o front usa armazenamento local. |
| Categoria: nome vazio/duplicado | Envio de valores inválidos/duplicados | Rejeitar com validação/409 | ❌ Bloqueado: não há endpoint de categorias no servidor. |
| Categoria vinculada a tecnologia | Excluir categoria com tecnologia associada | Exclusão bloqueada | ❌ Bloqueado: não há endpoint de categorias no servidor. |
| Tecnologia: CRUD e exclusão com conteúdos | Criar, editar e excluir tecnologia com conteúdo associado | CRUD persistente e cascata prevista | ❌ Bloqueado: não há endpoint de tecnologias na API; o comportamento persistente no PostgreSQL não foi executado. |
| Conteúdo e exemplo: CRUD | Criar, editar, ler e excluir conteúdo/exemplo | Operações persistidas no banco | ❌ Bloqueado: não há endpoints de conteúdo/exemplo na API. |
| Conteúdo/exemplo com FK inexistente | Enviar IDs de tecnologia/conteúdo inexistentes | Rejeitar a referência inválida | ❌ Bloqueado: API de conteúdo/exemplo não está implementada/exposta. |
| Excluir ID inexistente | `DELETE` com ID não cadastrado | HTTP 404 | ❌ Bloqueado: API indisponível; rotas de CRUD de conteúdo também não existem. |
| Usuários admin: alterar perfil e excluir | Operações autenticadas de administração | Atualizar/excluir usuário persistido | ❌ Bloqueado: API e banco indisponíveis. |
| Bloquear exclusão do único admin e do próprio usuário | Excluir o próprio ID ou o último administrador | Rejeitar a operação | ❌ Bloqueado: API e banco indisponíveis. |

### Pesquisa e telas

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Pesquisa sem acento | `Ordenacao` | Encontrar “Ordenação” | ✅ Validado no navegador: resultados de Java e Python apareceram. |
| Pesquisa com acento | `Ordenação` | Encontrar os mesmos resultados | ✅ Validado no navegador: os mesmos 4 itens apareceram. |
| Pesquisa sem resultado | `zzqxNoResult` | Mensagem de nenhum resultado | ✅ Validado no navegador. |
| Deep link pedido | `/tecnologia/java#arrays` | Rolar até a seção “arrays” | ❌ Falhou: não existe elemento com `id="arrays"` na página. A seção Java disponível é `#arraylist`; esse fragmento foi carregado e posicionado. |
| Slug de tecnologia inexistente | `/tecnologia/slug-que-nao-existe` | Mostrar tela de tecnologia não encontrada | ✅ Validado no navegador: a tela “Tecnologia não encontrada” apareceu. O status HTTP 404 não foi verificado. |
| API fora do ar | Enviar login enquanto `localhost:3333` recusa conexão | Erro claro de indisponibilidade da API | ❌ Falhou: o front mostrou “E-mail ou senha inválidos”, que atribui o problema às credenciais e não informa que a API está indisponível. |
| Texto `<script>` | Buscar `<script>alert(1)</script>` | Renderizar como texto, sem executar script | ✅ Validado no front: a entrada apareceu como texto e não gerou elemento `<script>` no resultado. Não é teste de API/banco. |
| Texto SQL | Buscar `' OR 1=1 --` | Tratar como texto, sem ampliar resultados | ✅ Validado no front: a entrada apareceu como texto e nenhum resultado foi retornado. Não é teste de SQL contra a API/banco. |

### Fechamento

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Ensaio completo da demo | Cadastro → login → administração → CRUD → pesquisa | Fluxo completo com dados persistidos | ❌ Bloqueado: API e banco não iniciam neste ambiente. |
| Deploy com banco e instruções no README | Deploy acessível com banco ativo | Aplicação implantada e instruções de deploy reproduzíveis | ❌ Não executado: não há ambiente/credenciais de deploy. O README contém instruções locais de desenvolvimento, não evidência de deploy. |

## Veredicto técnico

```text
environment:
  docker: UNAVAILABLE — comando docker não reconhecido
  node: AVAILABLE — v24.21.0
  playwright: AVAILABLE — Chromium instalado e usado
  postgres: UNAVAILABLE — sem serviço, psql, .env ou portas 5432/5433 abertas
  infra-tier: PRIMARY(Docker/PostgreSQL) indisponível; não houve fallback, pois o schema e a configuração do projeto são PostgreSQL
  browser-tier: PRIMARY(Playwright) — verificações de navegador executadas
startup:
  frontend: PASS — exit_code: n/a; http://127.0.0.1:4200 respondeu e o navegador carregou a aplicação; servidor já estava ativo
  api: FAIL — exit_code: 1; npm.cmd run start:prod --prefix backend; Prisma P1001 em localhost:5433
integration: FAIL — exit_code: 1; backend Jest: 0 testes encontrados; build do backend: exit_code 0
e2e: PARTIAL — 11 verificações passaram, 2 falharam; navegação, pesquisa, validação de formulário, proteção de rota e texto de entrada; API/DB não exercitados
overall: FAIL — testes com banco real e operações de API não foram executados; há dois comportamentos de front-end que precisam de correção
```

## Pendências para concluir a matriz

1. Instalar/iniciar Docker ou disponibilizar PostgreSQL local em `localhost:5433`.
2. Criar `backend/.env` a partir de `backend/.env.example`, com credenciais locais válidas, executar migrações e seed.
3. Implementar/expor na API os CRUDs de categorias, tecnologias, conteúdos e exemplos antes de validar seus contratos de banco.
4. Ajustar o erro exibido pelo front quando a API está fora do ar.
5. Confirmar se o fragmento correto para Java deve ser `#arrays` ou `#arraylist` e alinhar o conteúdo/ID.
6. Adicionar testes automatizados para o backend; o comando Jest atual não encontra arquivos de teste.
7. Fornecer um ambiente de deploy e validar as instruções de publicação.

Nenhum código de produção foi alterado durante esta execução. O `package-lock.json` local que já estava modificado foi preservado.
