import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('GET /health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns contract-shaped health payload', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('backend');
    expect(typeof res.body.timestamp).toBe('string');
    expect(new Date(res.body.timestamp).toString()).not.toBe('Invalid Date');
    expect(res.headers['x-request-id']).toEqual(expect.any(String));
  });

  it('reports readiness with no registered runtime dependencies', async () => {
    const res = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);
    expect(res.body).toMatchObject({ status: 'ready', checks: {} });
  });

  it('does not register the retired API routes', async () => {
    const api = request(app.getHttpServer());
    await api.get('/api/agents').expect(404);
    await api.post('/api/browser/sessions').expect(404);
    await api.get('/api/douban/movies/1292052').expect(404);
  });
});
