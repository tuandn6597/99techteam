import mongoose, { Document, Schema } from 'mongoose';

export interface IResource extends Document {
  name: string;
  description?: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const resourceSchema = new Schema<IResource>(
  {
    name: { type: String, required: true },
    description: { type: String },
    status: { type: String, default: 'active' },
  },
  { timestamps: true }
);

export const Resource = mongoose.model<IResource>('Resource', resourceSchema);
