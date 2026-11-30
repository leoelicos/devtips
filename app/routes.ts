import { index, prefix, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('tips/:id', 'routes/tip.tsx'),
  route('feedback', 'routes/feedback.tsx'),
  route('diagnostics', 'routes/diagnostics.tsx'),
  route('theme', 'routes/theme.ts'),
  ...prefix('api', [
    route('health', 'routes/api.health.ts'),
    route('tips', 'routes/api.tips.ts'),
    route('tips/:id', 'routes/api.tips.$id.ts'),
    route('feedback', 'routes/api.feedback.ts'),
    route('diagnostics', 'routes/api.diagnostics.ts'),
  ]),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
