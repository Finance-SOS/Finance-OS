import { CategoryModel, type CategoryDoc } from './models.js';

export type Category = CategoryDoc;
export { CategoryModel };

export function getCategoryModel() {
  return CategoryModel;
}
