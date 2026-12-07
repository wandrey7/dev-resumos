# Relatório de testes — item 11

**Data:** 05/12/2026

**Projeto:** DevResumos — branch `feat/port-back-navigation`

**Escopo:** verificação de front-end Angular, API NestJS e PostgreSQL local real.

## Resumo

O cadastro, a autenticação e os usuários administrativos foram exercitados com
API e banco reais. Categorias, tecnologias, conteúdos e exemplos ainda usam
`localStorage`, sem endpoints de CRUD na API; os testes dessas áreas foram
executados separadamente no navegador e não comprovam persistência no banco.

**Resultado geral: ❌ incompleto.** Há falhas e requisitos bloqueados na matriz.
Não houve deploy e a recuperação de senha ainda é simulada.

| Execução | Resultado |
|---|---|
| Front-end, API e PostgreSQL local | ✅ Inicializados; API `/api/health` respondeu `ok`. |
| Build do front-end | ✅ `npm.cmd run build` — exit code 0. |
| Testes do front-end | ✅ `npm.cmd test -- --watch=false` — 47 testes, exit code 0. |
| Build da API | ✅ `npm.cmd run build --prefix backend` — exit code 0. |
| Matriz integrada e navegadores | ❌ 19 verificações passaram, 2 falharam; exit code 1. |
| CRUDs locais | ❌ 9 verificações passaram, 1 falhou; exit code 1. |

**Legenda:** ✅ aprovado no escopo descrito; ❌ falhou, está incompleto ou não
pôde ser executado. Os motivos aparecem na própria célula.

## Cadastro e login

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Cadastro válido | Formulário com nome, e-mail e senha válidos | HTTP 201 e senha hasheada no banco | ✅ HTTP 201, usuário persistido e hash bcrypt conferido no PostgreSQL. |
| Campos vazios | Corpo vazio na API | Rejeitar dados | ✅ HTTP 400. |
| E-mail inválido | E-mail sem formato válido na API | Rejeitar dados | ✅ HTTP 400. |
| E-mail já cadastrado | Mesmo e-mail enviado novamente | Rejeitar duplicação | ✅ HTTP 409. |
| Senha curta | Senha de 3 caracteres na API | Rejeitar dados | ✅ HTTP 400. |
| Perfil admin no cadastro | `perfil: admin` enviado diretamente à API | Ignorar o campo | ✅ Usuário comum criado no PostgreSQL. |
| Login correto | Credenciais válidas | Autenticar e retornar token | ✅ HTTP 201; login exercitado também pela interface. |
| Login incorreto / e-mail inexistente | Senha incorreta e outro e-mail não cadastrado | Mensagem genérica igual | ✅ Ambos HTTP 401 e mesma mensagem. |
| Token expirado | JWT expirado em `/auth/me` | Rejeitar sessão | ✅ HTTP 401. |
| Logout | Sair pela interface e reutilizar token anterior | Encerrar a sessão | ❌ O navegador remove o token e bloqueia `/admin`, mas a API continua aceitando o token anterior até expirar. |
| Recuperar senha | E-mail cadastrado e inexistente | Permitir recuperação sem revelar cadastro | ❌ Mensagem genérica igual foi confirmada; envio de e-mail e redefinição real não estão implementados. |

## Autorização

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Painel sem login | Navegar para `/admin` | Redirecionar para login | ✅ Redirecionado. |
| Painel com usuário comum | Login comum e `/admin` | Bloquear acesso | ✅ Redirecionado para a home. |
| API administrativa sem token | `GET /api/usuarios` | HTTP 401 | ✅ HTTP 401. |
| API administrativa com usuário comum | Token comum em `GET /api/usuarios` | HTTP 403 | ✅ HTTP 403. |

