'use client';

import { useEffect, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';

const QUICK_PROMPTS = [
  'What is the cost of Green Shield?',
  'What services do you offer?',
  'Explain the annual pest-control plan',
  'How much GST is added?',
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  parts: [{ type: 'text', text: 'Hi! I can answer questions about our pest-control services and provide service costs. For booking or payment, please use the “Book a Service” form.' }],
};

export default function ChatBotNew() {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const messagesEndRef = useRef(null);

  const chat = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
    messages: [WELCOME_MESSAGE],
  });

  const isLoading = chat.status === 'submitted' || chat.status === 'streaming';
  const getMessageText = (message) => {
    if (typeof message.content === 'string') return message.content;
    if (!Array.isArray(message.parts)) return '';
    return message.parts
      .filter((part) => part?.type === 'text' && typeof part.text === 'string')
      .map((part) => part.text)
      .join('');
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages, isLoading]);

  const sendText = async (text) => {
    const cleanText = text.trim();
    if (!cleanText || isLoading) return;
    setDraft('');
    await chat.sendMessage({ text: cleanText });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    void sendText(draft);
  };

  const openBookingForm = () => {
    window.dispatchEvent(new CustomEvent('open-booking-modal'));
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {isOpen && (
        <section
          aria-label="Express Pesticides support assistant"
          className="mb-3 flex h-[60dvh] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-slate-950 px-4 py-3 text-white">
            <div>
              <h3 className="text-sm font-semibold">Service Assistant</h3>
              <p className="mt-0.5 text-xs text-slate-300">Questions & service costs</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="grid h-8 w-8 place-items-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
              aria-label="Close chat"
            >
              ✕
            </button>
          </header>

          <div className="border-b border-slate-100 bg-blue-50 px-3 py-2.5">
            <button
              type="button"
              onClick={openBookingForm}
              className="w-full rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Book a Service
            </button>
          </div>

          <div className="flex-1 overflow-y-auto bg-slate-50 px-3 py-4">
            <div className="space-y-3">
              {chat.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                      message.role === 'user'
                        ? 'rounded-br-md bg-slate-950 text-white'
                        : 'rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm'
                    }`}
                  >
                    {getMessageText(message)}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500 shadow-sm">
                    Checking service details...
                  </div>
                </div>
              )}

              {chat.error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-xs text-red-600">
                  Unable to answer right now. Please try again.
                </div>
              )}
            </div>

            {chat.messages.length <= 1 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendText(prompt)}
                    disabled={isLoading}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 transition hover:border-blue-300 hover:text-blue-700 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 bg-white p-3">
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about a service or cost..."
              disabled={isLoading}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
            />
            <button
              type="submit"
              disabled={isLoading || !draft.trim()}
              className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-slate-800"
        aria-expanded={isOpen}
      >
        {isOpen ? 'Close chat' : 'Ask about a service'}
      </button>
    </div>
  );
}