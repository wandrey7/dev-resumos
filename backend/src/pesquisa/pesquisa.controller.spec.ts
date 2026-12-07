import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PesquisaController } from './pesquisa.controller';
import { PesquisaService } from './pesquisa.service';

describe('PesquisaController', () => {
  let app: INestApplication;
  const service = {
    buscar: jest.fn().mockResolvedValue({
      termo: 'js',
      grupos: [],
      total: 0,
    }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PesquisaController],
      providers: [{ provide: PesquisaService, useValue: service }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => app.close());

  it('exposes the public API search endpoint', async () => {
    await request(app.getHttpServer())
      .get('/api/pesquisa?q=js')
      .expect(200)
      .expect({ termo: 'js', grupos: [], total: 0 });
    expect(service.buscar).toHaveBeenCalledWith('js');
  });

  it('rejects missing query terms', async () => {
    await request(app.getHttpServer()).get('/api/pesquisa').expect(400);
    expect(service.buscar).toHaveBeenCalledTimes(1);
  });
});
