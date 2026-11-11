-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('admin', 'usuario');

-- CreateTable
CREATE TABLE "categorias" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "icone" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tecnologias" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "resumo" TEXT,
    "versao" TEXT,
    "icone" TEXT,
    "popular" BOOLEAN NOT NULL DEFAULT false,
    "recente" BOOLEAN NOT NULL DEFAULT false,
    "categoria_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tecnologias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conteudos" (
    "id" TEXT NOT NULL,
    "tecnologia_id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conteudos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exemplos_codigo" (
    "id" TEXT NOT NULL,
    "conteudo_id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "linguagem" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "explicacao" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exemplos_codigo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "perfil" "Perfil" NOT NULL DEFAULT 'usuario',
    "senha_hash" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categorias_nome_key" ON "categorias"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_slug_key" ON "categorias"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tecnologias_nome_key" ON "tecnologias"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "tecnologias_slug_key" ON "tecnologias"("slug");

-- CreateIndex
CREATE INDEX "tecnologias_categoria_id_idx" ON "tecnologias"("categoria_id");

-- CreateIndex
CREATE INDEX "conteudos_tecnologia_id_ordem_idx" ON "conteudos"("tecnologia_id", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "conteudos_tecnologia_id_slug_key" ON "conteudos"("tecnologia_id", "slug");

-- CreateIndex
CREATE INDEX "exemplos_codigo_conteudo_id_ordem_idx" ON "exemplos_codigo"("conteudo_id", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- AddForeignKey
ALTER TABLE "tecnologias" ADD CONSTRAINT "tecnologias_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conteudos" ADD CONSTRAINT "conteudos_tecnologia_id_fkey" FOREIGN KEY ("tecnologia_id") REFERENCES "tecnologias"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exemplos_codigo" ADD CONSTRAINT "exemplos_codigo_conteudo_id_fkey" FOREIGN KEY ("conteudo_id") REFERENCES "conteudos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Restrições de domínio (o Prisma não gera CHECK)

ALTER TABLE "categorias"
  ADD CONSTRAINT "categorias_slug_formato" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "categorias_ordem_nao_negativa" CHECK ("ordem" >= 0),
  ADD CONSTRAINT "categorias_nome_nao_vazio" CHECK (length(btrim("nome")) > 0);

ALTER TABLE "tecnologias"
  ADD CONSTRAINT "tecnologias_slug_formato" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "tecnologias_nome_nao_vazio" CHECK (length(btrim("nome")) > 0);

ALTER TABLE "conteudos"
  ADD CONSTRAINT "conteudos_slug_formato" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD CONSTRAINT "conteudos_ordem_nao_negativa" CHECK ("ordem" >= 0),
  ADD CONSTRAINT "conteudos_titulo_nao_vazio" CHECK (length(btrim("titulo")) > 0),
  ADD CONSTRAINT "conteudos_texto_nao_vazio" CHECK (length(btrim("texto")) > 0);

ALTER TABLE "exemplos_codigo"
  ADD CONSTRAINT "exemplos_codigo_ordem_nao_negativa" CHECK ("ordem" >= 0),
  ADD CONSTRAINT "exemplos_codigo_titulo_nao_vazio" CHECK (length(btrim("titulo")) > 0),
  ADD CONSTRAINT "exemplos_codigo_codigo_nao_vazio" CHECK (length(btrim("codigo")) > 0);

ALTER TABLE "usuarios"
  ADD CONSTRAINT "usuarios_nome_nao_vazio" CHECK (length(btrim("nome")) > 0),
  ADD CONSTRAINT "usuarios_email_minusculo" CHECK ("email" = lower("email"));
