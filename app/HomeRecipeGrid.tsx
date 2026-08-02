"use client";

import { useState, useEffect } from "react";
import type { Recipe } from "@/lib/recipes";
import { getAllRecipes, getRecentlyCooked } from "@/lib/storage";
import RecipeCard from "@/components/RecipeCard";

export default function HomeRecipeGrid({ builtinRecipes }: { builtinRecipes: Recipe[] }) {
  const [recipes, setRecipes] = useState<Recipe[]>(builtinRecipes);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    setRecipes(getAllRecipes());
    setRecentIds(getRecentlyCooked());
  }, []);

  const recentRecipes = recentIds
    .map((id) => recipes.find((r) => r.id === id))
    .filter((r): r is Recipe => !!r)
    .slice(0, 4);

  return (
    <>
      {recentRecipes.length > 0 && (
        <section>
          <div className="section-header">
            <h2 className="section-title">בישלתם לאחרונה</h2>
          </div>
          <div className="recipe-scroll hide-scrollbar">
            {recentRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="section-header">
          <h2 className="section-title">כל המתכונים</h2>
        </div>
        <div className="recipe-grid">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      </section>
    </>
  );
}
