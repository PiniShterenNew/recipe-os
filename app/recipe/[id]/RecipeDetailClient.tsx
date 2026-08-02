"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Recipe } from "@/lib/recipes";
import { isFavorite, toggleFavorite, markCooked, deleteRecipe, getSavedRecipes } from "@/lib/storage";
import CookingMode from "@/components/CookingMode";
import {
  IconArrowLeft,
  IconArrowRight,
  IconClock,
  IconEdit,
  IconFlame,
  IconHeart,
  IconInfo,
  IconMinus,
  IconPlus,
  IconShare,
  IconTimer,
  IconTrash,
  IconX,
} from "@/components/Icons";

export default function RecipeDetailClient({ recipe, isCustom }: { recipe: Recipe; isCustom?: boolean }) {
  const router = useRouter();
  const [cooking, setCooking] = useState(false);
  const [servings, setServings] = useState(recipe.servings);
  const [tab, setTab] = useState<"ingredients" | "steps">("ingredients");
  const [editId, setEditId] = useState<number | null>(null);
  const [draft, setDraft] = useState({ name: "", amount: "", unit: "" });
  const [fav, setFav] = useState(false);
  const [custom, setCustom] = useState(isCustom ?? false);

  useEffect(() => {
    setFav(isFavorite(recipe.id));
    if (!isCustom) {
      const saved = getSavedRecipes();
      setCustom(saved.some((r) => r.id === recipe.id));
    }
  }, [recipe.id, isCustom]);

  const handleFavorite = useCallback(() => {
    toggleFavorite(recipe.id);
    setFav((v) => !v);
  }, [recipe.id]);

  const startCooking = useCallback(() => {
    markCooked(recipe.id);
    setCooking(true);
  }, [recipe.id]);

  const handleDelete = useCallback(() => {
    if (confirm("למחוק את המתכון?")) {
      deleteRecipe(recipe.id);
      router.push("/");
    }
  }, [recipe.id, router]);

  if (cooking) {
    return <CookingMode recipe={recipe} onExit={() => setCooking(false)} />;
  }

  const ratio = servings / recipe.servings;

  const openEdit = (ing: (typeof recipe.ingredients)[0]) => {
    setDraft({
      name: ing.name,
      amount: ing.amount,
      unit: ing.unit,
    });
    setEditId(ing.id);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: recipe.title,
          text: recipe.subtitle,
          url: window.location.href,
        });
      } catch {}
    }
  };

  return (
    <div className="recipe-page">
      <div className="recipe-hero">
        <Image
          src={recipe.image}
          alt={recipe.title}
          fill
          className="recipe-hero-image"
          style={{ objectFit: "cover", objectPosition: "50% 42%" }}
          priority
        />
        <div className="recipe-hero-shade" />

        <div className="recipe-hero-nav">
          <Link href="/" className="hero-back" aria-label="חזרה">
            <IconArrowRight size={22} />
          </Link>
          <div className="hero-actions">
            {custom && (
              <>
                <Link href={`/recipe/${recipe.id}/edit`} className="hero-back" aria-label="עריכת מתכון">
                  <IconEdit size={20} />
                </Link>
                <button className="hero-back hero-back-danger" onClick={handleDelete} aria-label="מחיקת מתכון">
                  <IconTrash size={20} />
                </button>
              </>
            )}
            <button className="hero-back" onClick={handleShare} aria-label="שיתוף">
              <IconShare size={20} />
            </button>
            <button
              className={`hero-back ${fav ? "heart-btn-active" : ""}`}
              onClick={handleFavorite}
              aria-label={fav ? "הסרה מהמועדפים" : "הוספה למועדפים"}
            >
              <IconHeart size={20} />
            </button>
          </div>
        </div>

        <div className="recipe-hero-content">
          <h1 className="recipe-detail-title">{recipe.title}</h1>
          <div className="recipe-meta-row">
            <span className="recipe-meta-pill">
              <IconClock size={16} />
              {recipe.totalTime}
            </span>
            <span className="recipe-meta-pill">
              <IconFlame size={16} />
              {recipe.difficulty}
            </span>
            <div className="servings-control">
              <button
                className="servings-btn"
                onClick={() => setServings((v) => Math.max(1, v - 1))}
                aria-label="הפחתת מנה"
              >
                <IconMinus size={16} />
              </button>
              <span className="servings-value">{servings} מנות</span>
              <button
                className="servings-btn"
                onClick={() => setServings((v) => v + 1)}
                aria-label="הוספת מנה"
              >
                <IconPlus size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="recipe-tabs" role="tablist">
        <button
          className={`recipe-tab ${tab === "ingredients" ? "active" : ""}`}
          role="tab"
          aria-selected={tab === "ingredients"}
          onClick={() => setTab("ingredients")}
        >
          מרכיבים
        </button>
        <button
          className={`recipe-tab ${tab === "steps" ? "active" : ""}`}
          role="tab"
          aria-selected={tab === "steps"}
          onClick={() => setTab("steps")}
        >
          שלבים
        </button>
      </div>

      <div className="recipe-content">
        {tab === "ingredients" ? (
          <>
            <div className="ingredient-header-row">
              <span>מרכיב</span>
              <span>כמות</span>
              <span>יחידה</span>
            </div>
            {recipe.ingredients.map((ing) => {
              const adjusted = Math.round(parseFloat(ing.amount) * ratio);
              return (
                <div className="ingredient-item" key={ing.id}>
                  <button
                    className="ingredient-row"
                    style={{
                      width: "100%",
                      background: "transparent",
                      border: 0,
                      cursor: "pointer",
                    }}
                    onClick={() => openEdit(ing)}
                  >
                    <span className="ingredient-name">{ing.name}</span>
                    <span className="ingredient-amount">
                      {isNaN(adjusted) ? ing.amount : adjusted}
                    </span>
                    <span className="ingredient-unit">{ing.unit}</span>
                  </button>
                  {ing.substitution && (
                    <div className="ingredient-sub">
                      <IconInfo size={16} />
                      <span>
                        <b>חלופה:</b> {ing.substitution}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        ) : (
          <div className="steps-list">
            {recipe.steps.map((step, i) => (
              <div className="step-card" key={step.id}>
                <span className="step-number">{i + 1}</span>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-note">{step.note}</p>
                {step.timerSeconds && (
                  <span className="step-timer-badge">
                    <IconTimer size={14} />
                    {Math.floor(step.timerSeconds / 60)} דקות
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="start-cooking-bar">
        <button className="start-cooking-btn" onClick={startCooking}>
          <span>התחילו לבשל</span>
          <IconArrowLeft size={22} />
        </button>
      </div>

      {editId !== null && (
        <>
          <div className="sheet-overlay" onClick={() => setEditId(null)} />
          <div className="sheet-panel">
            <div className="sheet-handle-bar">
              <div className="sheet-handle-pill" />
            </div>
            <div className="sheet-panel-header">
              <h3 className="sheet-panel-title">פרטי מרכיב</h3>
              <p className="sheet-panel-desc">
                הכמות מותאמת ל-{servings} מנות
              </p>
            </div>
            <div className="sheet-panel-body">
              <div className="form-grid" dir="rtl">
                <label className="form-label">
                  <span>שם המרכיב</span>
                  <input
                    className="form-input"
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                    placeholder="למשל: חלב קוקוס"
                  />
                </label>
                <div className="form-row">
                  <label className="form-label">
                    <span>כמות</span>
                    <input
                      className="form-input"
                      value={draft.amount}
                      onChange={(e) =>
                        setDraft({ ...draft, amount: e.target.value })
                      }
                    />
                  </label>
                  <label className="form-label">
                    <span>יחידה</span>
                    <input
                      className="form-input"
                      value={draft.unit}
                      onChange={(e) =>
                        setDraft({ ...draft, unit: e.target.value })
                      }
                    />
                  </label>
                </div>
                <button className="form-submit" onClick={() => setEditId(null)}>
                  סגירה
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
