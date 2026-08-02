"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { findRecipe } from "@/lib/storage";
import type { Recipe } from "@/lib/recipes";
import RecipeForm from "@/components/RecipeForm";

export default function EditRecipePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const found = findRecipe(id);
    if (!found) {
      router.replace("/");
      return;
    }
    setRecipe(found);
    setLoading(false);
  }, [id, router]);

  if (loading || !recipe) return null;
  return <RecipeForm existingRecipe={recipe} />;
}
