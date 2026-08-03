import { recipeRepository } from '@/lib/recipe-repository';
import RecipeDetailClient from './RecipeDetailClient';

export function generateStaticParams() {
  return recipeRepository.getBuiltIns().map((recipe) => ({ id: recipe.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recipe = recipeRepository.getBuiltInById(id);
  return recipe
    ? {
        title: `${recipe.title} | Recipe OS`,
        description: recipe.description,
      }
    : { title: 'מתכון | Recipe OS' };
}

export default async function RecipePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <RecipeDetailClient
      recipeId={id}
      initialRecipe={recipeRepository.getBuiltInById(id)}
    />
  );
}
