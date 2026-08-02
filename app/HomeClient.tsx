"use client";

import { useState, useMemo } from "react";
import type { Recipe } from "@/lib/recipes";
import RecipeCard from "@/components/RecipeCard";
import { IconSearch } from "@/components/Icons";

export default function HomeClient({
  recipes,
  tags,
}: {
  recipes: Recipe[];
  tags: string[];
}) {
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let result = recipes;
    if (activeTag) {
      result = result.filter((r) => r.tags.includes(activeTag));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.subtitle.toLowerCase().includes(q) ||
          r.tags.some((t) => t.includes(q))
      );
    }
    return result;
  }, [recipes, search, activeTag]);

  const hasFilter = search.trim() || activeTag;

  return (
    <>
      <div className="search-bar">
        <IconSearch size={20} className="search-icon" />
        <input
          type="search"
          className="search-input"
          placeholder="חיפוש מתכון..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          dir="rtl"
        />
      </div>

      <div className="tag-row hide-scrollbar">
        <button
          className={`tag-chip ${!activeTag ? "active" : ""}`}
          onClick={() => setActiveTag(null)}
        >
          הכל
        </button>
        {tags.map((tag) => (
          <button
            key={tag}
            className={`tag-chip ${activeTag === tag ? "active" : ""}`}
            onClick={() => setActiveTag(activeTag === tag ? null : tag)}
          >
            {tag}
          </button>
        ))}
      </div>

      {hasFilter && (
        <section>
          <div className="section-header">
            <h2 className="section-title">
              {filtered.length > 0
                ? `${filtered.length} תוצאות`
                : "לא נמצאו תוצאות"}
            </h2>
            {hasFilter && (
              <button
                className="section-action"
                onClick={() => {
                  setSearch("");
                  setActiveTag(null);
                }}
              >
                נקה סינון
              </button>
            )}
          </div>
          {filtered.length > 0 && (
            <div className="recipe-grid">
              {filtered.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
