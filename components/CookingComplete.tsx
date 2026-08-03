'use client';

import { useEffect } from 'react';
import type { Recipe } from '@/lib/recipes';
import * as sfx from '@/lib/sounds';
import BottomNav from './BottomNav';
import { IconArrowLeft, IconCheck, IconChef } from './Icons';
import RecipeImage from './RecipeImage';

export default function CookingComplete({
  recipe,
  onBackToRecipe,
  onCookAgain,
}: {
  recipe: Recipe;
  onBackToRecipe: () => void;
  onCookAgain: () => void;
}) {
  useEffect(() => { sfx.playFinish(); }, []);

  return (
    <div className='cooking-complete-page fade-in'>
      <RecipeImage
        src={recipe.image}
        alt=''
        fill
        className='cooking-complete-bg'
        priority
      />
      <div className='cooking-complete-shade' />
      <main className='cooking-complete-content'>
        <span className='cooking-complete-mark' aria-hidden='true'>
          <IconCheck size={34} />
        </span>
        <span className='cooking-complete-eyebrow'>הארוחה מוכנה</span>
        <h1>סיימתם לבשל</h1>
        <p>
          {recipe.title} מוכן. עכשיו נשאר להגיש, לשבת ולאכול בנחת.
        </p>
        <div className='cooking-complete-actions'>
          <button
            type='button'
            className='cooking-complete-primary'
            onClick={onBackToRecipe}
          >
            חזרה למתכון
            <IconArrowLeft size={20} />
          </button>
          <button
            type='button'
            className='cooking-complete-secondary'
            onClick={onCookAgain}
          >
            <IconChef size={20} />
            לבשל שוב
          </button>
        </div>
      </main>
      <div className='recipe-desktop-nav'>
        <BottomNav />
      </div>
    </div>
  );
}
