'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import type { Recipe } from '@/lib/recipes';
import { playSound } from '@/lib/sounds';
import { showCookingFinishedNotification } from '@/lib/notifications';
import BottomNav from './BottomNav';
import { IconArrowLeft, IconCheck, IconHome, IconSearch } from './Icons';
import RecipeImage from './RecipeImage';

export default function CookingComplete({
  recipe,
  onBackToRecipe,
}: {
  recipe: Recipe;
  onBackToRecipe: () => void;
}) {
  useEffect(() => {
    playSound('recipeComplete');
    showCookingFinishedNotification(recipe.title);
  }, [recipe.title]);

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
        <h1>בתיאבון!</h1>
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
          <Link
            href='/'
            className='cooking-complete-secondary'
          >
            <IconHome size={20} />
            לדף הבית
          </Link>
          <Link
            href='/search'
            className='cooking-complete-secondary'
          >
            <IconSearch size={20} />
            לחפש מתכון אחר
          </Link>
        </div>
      </main>
      <div className='recipe-desktop-nav'>
        <BottomNav />
      </div>
    </div>
  );
}
