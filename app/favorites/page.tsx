"use client";

import { useState, useEffect, useCallback } from "react";
import { getFavorites, toggleFavorite } from "@/lib/storage";
import { recipes } from "@/lib/recipes";
import type { Recipe } from "@/lib/recipes";
import RecipeCard from "@/components/RecipeCard";
import BottomNav from "@/components/BottomNav";
import { IconHeart } from "@/components/Icons";

export default function FavoritesPage() {
  const [favIds, setFavIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setFavIds(getFavorites());
    setReady(true);
  }, []);

  const favRecipes: Recipe[] = favIds
    .map((id) => recipes.find((r) => r.id === id))
    .filter((r): r is Recipe => !!r);

  if (!ready) return null;

  return (
    <div className="app-shell">
      <header className="app-header brand-header">
        <span className="header-title">
          Recipe<span className="header-accent">OS</span>
        </span>
      </header>

      <div className="favorites-header">
        <h1 className="favorites-title">המועדפים שלי</h1>
        <p className="favorites-count">
          {favRecipes.length > 0
            ? `${favRecipes.length} מתכונים שמורים`
            : ""}
        </p>
      </div>

      {favRecipes.length > 0 ? (
        <div className="recipe-grid">
          {favRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <IconHeart size={64} className="empty-icon" />
          <h2 className="empty-title">אין מועדפים עדיין</h2>
          <p className="empty-desc">
            לחצו על הלב במתכון כדי להוסיף אותו למועדפים
          </p>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
