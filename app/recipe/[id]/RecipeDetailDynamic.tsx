"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { findRecipe } from "@/lib/storage";
import type { Recipe } from "@/lib/recipes";
import RecipeDetailClient from "./RecipeDetailClient";

export default function RecipeDetailDynamic({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const found = findRecipe(recipeId);
    if (found) {
      setRecipe(found);
    }
    setChecked(true);
  }, [recipeId]);

  if (!checked) return null;
  if (!recipe) {
    router.replace("/");
    return null;
  }

  return <RecipeDetailClient recipe={recipe} isCustom />;
}
