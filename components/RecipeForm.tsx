"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Recipe, Ingredient, RecipeStep } from "@/lib/recipes";
import { saveRecipe } from "@/lib/storage";
import { IconPlus, IconTrash, IconArrowRight, IconTimer } from "./Icons";

function slugify(text: string): string {
  const slug = text
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^֐-׿a-zA-Z0-9-]/g, "");
  return slug || `recipe-${Date.now()}`;
}

const DIFFICULTIES = ["קל", "בינוני", "מאתגר"];

type Props = {
  existingRecipe?: Recipe;
};

export default function RecipeForm({ existingRecipe }: Props) {
  const router = useRouter();
  const isEdit = !!existingRecipe;

  const [title, setTitle] = useState(existingRecipe?.title ?? "");
  const [subtitle, setSubtitle] = useState(existingRecipe?.subtitle ?? "");
  const [servings, setServings] = useState(existingRecipe?.servings ?? 4);
  const [totalTime, setTotalTime] = useState(existingRecipe?.totalTime ?? "");
  const [difficulty, setDifficulty] = useState(existingRecipe?.difficulty ?? "בינוני");
  const [tagsInput, setTagsInput] = useState(existingRecipe?.tags.join(", ") ?? "");
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    existingRecipe?.ingredients ?? [{ id: 1, name: "", amount: "", unit: "" }]
  );
  const [steps, setSteps] = useState<RecipeStep[]>(
    existingRecipe?.steps ?? [{ id: 1, title: "", note: "", ingredients: [] }]
  );

  useEffect(() => {
    if (existingRecipe) return;
    const params = new URLSearchParams(window.location.search);
    const sharedTitle = params.get("title");
    const sharedText = params.get("text");
    if (sharedTitle) setTitle(sharedTitle);
    if (sharedText) setSubtitle(sharedText);
  }, [existingRecipe]);

  const addIngredient = () => {
    setIngredients((prev) => [
      ...prev,
      { id: Date.now(), name: "", amount: "", unit: "" },
    ]);
  };

  const removeIngredient = (id: number) => {
    setIngredients((prev) => prev.filter((i) => i.id !== id));
  };

  const updateIngredient = (id: number, field: keyof Ingredient, value: string) => {
    setIngredients((prev) =>
      prev.map((i) => (i.id === id ? { ...i, [field]: value } : i))
    );
  };

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      { id: Date.now(), title: "", note: "", ingredients: [] },
    ]);
  };

  const removeStep = (id: number) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const updateStep = (id: number, field: string, value: string | number | undefined) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleSubmit = useCallback(() => {
    if (!title.trim()) return;

    const recipe: Recipe = {
      id: isEdit ? existingRecipe!.id : slugify(title),
      title: title.trim(),
      subtitle: subtitle.trim() || title.trim(),
      image: existingRecipe?.image ?? "/assets/recipe/curry-hero.png",
      servings,
      totalTime: totalTime.trim() || "לא צוין",
      difficulty,
      tags: tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      ingredients: ingredients.filter((i) => i.name.trim()),
      steps: steps
        .filter((s) => s.title.trim())
        .map((s) => ({
          ...s,
          ingredients: [],
        })),
    };

    saveRecipe(recipe);
    router.push(`/recipe/${recipe.id}`);
  }, [title, subtitle, servings, totalTime, difficulty, tagsInput, ingredients, steps, isEdit, existingRecipe, router]);

  return (
    <div className="recipe-form-page">
      <header className="form-page-header">
        <button className="hero-back" onClick={() => router.back()} aria-label="חזרה">
          <IconArrowRight size={22} />
        </button>
        <h1 className="form-page-title">{isEdit ? "עריכת מתכון" : "מתכון חדש"}</h1>
        <div style={{ width: 40 }} />
      </header>

      <div className="form-page-body">
        <div className="form-grid" dir="rtl">
          {/* Title & Subtitle */}
          <label className="form-label">
            <span>שם המתכון</span>
            <input
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="למשל: עוגת שוקולד"
            />
          </label>

          <label className="form-label">
            <span>תיאור קצר</span>
            <input
              className="form-input"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="משפט אחד שמתאר את המתכון"
            />
          </label>

          {/* Servings, Time, Difficulty */}
          <div className="form-row">
            <label className="form-label">
              <span>מנות</span>
              <input
                className="form-input"
                type="number"
                min={1}
                value={servings}
                onChange={(e) => setServings(Number(e.target.value) || 1)}
              />
            </label>
            <label className="form-label">
              <span>זמן הכנה</span>
              <input
                className="form-input"
                value={totalTime}
                onChange={(e) => setTotalTime(e.target.value)}
                placeholder="30 דקות"
              />
            </label>
          </div>

          <div className="form-label">
            <span>רמת קושי</span>
            <div className="difficulty-selector">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`difficulty-option ${difficulty === d ? "active" : ""}`}
                  onClick={() => setDifficulty(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <label className="form-label">
            <span>תגיות (מופרדות בפסיק)</span>
            <input
              className="form-input"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="אפייה, שוקולד, קינוחים"
            />
          </label>

          {/* Ingredients */}
          <h2 className="form-section-title">מרכיבים</h2>
          {ingredients.map((ing) => (
            <div className="dynamic-list-item" key={ing.id}>
              <input
                className="form-input"
                value={ing.name}
                onChange={(e) => updateIngredient(ing.id, "name", e.target.value)}
                placeholder="שם מרכיב"
              />
              <input
                className="form-input input-small"
                value={ing.amount}
                onChange={(e) => updateIngredient(ing.id, "amount", e.target.value)}
                placeholder="כמות"
              />
              <input
                className="form-input input-small"
                value={ing.unit}
                onChange={(e) => updateIngredient(ing.id, "unit", e.target.value)}
                placeholder="יחידה"
              />
              {ingredients.length > 1 && (
                <button
                  type="button"
                  className="remove-item-btn"
                  onClick={() => removeIngredient(ing.id)}
                  aria-label="הסרת מרכיב"
                >
                  <IconTrash size={18} />
                </button>
              )}
            </div>
          ))}
          <button type="button" className="add-item-btn" onClick={addIngredient}>
            <IconPlus size={18} />
            <span>הוספת מרכיב</span>
          </button>

          {/* Steps */}
          <h2 className="form-section-title">שלבי הכנה</h2>
          {steps.map((step, idx) => (
            <div className="dynamic-list-item step-form-item" key={step.id}>
              <span className="step-form-number">{idx + 1}</span>
              <div className="step-form-fields">
                <input
                  className="form-input"
                  value={step.title}
                  onChange={(e) => updateStep(step.id, "title", e.target.value)}
                  placeholder="כותרת השלב"
                />
                <textarea
                  className="form-input"
                  value={step.note}
                  onChange={(e) => updateStep(step.id, "note", e.target.value)}
                  placeholder="הוראות מפורטות..."
                  rows={2}
                />
                <div className="timer-input-row">
                  <IconTimer size={18} />
                  <input
                    className="form-input input-small"
                    type="number"
                    min={0}
                    value={step.timerSeconds ? Math.floor(step.timerSeconds / 60) : ""}
                    onChange={(e) => {
                      const mins = Number(e.target.value);
                      updateStep(step.id, "timerSeconds", mins > 0 ? mins * 60 : undefined);
                    }}
                    placeholder="0"
                  />
                  <span>דקות</span>
                </div>
              </div>
              {steps.length > 1 && (
                <button
                  type="button"
                  className="remove-item-btn"
                  onClick={() => removeStep(step.id)}
                  aria-label="הסרת שלב"
                >
                  <IconTrash size={18} />
                </button>
              )}
            </div>
          ))}
          <button type="button" className="add-item-btn" onClick={addStep}>
            <IconPlus size={18} />
            <span>הוספת שלב</span>
          </button>

          {/* Submit */}
          <button
            type="button"
            className="form-submit"
            onClick={handleSubmit}
            disabled={!title.trim()}
            style={{ marginTop: 24 }}
          >
            {isEdit ? "שמירת שינויים" : "שמירת מתכון"}
          </button>
        </div>
      </div>
    </div>
  );
}
