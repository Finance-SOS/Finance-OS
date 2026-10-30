import mongoose from 'mongoose';

export interface Category {
  userId: string;
  categoryId: string;
  label: string;
  color: string;
  icon?: string;
  keywords?: string[];
  isDefault?: boolean;
  order?: number;
}

const categorySchema = new mongoose.Schema<Category>(
  {
    userId: { type: String, required: true, index: true },
    categoryId: { type: String, required: true },
    label: { type: String, required: true },
    color: { type: String, required: true },
    icon: { type: String },
    keywords: [{ type: String }],
    isDefault: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

categorySchema.index({ userId: 1, categoryId: 1 }, { unique: true });

categorySchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: any) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const CategoryModel =
  (mongoose.models.Category as mongoose.Model<Category>) ||
  mongoose.model<Category>('Category', categorySchema);

export function getCategoryModel() {
  return CategoryModel;
}
