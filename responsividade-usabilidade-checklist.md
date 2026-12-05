# Checklist de responsividade e usabilidade — item 12

**Gerado:** 2026-12-05

**Projeto:** DevResumos

**Resultado:** interface implementada e validada no Chromium integrado; cobertura de navegadores e integração real com API permanecem limitadas pelo ambiente.

## Checklist

| Critério | Resultado | Evidência / observação |
|---|---|---|
| Funciona no computador | ✅ | Telas públicas e painel sem rolagem horizontal em 1024px; home e painel também conferidos em 1440px. |
| Funciona no celular (até 767px) e tablet | ✅ | Home, categorias, pesquisa, tecnologia Java, login, cadastro e recuperação de senha conferidos em 320, 375, 767, 768 e 1024px. Sem overflow horizontal. Painel conferido de 320 a 1440px. |
| Menu adaptado e recolhível | ✅ | Menu abre/fecha; `aria-expanded` e rótulo mudam; Escape fecha e devolve o foco. Menu recolhível também no tablet até 900px. |
| Textos legíveis | ✅ | Revisão visual da tela de login em 375px e das telas públicas nos breakpoints indicados. Não foi feita auditoria formal de contraste/WCAG. |
| Botões adequados ao toque | ✅ | Alvos principais e ações administrativas com pelo menos 44px; botão da busca da home ajustado para 44px. |
| Imagens adaptáveis | ✅ | Regra global `max-width: 100%; height: auto` aplicada às imagens. |
| Formulários fáceis de usar | ✅ | Login, cadastro e recuperação sem overflow nos breakpoints testados; campos e botões com altura mínima de 44px. |
| Mensagens de erro compreensíveis | ✅ | Falha de rede no login mostra mensagem de indisponibilidade, não erro de credenciais. |
| Painel admin: tabelas | ✅ | Tabelas rolam horizontalmente dentro de uma região focável e identificada por leitor de tela; a página não ganha overflow. |
| Painel admin: modais | ✅ | Em 320×480, formulário rola internamente com ações visíveis; foco inicial, retorno do foco, Escape e contenção por Tab/Shift+Tab conferidos. |
| Chrome / Chromium | ✅ | Execução funcional no Chromium integrado com Playwright. |
| Edge | ⚠️ | Executável localizado, mas não testado separadamente; o navegador integrado não permite selecionar Edge. |
| Firefox | ⚠️ | Não encontrado nas localizações verificadas; sem execução no Firefox. |

## Evidências de execução

- **Breakpoints públicos:** 320, 375, 767, 768 e 1024px; nenhuma das sete rotas conferidas apresentou overflow horizontal.
- **Cabeçalho:** botão móvel mede 44×44px; em 767px o menu móvel está visível, em 768–900px permanece recolhível e a navegação desktop volta a partir de 901px.
- **Administração:** painel de tecnologias conferido em 320, 375, 767, 768, 900, 1024 e 1440px. A tabela manteve rolagem interna (760px de conteúdo em viewport estreita) sem alargar a página.
- **Modal:** em 320×480px, o diálogo ficou limitado a 464px; formulário rolável e rodapé com ações visíveis. A navegação por teclado foi exercitada.
- **Login indisponível:** uma falha de rede simulada no navegador exibiu “Serviço temporariamente indisponível. Tente novamente em instantes.”
- **Painel admin:** autenticação e lista de usuários foram simuladas por interceptação local das chamadas, exclusivamente para validar layout e interação. Nenhuma operação foi enviada à API ou ao banco.
- **Build:** `npm.cmd run build` — sucesso.
- **Testes:** `npm.cmd test -- --watch=false` — 10 arquivos, 45 testes aprovados.

## Limitações e reavaliação

- O PostgreSQL/API não estavam disponíveis no ambiente, conforme o bloqueio `P1001` registrado no relatório de execução anterior. A responsividade do painel foi validada com respostas simuladas; integração real com API e banco não foi revalidada.
- Chrome/Chromium foi o único navegador executado. Repetir a matriz em Edge e Firefox antes de declarar cobertura multiplataforma completa.
- Reavaliar as telas administrativas após a integração real com a API, como solicitado.
