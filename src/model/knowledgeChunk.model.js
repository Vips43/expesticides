import mongoose, { Schema, model, models } from 'mongoose';

const KnowledgeChunkSchema = new Schema({
  content: { type: String, required: true },
  embedding: { type: [Number], required: true },
  metadata: { type: Schema.Types.Mixed, default: {} },
});

export const KnowledgeChunk =
  models.KnowledgeChunk || model('KnowledgeChunk', KnowledgeChunkSchema);
