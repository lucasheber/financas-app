import { Hono } from 'hono';
import { cors } from 'hono/cors';
import {
  attachDb,
  csrfOriginGuard,
  requireAuth,
  securityHeaders,
} from './auth/middleware';
import { accountsRoutes } from './routes/accounts';
import { authRoutes } from './routes/auth';
import { backupRoutes } from './routes/backup';
import { cardsRoutes } from './routes/cards';
import { debtsRoutes } from './routes/debts';
import { goalsRoutes } from './routes/goals';
import { ofxRoutes } from './routes/ofx';
import { overviewRoutes } from './routes/overview';
import { transactionsRoutes } from './routes/transactions';
import type { AppBindings } from './types';

export function createApp() {
  const app = new Hono<AppBindings>();

  app.use('*', securityHeaders);
  app.use(
    '/api/*',
    cors({
      origin: (origin, c) => {
        const allowed = c.env.WEB_ORIGIN?.replace(/\/$/, '');
        if (!origin) return '';
        return origin === allowed ? origin : '';
      },
      credentials: true,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type'],
    })
  );

  app.get('/api/health', (c) => c.json({ ok: true, service: 'financas-api' }));

  // Middleware de banco + proteção CSRF em todas as rotas /api/* (exceto /api/health)
  app.use('/api/auth/*', attachDb, csrfOriginGuard);
  app.route('/api/auth', authRoutes);

  // Todas as rotas financeiras exigem autenticação + revalidação de allowlist
  const protectedApi = new Hono<AppBindings>();
  protectedApi.use('*', attachDb, csrfOriginGuard, requireAuth);

  protectedApi.route('/overview', overviewRoutes);
  protectedApi.route('/', accountsRoutes);
  protectedApi.route('/', cardsRoutes);
  protectedApi.route('/', transactionsRoutes);
  protectedApi.route('/debts', debtsRoutes);
  protectedApi.route('/goals', goalsRoutes);
  protectedApi.route('/ofx', ofxRoutes);
  protectedApi.route('/backup', backupRoutes);

  app.route('/api', protectedApi);

  app.notFound((c) => c.json({ error: 'Rota não encontrada' }, 404));
  app.onError((err, c) => {
    console.error('[financas-api] Unhandled error:', err);
    return c.json({ error: 'Erro interno do servidor' }, 500);
  });

  return app;
}

export const app = createApp();
