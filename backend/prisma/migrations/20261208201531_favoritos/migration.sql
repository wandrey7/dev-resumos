-- CreateTable
CREATE TABLE "favoritos" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "conteudo_id" TEXT NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favoritos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "favoritos_conteudo_id_idx" ON "favoritos"("conteudo_id");

-- CreateIndex
CREATE UNIQUE INDEX "favoritos_usuario_id_conteudo_id_key" ON "favoritos"("usuario_id", "conteudo_id");

-- AddForeignKey
ALTER TABLE "favoritos" ADD CONSTRAINT "favoritos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favoritos" ADD CONSTRAINT "favoritos_conteudo_id_fkey" FOREIGN KEY ("conteudo_id") REFERENCES "conteudos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
