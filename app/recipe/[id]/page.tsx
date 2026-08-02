import { notFound } from "next/navigation";
import { recipes, getRecipe } from "@/lib/recipes";
import RecipeDetailClient from "./RecipeDetailClient";

export function generateStaticParams() {
  return recipes.map((r) => ({ id: r.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recipe = getRecipe(id);
  if (!recipe) return {};
  return {
    title: `${recipe.title} | Recipe OS`,
    description: recipe.subtitle,
  };
}

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recipe = getRecipe(id);
  if (!recipe) notFound();
  return <RecipeDetailClient recipe={recipe} />;
}
