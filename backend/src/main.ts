import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  const origins = config
    .getOrThrow<string>('CORS_ORIGIN')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (origins.length === 0) {
    throw new Error('CORS_ORIGIN deve conter ao menos uma origem válida.');
  }
  // credentials: o navegador precisa enviar e receber o cookie httpOnly da sessão.
  app.enableCors({ origin: origins, credentials: true });

  const portRaw = process.env.PORT;
  const port = Number(portRaw);
  if (!portRaw || !Number.isFinite(port)) {
    throw new Error(`PORT invalido: ${portRaw}`);
  }

  const host = process.env.HOST;
  if (host) {
    await app.listen(port, host);
  } else {
    await app.listen(port);
  }
}

void bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
