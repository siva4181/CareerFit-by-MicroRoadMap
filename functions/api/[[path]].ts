import worker, { Env } from '../../worker';

interface PagesFunctionEventContext {
  request: Request;
  env: Env;
  params: { path?: string[] };
}

/**
 * Cloudflare Pages Functions catch-all handler for /api/*
 * Automatically executed on Cloudflare's global edge network.
 */
export const onRequest = async (context: PagesFunctionEventContext): Promise<Response> => {
  return worker.fetch(context.request, context.env);
};