## CRUD

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Categoria: criar, editar e excluir | Operações na interface | CRUD persistido no banco | ❌ Criação, edição e exclusão passaram apenas no `localStorage`; não há endpoint integrado. |
| Categoria vazia | Nome vazio | Rejeitar | ✅ Validação da interface exibiu erro. |
| Categoria duplicada | Nome já existente | Rejeitar | ❌ Interface aceitou a duplicata. |
| Categoria com tecnologia | Excluir categoria vinculada | Bloquear | ❌ Bloqueio confirmado apenas no navegador; falta validação pela API/banco. |
| Tecnologia: CRUD e cascata | Criar e editar tecnologia; excluir com conteúdo e exemplo | CRUD e cascata no banco | ❌ Criação, edição e cascata passaram apenas no `localStorage`; não há endpoint integrado. |
| Conteúdo e exemplo: CRUD | Criar, editar e excluir na interface | Persistir no banco | ❌ Operações passaram apenas no `localStorage`; não há endpoints integrados. |
| Chave estrangeira inexistente | ID de tecnologia ou conteúdo inexistente | Rejeitar referência | ❌ Bloqueado: não há endpoints para testar o contrato no banco. |
| Excluir ID inexistente | `DELETE /api/usuarios/:id` inexistente | HTTP 404 | ✅ HTTP 404 para usuários; demais CRUDs da API ausentes. |
| Usuários: alterar perfil e excluir | Administrador atualiza e exclui usuário de teste | Persistir alterações | ✅ Alteração e exclusão confirmadas no PostgreSQL. |
| Excluir próprio usuário | Administrador exclui o próprio ID | Bloquear | ✅ API respondeu HTTP 400. |
| Excluir único admin | Exclusão do último administrador | Bloquear | ❌ Não comprovado isoladamente pela API: o único admin é também o usuário conectado. A remoção de seu perfil foi bloqueada com HTTP 400. |

## Pesquisa e telas

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Pesquisa com e sem acento | `Ordenação` e `Ordenacao` | Mesmos resultados | ✅ Mesma contagem e resultados exibidos. |
| Pesquisa sem resultado | Termo inexistente | Mensagem compreensível | ✅ Estado “Nenhum resultado”. |
| Fragmento Java | `/tecnologia/java#arrays` | Rolar até a seção | ❌ Não existe elemento com ID `arrays`; o conteúdo atual usa `arraylist`. |
| Slug inexistente | Tecnologia inexistente | Mostrar 404 | ❌ A tela mostra “Tecnologia não encontrada”, mas a resposta HTTP foi 200. |
| API fora do ar | Falha de rede simulada no login | Erro compreensível | ✅ Mensagem de serviço temporariamente indisponível. |
| Texto script e SQL | Nome contendo `<script>` e `' OR 1=1 --` | Tratar como texto | ✅ Texto persistido literalmente no banco e exibido na tabela; nenhum script executado. Não é uma auditoria de segurança completa. |

## Fechamento

| Teste | Entrada | Resultado esperado | Resultado |
|---|---|---|---|
| Ensaio completo da demo | Cadastro → login → administração → CRUD → pesquisa | Fluxo completo com persistência no banco | ❌ Fluxos de autenticação e usuários foram exercitados, mas os demais CRUDs ainda não estão integrados à API/banco. |
| Deploy e README | Aplicação publicada e banco disponível | Deploy funcional e instruções | ❌ Não executado: ambiente de deploy não foi fornecido. O README contém instruções locais. |

## Ambiente e limites

- Node.js `v24.21.0`; Docker não disponível. PostgreSQL 16 local isolado, com
  migração e seed aplicados, foi usado como banco real.
- Playwright executou Chrome, Edge e Firefox headless. As verificações de
  responsividade estão detalhadas no checklist do item 12.
- Testes criaram usuários com identificadores únicos e os removeram ao final.
  Os CRUDs locais usaram um contexto de navegador isolado.
- A indisponibilidade da API foi simulada por falha de rede; o serviço real não
  foi interrompido. O cenário de banco fora do ar não foi executado.
- Os testes não cobrem todos os cenários de segurança, acessibilidade ou deploy.
  As suítes de matriz e de CRUD local terminaram com exit code 1 pelas falhas
  indicadas acima; não se trata de aprovação integral.
