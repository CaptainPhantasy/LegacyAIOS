import { toolRegistry } from '@/lib/tools/registry';
import '@/lib/tools/built-in';

export const dynamic = 'force-dynamic';

export async function GET() {
  const tools = toolRegistry.getAll().map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters,
    dryRun: tool.dryRun ?? false,
  }));

  return Response.json({ tools });
}
