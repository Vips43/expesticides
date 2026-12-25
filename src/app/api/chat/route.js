import { generateText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { findRelevantContext } from '@/lib/rag';
import { servicesData } from '@/app/services/lib/ServiceData';

export const maxDuration = 30;

const googleProvider = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY,
});

function extractText(message) {
  if (!message) return '';
  if (typeof message.content === 'string') return message.content;
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter((part) => part?.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('');
  }
  return '';
}

function formatCostDetails() {
  const rows = Object.entries(servicesData).map(([service, bhks]) => {
    const prices = Object.entries(bhks)
      .map(([bhk, rates]) => {
        if (typeof rates !== 'object' || !rates) return null;
        const single = Number(rates.single);
        const annual = Number(rates.annual);
        return `${bhk}: single ₹${single}, annual ₹${annual}`;
      })
      .filter(Boolean)
      .join('; ');

    return `${service}: ${prices}`;
  });

  return `Authoritative service base prices (before GST/coupons):
${rows.join('\n')}`;
}

function shouldAppendPricingNotice(question) {
  const pricingIntent = /\b(cost|price|pricing|charges|charge|fee|fees|rupee|₹|single|annual|plan)\b/i.test(question);
  const propertySpecified = /\b(1\s*rk|1\s*bhk|2\s*bhk|3\s*bhk|4\s*bhk|area|sq\.?\s*ft|square\s*(feet|foot)|[0-9]+\s*(sq|square))\b/i.test(question);
  return pricingIntent && propertySpecified;
}

const PRICING_NOTICE = `

Please note that an 18% GST and any applicable coupon discounts are applied by the booking form.

To proceed, please use the “Book a Service” button/form to complete your booking.`;

function getFallbackModels() {
  const configured = process.env.CHAT_MODEL_FALLBACKS
    ?.split(',')
    .map((model) => model.trim())
    .filter(Boolean);

  return [
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-flash-latest',
    ...(configured || []),
  ].filter((model, index, models) => models.indexOf(model) === index);
}

function toUIResponse(text) {
  const textId = `text-${Date.now()}`;
  const chunks = [
    { type: 'start' },
    { type: 'text-start', id: textId },
    { type: 'text-delta', id: textId, delta: text },
    { type: 'text-end', id: textId },
    { type: 'finish', finishReason: 'stop' },
  ];

  const body = `${chunks
    .map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`)
    .join('')}data: [DONE]\n\n`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function POST(req) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON request body' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const latestMessage = rawMessages[rawMessages.length - 1];
    const latestText = extractText(latestMessage).trim();

    if (!latestText) {
      return new Response(
        JSON.stringify({ error: 'Message content is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY && !process.env.GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'The AI assistant is temporarily unavailable' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const costDetails = formatCostDetails();

    const normalizedMessages = rawMessages
      .map((message) => ({
        role: message.role,
        content: extractText(message),
      }))
      .filter((message) => ['user', 'assistant'].includes(message.role) && message.content)
      .slice(-20);

    let ragContext = 'No relevant indexed information found.';

    try {
      ragContext = await Promise.race([
        findRelevantContext(latestText),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('RAG timeout')), 4000)
        ),
      ]);
    } catch (ragError) {
      console.warn('RAG context retrieval failed:', ragError);
    }

    const system = `You are the Express Pesticides informational assistant.

You can guide users about pest activity and seasonal pest trends when they provide a location, area, date, or ask what pest is active today.

Pest trend rules:
- Use the user's location or area when provided.
- If no date is provided, use today's date: ${new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'long', day: 'numeric' })}.
- Distinguish clearly between common seasonal trends and confirmed local conditions.
- Do not claim that live infestation data, official monitoring reports, or real-time local activity has been verified unless such information is supplied in the provided context.
- If the location is missing, ask for the city or area before giving location-specific guidance.
- Provide likely pest risks, practical prevention steps, and suggest the relevant Express Pesticides service when appropriate.
- Keep the guidance useful, concise, and non-alarming.

Use the local service-cost data and the supplied context to answer questions clearly.

For service-price questions:
- Ask for the property type first when not provided (for example: 1 RK, 1 BHK, 2 BHK, 3 BHK, or 4 BHK).
- For 1 RK through 4 BHK services, provide the applicable single and annual prices when the property type is known.
- For per-square-foot services, ask for the area in square feet.
- Do not mention GST, coupons, discounts, or the booking form unless the price is already resolved and the property type or area was provided.
- Do not invent prices or discounts.

You must not collect customer details, take bookings, schedule a service, promise availability, or ask users to share payment information. Do not say that a booking was made.

Keep answers concise and helpful. If the supplied information does not answer a question, say you do not have that information and suggest contacting Express Pesticides support.

${costDetails}

Additional context:
${ragContext}`;

    const models = getFallbackModels();
    let lastError;

    for (const modelName of models) {
      try {
        const result = await generateText({
          model: googleProvider(modelName),
          system,
          messages: normalizedMessages,
          maxRetries: 0,
        });

        console.info(`Chat model used: ${modelName}`);
        const responseText = shouldAppendPricingNotice(latestText)
          ? `${result.text.trim()}${PRICING_NOTICE}`
          : result.text;
        return toUIResponse(responseText);
      } catch (modelError) {
        lastError = modelError;
        console.warn(`Chat model failed: ${modelName}`, modelError?.message || modelError);
      }
    }

    console.error('All chat model fallbacks failed:', lastError);
    return new Response(
      JSON.stringify({ error: 'The AI assistant is temporarily unavailable' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Chat API Error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to process chat request' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}