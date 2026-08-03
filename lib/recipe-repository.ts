import {
  recipes as builtInRecipes,
  type Ingredient,
  type Recipe,
  type RecipeStep,
} from './recipes';

const STORAGE_KEY = 'recipe-os:custom-recipes';
const CHANGE_EVENT = 'recipe-os:recipes-changed';
const DEFAULT_IMAGE = '/assets/recipe/curry-hero.png';

export type RecipeDraft = {
  title: string;
  description: string;
  image: string;
  servings: number;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  sourceUrl: string | null;
  totalTime?: string;
  prepTime?: string;
  cookTime?: string;
  difficulty?: string;
  tags?: string[];
};

function readJson(value: string | null): unknown {
  if (!value) return [];
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

function stableId(prefix: string) {
  const uuid =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${uuid}`;
}

function normalizeIngredient(value: unknown, index: number): Ingredient | null {
  if (!value || typeof value !== 'object') return null;
  const ingredient = value as Partial<Ingredient>;
  const name = typeof ingredient.name === 'string' ? ingredient.name.trim() : '';
  if (!name) return null;
  return {
    id: ingredient.id ?? `ingredient-${index + 1}`,
    name,
    amount: typeof ingredient.amount === 'string' ? ingredient.amount.trim() : '',
    unit: typeof ingredient.unit === 'string' ? ingredient.unit.trim() : '',
    ...(typeof ingredient.image === 'string' && ingredient.image
      ? { image: ingredient.image }
      : {}),
    ...(typeof ingredient.substitution === 'string' && ingredient.substitution
      ? { substitution: ingredient.substitution }
      : {}),
  };
}

function normalizeStep(value: unknown, index: number): RecipeStep | null {
  if (!value || typeof value !== 'object') return null;
  const step = value as Partial<RecipeStep>;
  const title = typeof step.title === 'string' ? step.title.trim() : '';
  if (!title) return null;
  return {
    id: step.id ?? `step-${index + 1}`,
    title,
    note: typeof step.note === 'string' ? step.note.trim() : '',
    ingredientIds: Array.isArray(step.ingredientIds)
      ? Array.from(
          new Set(
            step.ingredientIds.filter(
              (id): id is string | number =>
                typeof id === 'string' || typeof id === 'number',
            ),
          ),
        )
      : [],
    ingredients: Array.isArray(step.ingredients)
      ? step.ingredients
          .filter(
            (ingredient) =>
              ingredient &&
              typeof ingredient.name === 'string' &&
              ingredient.name.trim(),
          )
          .map((ingredient) => ({
            amount:
              typeof ingredient.amount === 'string' ? ingredient.amount : '',
            name: ingredient.name.trim(),
            ...(typeof ingredient.image === 'string' && ingredient.image
              ? { image: ingredient.image }
              : {}),
          }))
      : [],
    ...(typeof step.timerSeconds === 'number' && step.timerSeconds > 0
      ? { timerSeconds: Math.round(step.timerSeconds) }
      : {}),
  };
}

function normalizeStoredRecipe(value: unknown): Recipe | null {
  if (!value || typeof value !== 'object') return null;
  const stored = value as Partial<Recipe> & { subtitle?: string };
  if (
    typeof stored.id !== 'string' ||
    typeof stored.title !== 'string' ||
    !Array.isArray(stored.ingredients) ||
    !Array.isArray(stored.steps)
  ) {
    return null;
  }

  const ingredients = stored.ingredients
    .map(normalizeIngredient)
    .filter((ingredient): ingredient is Ingredient => ingredient !== null);
  const steps = stored.steps
    .map(normalizeStep)
    .filter((step): step is RecipeStep => step !== null);
  const createdAt =
    typeof stored.createdAt === 'string'
      ? stored.createdAt
      : new Date().toISOString();

  return {
    id: stored.id,
    title: stored.title.trim(),
    description:
      typeof stored.description === 'string'
        ? stored.description.trim()
        : typeof stored.subtitle === 'string'
          ? stored.subtitle.trim()
          : '',
    image:
      typeof stored.image === 'string' && stored.image.trim()
        ? stored.image.trim()
        : DEFAULT_IMAGE,
    servings:
      typeof stored.servings === 'number' && stored.servings > 0
        ? Math.round(stored.servings)
        : 1,
    ingredients,
    steps,
    sourceUrl:
      typeof stored.sourceUrl === 'string' && stored.sourceUrl
        ? stored.sourceUrl
        : null,
    createdAt,
    updatedAt:
      typeof stored.updatedAt === 'string' ? stored.updatedAt : createdAt,
    isBuiltIn: false,
    totalTime:
      typeof stored.totalTime === 'string' ? stored.totalTime : '',
    ...(typeof stored.prepTime === 'string'
      ? { prepTime: stored.prepTime }
      : {}),
    ...(typeof stored.cookTime === 'string'
      ? { cookTime: stored.cookTime }
      : {}),
    difficulty:
      typeof stored.difficulty === 'string' && stored.difficulty
        ? stored.difficulty
        : 'אישי',
    tags: Array.isArray(stored.tags)
      ? stored.tags.filter((tag): tag is string => typeof tag === 'string')
      : [],
  };
}

function normalizeDraft(draft: RecipeDraft): RecipeDraft {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    image: draft.image.trim() || DEFAULT_IMAGE,
    servings: Math.max(1, Math.round(Number(draft.servings) || 1)),
    ingredients: draft.ingredients
      .map(normalizeIngredient)
      .filter((ingredient): ingredient is Ingredient => ingredient !== null),
    steps: draft.steps
      .map(normalizeStep)
      .filter((step): step is RecipeStep => step !== null),
    sourceUrl: draft.sourceUrl?.trim() || null,
    totalTime: draft.totalTime?.trim() ?? '',
    prepTime: draft.prepTime?.trim() || undefined,
    cookTime: draft.cookTime?.trim() || undefined,
    difficulty: draft.difficulty?.trim() || 'אישי',
    tags: draft.tags ?? [],
  };
}

function assertValid(draft: RecipeDraft) {
  if (!draft.title) throw new Error('יש להזין שם למתכון');
  if (draft.ingredients.length === 0) {
    throw new Error('יש להוסיף לפחות מרכיב אחד');
  }
  if (draft.steps.length === 0) {
    throw new Error('יש להוסיף לפחות שלב הכנה אחד');
  }
}

class RecipeRepository {
  private getUserRecipes(): Recipe[] {
    if (typeof window === 'undefined') return [];
    const values = readJson(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(values)) return [];
    return values
      .map(normalizeStoredRecipe)
      .filter((recipe): recipe is Recipe => recipe !== null);
  }

  private writeUserRecipes(recipes: Recipe[]) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  }

  getBuiltIns() {
    return builtInRecipes;
  }

  getBuiltInById(id: string) {
    return builtInRecipes.find((recipe) => recipe.id === id);
  }

  getAll() {
    return [...builtInRecipes, ...this.getUserRecipes()];
  }

  getById(id: string) {
    return (
      this.getBuiltInById(id) ??
      this.getUserRecipes().find((recipe) => recipe.id === id)
    );
  }

  getMine() {
    return this.getUserRecipes().sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  }

  search(query: string) {
    const normalizedQuery = query.trim().toLocaleLowerCase('he');
    if (!normalizedQuery) return [];
    return this.getAll().filter(
      (recipe) =>
        recipe.title.toLocaleLowerCase('he').includes(normalizedQuery) ||
        recipe.ingredients.some((ingredient) =>
          ingredient.name
            .toLocaleLowerCase('he')
            .includes(normalizedQuery),
        ),
    );
  }

  create(draftValue: RecipeDraft) {
    const draft = normalizeDraft(draftValue);
    assertValid(draft);
    const timestamp = new Date().toISOString();
    const recipe: Recipe = {
      ...draft,
      id: stableId('recipe'),
      totalTime: draft.totalTime ?? '',
      difficulty: draft.difficulty ?? 'אישי',
      tags: draft.tags ?? [],
      createdAt: timestamp,
      updatedAt: timestamp,
      isBuiltIn: false,
    };
    this.writeUserRecipes([recipe, ...this.getUserRecipes()]);
    return recipe;
  }

  update(id: string, draftValue: RecipeDraft) {
    if (this.getBuiltInById(id)) {
      throw new Error('לא ניתן לערוך מתכון מובנה');
    }
    const recipes = this.getUserRecipes();
    const index = recipes.findIndex((recipe) => recipe.id === id);
    if (index < 0) throw new Error('המתכון לא נמצא');
    const draft = normalizeDraft(draftValue);
    assertValid(draft);
    const updated: Recipe = {
      ...recipes[index],
      ...draft,
      id,
      totalTime: draft.totalTime ?? '',
      difficulty: draft.difficulty ?? 'אישי',
      tags: draft.tags ?? [],
      updatedAt: new Date().toISOString(),
      isBuiltIn: false,
    };
    recipes[index] = updated;
    this.writeUserRecipes(recipes);
    return updated;
  }

  delete(id: string) {
    if (this.getBuiltInById(id)) return false;
    const recipes = this.getUserRecipes();
    const next = recipes.filter((recipe) => recipe.id !== id);
    if (next.length === recipes.length) return false;
    this.writeUserRecipes(next);
    return true;
  }

  subscribe(listener: () => void) {
    if (typeof window === 'undefined') return () => undefined;
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) listener();
    };
    window.addEventListener(CHANGE_EVENT, listener);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, listener);
      window.removeEventListener('storage', handleStorage);
    };
  }
}

export const recipeRepository = new RecipeRepository();
