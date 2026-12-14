import type { NextRequest } from 'next/server';

/**
 * Proxy em tempo de execução: /api/<caminho> -> INTERNAL_API_URL/<caminho>.
 * Usado quando NEXT_PUBLIC_API_URL está vazia (ex.: portas encaminhadas),
 * para que o navegador só precise alcançar a porta 3000.
 */
export const dynamic = 'force-dynamic';

const target = () => (process.env.INTERNAL_API_URL ?? 'http://localhost:3001').replace(/\/+$/, '');

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const url = `${target()}/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;

  try {
    const upstream = await fetch(url, {
      method: req.method,
      headers: { 'Content-Type': req.headers.get('content-type') ?? 'application/json' },
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text(),
      cache: 'no-store',
    });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json' },
    });
  } catch {
    return Response.json({ error: 'Backend indisponível.' }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST };
