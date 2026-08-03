'use client';

import type { Recipe } from '@/lib/recipes';
import { scaleAmountText } from '@/lib/recipe-amount';
import { playSound, playCheckbox } from '@/lib/sounds';
import BottomNav from './BottomNav';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconMinus,
  IconPlus,
} from './Icons';
import RecipeImage from './RecipeImage';

export default function PreparationMode({
  recipe,
  servings,
  checkedIngredientIds,
  onServingsChange,
  onToggleIngredient,
  onExit,
  onStart,
}: {
  recipe: Recipe;
  servings: number;
  checkedIngredientIds: string[];
  onServingsChange: (servings: number) => void;
  onToggleIngredient: (ingredientId: string) => void;
  onExit: () => void;
  onStart: () => void;
}) {
  const ratio = servings / recipe.servings;
  const checkedCount = checkedIngredientIds.length;
  const totalCount = recipe.ingredients.length;

  return (
    <div className='prep-page fade-in'>
      <header className='prep-hero'>
        <RecipeImage
          src={recipe.image}
          alt=''
          fill
          className='prep-hero-image'
          priority
        />
        <div className='prep-hero-shade' />
        <button
          type='button'
          className='prep-back'
          onClick={onExit}
          aria-label='חזרה לפרטי המתכון'
        >
          <IconArrowRight size={22} />
        </button>
        <div className='prep-hero-copy'>
          <span className='prep-eyebrow'>שלב 0 · מתארגנים</span>
          <h1>{recipe.title}</h1>
          <p>הכינו מה שצריך על השיש. אפשר להתחיל גם בלי לסמן הכול.</p>
        </div>
      </header>

      <main className='prep-content'>
        <section className='prep-servings' aria-labelledby='prep-servings-title'>
          <div>
            <span className='prep-section-kicker'>מתאימים את הכמות</span>
            <h2 id='prep-servings-title'>לכמה סועדים?</h2>
          </div>
          <div className='prep-servings-control'>
            <button
              type='button'
              onClick={() => onServingsChange(Math.max(1, servings - 1))}
              disabled={servings <= 1}
              aria-label='הפחתת מנה'
            >
              <IconMinus size={20} />
            </button>
            <strong aria-live='polite'>
              {servings}
              <small> מנות</small>
            </strong>
            <button
              type='button'
              onClick={() => onServingsChange(Math.min(20, servings + 1))}
              disabled={servings >= 20}
              aria-label='הוספת מנה'
            >
              <IconPlus size={20} />
            </button>
          </div>
        </section>

        <section className='prep-checklist' aria-labelledby='prep-list-title'>
          <div className='prep-list-heading'>
            <div>
              <span className='prep-section-kicker'>מה צריך להכין</span>
              <h2 id='prep-list-title'>המצרכים על השיש</h2>
            </div>
            <span className='prep-progress' aria-live='polite'>
              {checkedCount} מתוך {totalCount}
            </span>
          </div>

          <div className='prep-ingredient-list'>
            {recipe.ingredients.map((ingredient) => {
              const ingredientId = String(ingredient.id);
              const checked = checkedIngredientIds.includes(ingredientId);
              return (
                <label
                  key={ingredientId}
                  className={`prep-ingredient ${checked ? 'is-checked' : ''}`}
                >
                  <input
                    type='checkbox'
                    checked={checked}
                    onChange={() => {
                      playCheckbox();
                      onToggleIngredient(ingredientId);
                    }}
                  />
                  <span className='prep-checkbox' aria-hidden='true'>
                    <IconCheck size={16} />
                  </span>
                  <span className='prep-ingredient-copy'>
                    <strong>{ingredient.name}</strong>
                    {ingredient.substitution && (
                      <small>אפשר גם: {ingredient.substitution}</small>
                    )}
                  </span>
                  <span className='prep-ingredient-amount'>
                    {scaleAmountText(ingredient.amount, ratio)} {ingredient.unit}
                  </span>
                </label>
              );
            })}
          </div>
        </section>
      </main>

      <footer className='prep-footer'>
        <div className='prep-footer-copy'>
          <strong>מוכנים להתחיל?</strong>
          <span>הסימונים יישמרו גם אם תצאו לרגע.</span>
        </div>
        <button type='button' className='prep-start' onClick={() => { playSound('cookingStart'); onStart(); }}>
          מתחילים לבשל
          <IconArrowLeft size={22} />
        </button>
      </footer>

      <div className='recipe-desktop-nav'>
        <BottomNav />
      </div>
    </div>
  );
}
