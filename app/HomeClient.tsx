'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Recipe } from '@/lib/recipes';
import { recipeRepository } from '@/lib/recipe-repository';
import RecipeCard from '@/components/RecipeCard';
import { IconArrowLeft, IconChef } from '@/components/Icons';
import {
  getCookingSession,
  getRecentlyCooked,
  subscribeCookingSession,
  type CookingSession,
} from '@/lib/storage';

export default function HomeClient() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [resumeRecipe, setResumeRecipe] = useState<Recipe | null>(null);
  const [session, setSession] = useState<CookingSession | null>(null);
  const [recentRecipes, setRecentRecipes] = useState<Recipe[]>([]);

  const refresh = useCallback(() => {
    const allRecipes = recipeRepository.getAll();
    const activeSession = getCookingSession();
    const recent = getRecentlyCooked()
      .map((id) => recipeRepository.getById(id))
      .filter((recipe): recipe is Recipe => Boolean(recipe))
      .slice(0, 3);
    const recentIds = new Set(recent.map((recipe) => recipe.id));
    setRecipes(allRecipes.filter((recipe) => !recentIds.has(recipe.id)));
    setRecentRecipes(recent);
    setSession(activeSession);
    setResumeRecipe(
      activeSession
        ? recipeRepository.getById(activeSession.recipeId) ?? null
        : null,
    );
  }, []);

  useEffect(() => {
    refresh();
    const unsubscribeRecipes = recipeRepository.subscribe(refresh);
    const unsubscribeCooking = subscribeCookingSession(refresh);
    return () => {
      unsubscribeRecipes();
      unsubscribeCooking();
    };
  }, [refresh]);

  return (
    <>
      <section className='home-cook-now' aria-labelledby='cook-now-title'>
        <div className='section-header'>
          <div>
            <span className='section-kicker'>המקום להתחיל ממנו</span>
            <h2 className='section-title' id='cook-now-title'>
              לבשל עכשיו
            </h2>
          </div>
        </div>
        {resumeRecipe ? (
          <Link
            href={`/recipe/${resumeRecipe.id}#continue`}
            className='resume-cooking-banner'
          >
            <span className='resume-cooking-icon' aria-hidden='true'>
              <IconChef size={24} />
            </span>
            <span>
              <strong>
                {session?.phase === 'prep' ? 'המשך הכנה' : 'המשך בישול'}
              </strong>
              <small>
                {resumeRecipe.title}
                {session?.phase === 'cooking'
                  ? ` · שלב ${session.stepIndex + 1}`
                  : ' · המצרכים מחכים'}
              </small>
            </span>
            <IconArrowLeft size={20} />
          </Link>
        ) : (
          <Link href='/search' className='start-cooking-card'>
            <span className='resume-cooking-icon' aria-hidden='true'>
              <IconChef size={24} />
            </span>
            <span>
              <strong>בחרו מה מבשלים</strong>
              <small>מצאו מתכון והתארגנו יחד לפני שמתחילים.</small>
            </span>
            <IconArrowLeft size={20} />
          </Link>
        )}
      </section>

      {recentRecipes.length > 0 && (
        <section className='home-recent' aria-labelledby='recent-title'>
          <div className='section-header'>
            <div>
              <span className='section-kicker'>כבר הכנתם</span>
              <h2 className='section-title' id='recent-title'>
                בושלו לאחרונה
              </h2>
            </div>
          </div>
          <div className='recipe-grid home-recent-grid'>
            {recentRecipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>
      )}

      {recipes.length > 0 && (
        <section>
          <div className='section-header'>
            <div>
              <span className='section-kicker'>הספרייה שלכם</span>
              <h2 className='section-title'>כל המתכונים</h2>
            </div>
          </div>
          <div className='recipe-grid'>
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
