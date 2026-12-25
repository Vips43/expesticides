import { embed, embedMany } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import dbConnect from "@/lib/dbConn";
import { KnowledgeChunk } from "@/model/knowledgeChunk.model";

const googleProvider = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY,
});

const embeddingModal = googleProvider.textEmbeddingModel("gemini-embedding-001");

function cosineSimilarity(a = [], b = []) {
  if (!a.length || a.length !== b.length) return -1;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return -1;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function chunkText(text, size = 500, overlap = 100) {
  const chunks = [];
  for (let i = 0; i < text.length; i += size - overlap) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
}

export async function ingestDocument(content, metadata = {}) {
  await dbConnect();

  const chunks = chunkText(content);
  const { embeddings } = await embedMany({
    model: embeddingModal,
    values: chunks,
  });

  const docs = chunks.map((chunk, i) => ({
    content: chunk,
    embedding: embeddings[i],
    metadata,
  }));

  await KnowledgeChunk.insertMany(docs);
}

export async function findRelevantContext(query, limit = 4) {
  await dbConnect();

  const { embedding } = await embed({
    model: embeddingModal,
    value: query,
  });

  const chunks = await KnowledgeChunk.find(
    { embedding: { $exists: true, $ne: [] } },
    { _id: 0, content: 1, embedding: 1 }
  ).lean();

  if (!chunks.length) return "";

  const ranked = chunks
    .map((doc) => ({
      content: doc.content,
      score: cosineSimilarity(embedding, doc.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return ranked.map((r) => r.content).join("\n\n--\n\n");
}