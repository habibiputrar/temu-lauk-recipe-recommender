export type Ingredient = { id: string; name: string; aliases: string[] };
export type RecipeIngredient = { position: number; ingredientId: string; quantityText: string; originalText: string; sourceLine?: string };
export type RecipeStep = { position: number; instruction: string };
export type Recipe = {
  id: string;
  title: string;
  category?: string;
  sourceUrl?: string;
  imageUrl?: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
};
export type Dataset = {
  schemaVersion: 1;
  datasetVersion: string;
  ingredients: Ingredient[];
  recipes: Recipe[];
  index: {
    staples: string[];
    idf: Record<string, number>;
    norms: Record<string, number>;
  };
};
export type Favorite = { recipeId: string; savedAt: string };
export type PantryItem = { ingredientId: string; quantityText?: string; updatedAt: string };
export type ShoppingItem = {
  id: string;
  ingredientId?: string;
  label: string;
  quantityText?: string;
  checked: boolean;
  createdAt: string;
};
