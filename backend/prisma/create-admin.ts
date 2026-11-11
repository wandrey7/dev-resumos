import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import * as readline from 'node:readline';

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: process.stdin.isTTY,
});

function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const writeToOutput = (
      rl as unknown as { _writeToOutput: (text: string) => void }
    )._writeToOutput;

    if (hidden) {
      process.stdout.write(question);
      (rl as unknown as { _writeToOutput: () => void })._writeToOutput =
        () => {};
    }

    rl.question(hidden ? '' : question, (answer) => {
      if (hidden) {
        (
          rl as unknown as { _writeToOutput: typeof writeToOutput }
        )._writeToOutput = writeToOutput;
        process.stdout.write('\n');
      }
      resolve(answer);
    });
  });
}

async function main() {
  const nome = (await ask('Nome: ')).trim();
  const email = (await ask('E-mail: ')).trim().toLowerCase();
  const senha = await ask('Senha (mínimo 8 caracteres): ', true);

  if (!nome) {
    throw new Error('O nome não pode ser vazio.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('E-mail inválido.');
  }
  if (senha.length < 8) {
    throw new Error('A senha deve ter no mínimo 8 caracteres.');
  }

  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    throw new Error(`Já existe um usuário com o e-mail ${email}.`);
  }

  const senhaHash = await bcrypt.hash(senha, 10);
  await prisma.usuario.create({
    data: { nome, email, perfil: 'admin', senhaHash },
  });

  console.log(`Administrador criado: ${email}`);
}

main()
  .catch((error: unknown) => {
    console.error(
      `Falha ao criar administrador: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
