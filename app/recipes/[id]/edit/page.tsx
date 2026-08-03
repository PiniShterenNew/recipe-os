'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { Recipe } from '@/lib/recipes';
import { recipeRepository } from '@/lib/recipe-repository';
import BottomNav from '@/components/BottomNav';
import RecipeForm from '@/components/RecipeForm';

export default function EditRecipePage() {
  const params = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null | undefined>(undefined);

  useEffect(() => {
    setRecipe(recipeRepository.getById(params.id) ?? null);
  }, [params.id]);

  return (
    <div className='app-shell library-page'>
      <header className='app-header'>
        <h1 className='header-title'>עריכת מתכון</h1>
      </header>
      <main className='library-content form-page-content'>
        {recipe === undefined ? null : recipe === null ? (
          <div className='empty-state'>
            <h2 className='empty-title'>המתכון לא נמצא</h2>
          </div>
        ) : recipe.isBuiltIn ? (
          <div className='empty-state'>
            <h2 className='empty-title'>לא ניתן לערוך מתכון מובנה</h2>
          </div>
        ) : (
          <RecipeForm initialRecipe={recipe} />
        )}
      </main>
      <BottomNav />
    </div>
  );
}
