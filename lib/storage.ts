import type { Recipe } from "./recipes";
import { recipes as builtinRecipes } from "./recipes";

const KEYS = {
  onboarded: "recipe-os:onboarded",
  favorites: "recipe-os:favorites",
  customRecipes: "recipe-os:custom-recipes",
  recentlyCooked: "recipe-os:recently-cooked",
  userName: "recipe-os:user-name",
} as const;

function get<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function set(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

// --- Onboarding ---

export function isOnboarded(): boolean {
  return get(KEYS.onboarded, false);
}

export function setOnboarded() {
  set(KEYS.onboarded, true);
}

// --- User name ---

export function getUserName(): string {
  return get(KEYS.userName, "");
}

export function setUserName(name: string) {
  set(KEYS.userName, name);
}

// --- Favorites ---

export function getFavorites(): string[] {
  return get<string[]>(KEYS.favorites, []);
}

export function toggleFavorite(recipeId: string): string[] {
  const current = getFavorites();
  const next = current.includes(recipeId)
    ? current.filter((id) => id !== recipeId)
    : [...current, recipeId];
  set(KEYS.favorites, next);
  return next;
}

export function isFavorite(recipeId: string): boolean {
  return getFavorites().includes(recipeId);
}

// --- Custom / saved recipes ---

export function getSavedRecipes(): Recipe[] {
  return get<Recipe[]>(KEYS.customRecipes, []);
}

export function saveRecipe(recipe: Recipe) {
  const current = getSavedRecipes();
  const exists = current.findIndex((r) => r.id === recipe.id);
  if (exists >= 0) {
    current[exists] = recipe;
  } else {
    current.push(recipe);
  }
  set(KEYS.customRecipes, current);
}

export function deleteRecipe(recipeId: string) {
  const current = getSavedRecipes().filter((r) => r.id !== recipeId);
  set(KEYS.customRecipes, current);
}

// --- All recipes (builtin + custom) ---

export function getAllRecipes(): Recipe[] {
  const custom = getSavedRecipes();
  const customIds = new Set(custom.map((r) => r.id));
  const builtin = builtinRecipes.filter((r) => !customIds.has(r.id));
  return [...custom, ...builtin];
}

export function findRecipe(id: string): Recipe | undefined {
  const custom = getSavedRecipes().find((r) => r.id === id);
  if (custom) return custom;
  return builtinRecipes.find((r) => r.id === id);
}

// --- Recently cooked ---

export function getRecentlyCooked(): string[] {
  return get<string[]>(KEYS.recentlyCooked, []);
}

export function markCooked(recipeId: string) {
  const current = getRecentlyCooked().filter((id) => id !== recipeId);
  current.unshift(recipeId);
  set(KEYS.recentlyCooked, current.slice(0, 10));
}
