'use client';

import {
  useCallback,
  useEffect,
  useState,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import type { Recipe } from '@/lib/recipes';
import { recipeRepository } from '@/lib/recipe-repository';
import { getFavorites, subscribeFavorites } from '@/lib/storage';
import RecipeCard from '@/components/RecipeCard';
import BottomNav from '@/components/BottomNav';
import {
  IconChef,
  IconHeart,
  IconPlus,
  IconSearch,
} from '@/components/Icons';

type LibraryTab = 'added' | 'liked';

export default function MyRecipesPage() {
  const [activeTab, setActiveTab] = useState<LibraryTab>('added');
  const [addedRecipes, setAddedRecipes] = useState<Recipe[]>([]);
  const [likedRecipes, setLikedRecipes] = useState<Recipe[]>([]);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(() => {
    setAddedRecipes(recipeRepository.getMine());
    setLikedRecipes(
      getFavorites()
        .map((id) => recipeRepository.getById(id))
        .filter((recipe): recipe is Recipe => Boolean(recipe)),
    );
    setReady(true);
  }, []);

  useEffect(() => {
    refresh();
    const unsubscribeRecipes = recipeRepository.subscribe(refresh);
    const unsubscribeFavorites = subscribeFavorites(refresh);
    return () => {
      unsubscribeRecipes();
      unsubscribeFavorites();
    };
  }, [refresh]);

  const recipes = activeTab === 'added' ? addedRecipes : likedRecipes;
  const tabPanelId = `my-recipes-${activeTab}-panel`;

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let nextTab: LibraryTab | null = null;
    if (event.key === 'ArrowLeft' || event.key === 'End') nextTab = 'liked';
    if (event.key === 'ArrowRight' || event.key === 'Home') nextTab = 'added';
    if (!nextTab) return;

    event.preventDefault();
    setActiveTab(nextTab);
    document.getElementById(`my-recipes-${nextTab}-tab`)?.focus();
  };

  return (
    <div className='app-shell library-page'>
      <header className='app-header'>
        <h1 className='header-title'>המתכונים שלי</h1>
      </header>

      <main className='library-content'>
        <div className='recipe-tabs library-tabs' role='tablist' aria-label='סוג המתכונים'>
          <button
            id='my-recipes-added-tab'
            type='button'
            className={`recipe-tab ${activeTab === 'added' ? 'active' : ''}`}
            role='tab'
            aria-selected={activeTab === 'added'}
            aria-controls='my-recipes-added-panel'
            tabIndex={activeTab === 'added' ? 0 : -1}
            onKeyDown={handleTabKeyDown}
            onClick={() => setActiveTab('added')}
          >
            <span>הוספתי</span>
            <small>{addedRecipes.length}</small>
          </button>
          <button
            id='my-recipes-liked-tab'
            type='button'
            className={`recipe-tab ${activeTab === 'liked' ? 'active' : ''}`}
            role='tab'
            aria-selected={activeTab === 'liked'}
            aria-controls='my-recipes-liked-panel'
            tabIndex={activeTab === 'liked' ? 0 : -1}
            onKeyDown={handleTabKeyDown}
            onClick={() => setActiveTab('liked')}
          >
            <span>אהבתי</span>
            <small>{likedRecipes.length}</small>
          </button>
        </div>

        {ready && (
          <section
            id={tabPanelId}
            className='my-recipes-panel'
            role='tabpanel'
            aria-labelledby={`my-recipes-${activeTab}-tab`}
            key={activeTab}
          >
            {recipes.length === 0 ? (
              activeTab === 'added' ? (
                <div className='empty-state'>
                  <IconChef size={56} className='empty-icon' />
                  <h2 className='empty-title'>עדיין לא הוספתם מתכונים</h2>
                  <p className='empty-desc'>
                    מתכונים שתייבאו או תיצרו יופיעו כאן.
                  </p>
                  <Link href='/recipes/new' className='primary-link-button'>
                    <IconPlus size={20} />
                    הוספת מתכון
                  </Link>
                </div>
              ) : (
                <div className='empty-state'>
                  <IconHeart size={56} className='empty-icon' />
                  <h2 className='empty-title'>עדיין לא אהבתם מתכונים</h2>
                  <p className='empty-desc'>
                    לחצו על הלב במתכון כדי לשמור אותו כאן.
                  </p>
                  <Link href='/search' className='primary-link-button'>
                    <IconSearch size={20} />
                    חיפוש מתכון
                  </Link>
                </div>
              )
            ) : (
              <div className='recipe-grid'>
                {recipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
