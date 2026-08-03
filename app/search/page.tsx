'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import RecipeCard from '@/components/RecipeCard';
import BottomNav from '@/components/BottomNav';
import { IconSearch, IconX } from '@/components/Icons';
import { recipeRepository } from '@/lib/recipe-repository';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [repositoryVersion, setRepositoryVersion] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const results = useMemo(
    () => recipeRepository.search(query),
    [query, repositoryVersion],
  );
  const hasQuery = Boolean(query.trim());

  useEffect(
    () =>
      recipeRepository.subscribe(() =>
        setRepositoryVersion((version) => version + 1),
      ),
    [],
  );

  return (
    <div className='app-shell library-page'>
      <header className='app-header'>
        <h1 className='header-title'>חיפוש</h1>
      </header>

      <main className='library-content'>
        <div className='search-bar library-search'>
          <IconSearch size={20} className='search-icon' />
          <input
            ref={searchInputRef}
            autoFocus
            type='search'
            className='search-input'
            placeholder='חיפוש לפי מתכון או מרכיב'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label='חיפוש לפי מתכון או מרכיב'
          />
          {query && (
            <button
              type='button'
              className='search-clear'
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label='ניקוי החיפוש'
            >
              <IconX size={16} />
            </button>
          )}
        </div>

        {!hasQuery ? (
          <div className='empty-state compact-empty'>
            <IconSearch size={48} className='empty-icon' />
            <h2 className='empty-title'>מה מתחשק לכם להכין?</h2>
          </div>
        ) : results.length === 0 ? (
          <div className='empty-state compact-empty'>
            <IconSearch size={48} className='empty-icon' />
            <h2 className='empty-title'>לא מצאנו מתכון מתאים</h2>
          </div>
        ) : (
          <section>
            <div className='section-header'>
              <h2 className='section-title'>{results.length} תוצאות</h2>
            </div>
            <div className='recipe-grid'>
              {results.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          </section>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
