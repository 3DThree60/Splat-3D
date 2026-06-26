import { NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { anthropic, SYSTEM_PROMPT, retrieveChunks, buildContextBlock } from '@/lib/anthropic';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const { message, history = [] } = await req.json();

  if (!message || typeof message !== 'string') {
    return new Response(JSON.stringify({ error: 'message required' }), { status: 400 });
  }

  const chunks = await retrieveChunks(message);
  const contextBlock = buildContextBlock(chunks);

  const citations = chunks.map((c) => ({
    document_name: c.document_name,
    clause_ref: c.clause_ref,
    revision_date: c.revision_date,
    similarity: c.similarity,
  }));

  const messages: Anthropic.MessageParam[] = [
    ...history,
    {
      role: 'user',
      content: `<document_context>\n${contextBlock}\n</document_context>\n\n${message}`,
    },
  ];

  const stream = anthropic.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 1500,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages,
  });

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      // First send citations as a metadata event
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ type: 'citations', citations })}\n\n`)
      );

      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: 'text', text: event.delta.text })}\n\n`
            )
          );
        }
      }

      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
