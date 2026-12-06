import { CATEGORIAS_API, categoriaApi } from '../testing/categorias-api.testing';
import { DadosService } from './dados.service';

describe('DadosService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('preserva o conjunto de dados usado pela pesquisa', () => {
    const dados = new DadosService();

    expect(dados.getConteudos().find((conteudo) => conteudo.id === 'c-java-arraylist')?.slug).toBe('arraylist');
    expect(dados.getExemplos().filter((exemplo) => exemplo.conteudoId === 'c-java-arraylist')).toHaveLength(3);
  });

  it('apresenta introduções antes dos assuntos existentes e guias para as novas linguagens', () => {
    const dados = new DadosService();
    const linguagens = ['java', 'javascript', 'python', 'sql', 'html', 'typescript', 'c', 'cpp', 'csharp', 'go', 'php', 'ruby', 'kotlin'];

    for (const slug of linguagens) {
      const tecnologia = dados.getTecnologiaBySlug(slug);
      expect(tecnologia, slug).toBeDefined();
      const assuntos = dados.getConteudosByTecnologiaId(tecnologia!.id);
      expect(assuntos.length, slug).toBeGreaterThanOrEqual(2);
      expect(assuntos[0].slug, slug).toBe('estrutura-inicial');
      expect(dados.getExemplosByConteudoId(assuntos[0].id).length, slug).toBeGreaterThan(0);
    }
    expect(dados.getConteudosByTecnologiaId('t-java').map((item) => item.slug)).toEqual([
      'estrutura-inicial', 'variaveis-e-metodos', 'arraylist', 'ordenacao',
    ]);
  });

  it('atualiza dados antigos uma vez sem sobrescrever dados personalizados', () => {
    const dados = new DadosService();
    const tecnologiasAntigas = dados.getTecnologias().filter((item) =>
      ['t-java', 't-js', 't-python', 't-sql', 't-html'].includes(item.id),
    );
    tecnologiasAntigas[0] = { ...tecnologiasAntigas[0], descricao: 'Descrição personalizada' };
    tecnologiasAntigas.push({
      id: 'minha-ts', nome: 'Meu TypeScript', slug: 'typescript', descricao: 'Minha tecnologia',
      categoriaId: 'c-linguagens', popular: false, recente: false,
    });
    const conteudosAntigos = dados.getConteudos().filter((item) => !item.id.startsWith('c-intro-'));
    conteudosAntigos.push({
      id: 'meu-intro', tecnologiaId: 't-java', slug: 'estrutura-inicial',
      titulo: 'Minha introdução', texto: 'Texto personalizado', ordem: -20,
    });
    const exemplosAntigos = dados.getExemplos().filter((item) => !item.id.startsWith('e-intro-'));
    localStorage.setItem('devresumos_tecnologias', JSON.stringify(tecnologiasAntigas));
    localStorage.setItem('devresumos_conteudos', JSON.stringify(conteudosAntigos));
    localStorage.setItem('devresumos_exemplos', JSON.stringify(exemplosAntigos));
    localStorage.removeItem('devresumos_guias_iniciais_v1');

    const migrados = new DadosService();
    expect(migrados.getTecnologiaBySlug('java')?.descricao).toBe('Descrição personalizada');
    expect(migrados.getTecnologiaBySlug('typescript')?.id).toBe('minha-ts');
    expect(migrados.getTecnologias().filter((item) => item.slug === 'typescript')).toHaveLength(1);
    expect(migrados.getConteudosByTecnologiaId('t-java').filter((item) => item.slug === 'estrutura-inicial'))
      .toEqual([expect.objectContaining({ id: 'meu-intro', texto: 'Texto personalizado' })]);
    expect(migrados.getTecnologiaBySlug('go')).toBeDefined();
    expect(migrados.getConteudosByTecnologiaId('t-go')[0].slug).toBe('estrutura-inicial');
    expect(migrados.getExemplosByConteudoId('c-java-arraylist')).toHaveLength(3);

    migrados.excluirTecnologia('t-go');
    const restaurados = new DadosService();
    expect(restaurados.getTecnologiaBySlug('go')).toBeUndefined();
    expect(restaurados.getTecnologiaBySlug('java')?.descricao).toBe('Descrição personalizada');
    expect(restaurados.getConteudosByTecnologiaId('t-java')[0].id).toBe('meu-intro');
  });

  it('mantém a categoria da API vinculada à tecnologia e atualiza o nome exibido', () => {
    const dados = new DadosService();
    dados.sincronizarCategorias(CATEGORIAS_API);
    const categoria = categoriaApi('web');

    const tecnologia = dados.salvarTecnologia({
      nome: 'Rust',
      categoriaId: categoria.id,
      descricao: 'Linguagem de sistemas',
    });

    expect(tecnologia.id).toBeTruthy();
    expect(tecnologia.slug).toBe('rust');
    expect(tecnologia.categoriaNome).toBe(categoria.nome);
    expect(dados.getTecnologiasByCategoria(categoria).map((item) => item.id)).toContain(tecnologia.id);

    dados.atualizarCategoriaNasTecnologias({ ...categoria, nome: 'Sistemas' });
    expect(dados.getTecnologias().find((item) => item.id === tecnologia.id)?.categoriaNome).toBe('Sistemas');
    expect(new DadosService().getTecnologias().find((item) => item.id === tecnologia.id)?.categoriaNome).toBe('Sistemas');
  });

  it('não guarda categorias localmente: o espelho vem só da API', () => {
    localStorage.setItem(
      'devresumos_categorias',
      JSON.stringify([{ id: 'c-antiga', nome: 'Antiga', slug: 'antiga', descricao: '' }]),
    );
    const dados = new DadosService();

    expect(dados.getCategorias()).toEqual([]);
    dados.sincronizarCategorias(CATEGORIAS_API);
    expect(dados.getCategoriaBySlug('LINGUAGENS')?.id).toBe('cat-1');
    expect(dados.getCategorias()).toHaveLength(CATEGORIAS_API.length);
    expect(localStorage.getItem('devresumos_categorias')).toContain('c-antiga');
  });

  it('liga tecnologias locais às categorias da API pelo id ou pelo id legado do mock', () => {
    const dados = new DadosService();
    const linguagens = categoriaApi('linguagens');
    const bancos = categoriaApi('banco-de-dados');
    const web = categoriaApi('web');

    expect(dados.getTecnologiasByCategoria(linguagens).map((item) => item.slug)).toEqual(
      expect.arrayContaining(['java', 'javascript', 'python', 'typescript', 'c', 'go']),
    );
    expect(dados.getTecnologiasByCategoria(bancos).map((item) => item.slug)).toEqual(['sql']);
    expect(dados.getTecnologiasByCategoria(web).map((item) => item.slug)).toEqual(['html']);

    const nova = dados.salvarTecnologia({ nome: 'Rust', categoriaId: web.id, descricao: 'x' });
    expect(dados.getTecnologiasByCategoria(web).map((item) => item.id)).toContain(nova.id);
    expect(dados.getTecnologiasByCategoria(linguagens).map((item) => item.id)).not.toContain(nova.id);
    // O método original continua funcionando por id exato.
    expect(dados.getTecnologiasByCategoriaId(web.id).map((item) => item.id)).toEqual([nova.id]);
  });

  it('remove conteúdos e exemplos associados ao excluir uma tecnologia', () => {
    const dados = new DadosService();
    const tecnologia = dados.salvarTecnologia({
      nome: 'Rust',
      categoriaId: 'c-linguagens',
      descricao: 'Linguagem de sistemas',
    });
    const conteudo = dados.salvarConteudo({
      tecnologiaId: tecnologia.id,
      titulo: 'Ownership',
      texto: 'Regras de propriedade',
      ordem: 1,
    });
    const exemplo = dados.salvarExemplo({
      conteudoId: conteudo.id,
      titulo: 'Borrow',
      linguagem: 'rust',
      codigo: 'let x = 1;',
    });

    dados.excluirTecnologia(tecnologia.id);

    expect(dados.getTecnologias().some((item) => item.id === tecnologia.id)).toBe(false);
    expect(dados.getConteudos().some((item) => item.id === conteudo.id)).toBe(false);
    expect(dados.getExemplos().some((item) => item.id === exemplo.id)).toBe(false);
  });
});
