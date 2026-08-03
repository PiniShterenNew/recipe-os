'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Recipe } from '@/lib/recipes';
import { scaleAmountText } from '@/lib/recipe-amount';
import { recipeRepository } from '@/lib/recipe-repository';
import {
  clearCookingSession,
  getCookingSession,
  isFavorite,
  markCooked,
  saveCookingSession,
  toggleFavorite,
  type CookingSession,
} from '@/lib/storage';
import CookingMode from '@/components/CookingMode';
import CookingComplete from '@/components/CookingComplete';
import PreparationMode from '@/components/PreparationMode';
import BottomNav from '@/components/BottomNav';
import RecipeImage from '@/components/RecipeImage';
import {
  IconArrowLeft,
  IconArrowRight,
  IconClock,
  IconFlame,
  IconHeart,
  IconInfo,
  IconMinus,
  IconPlus,
  IconShare,
  IconTimer,
} from '@/components/Icons';

type RecipeView = 'detail' | 'prep' | 'cooking' | 'done';

export default function RecipeDetailClient({
  recipeId,
  initialRecipe,
}: {
  recipeId: string;
  initialRecipe?: Recipe;
}) {
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null | undefined>(
    initialRecipe,
  );
  const [view, setView] = useState<RecipeView>('detail');
  const [servings, setServings] = useState(initialRecipe?.servings ?? 1);
  const [checkedIngredientIds, setCheckedIngredientIds] = useState<string[]>(
    [],
  );
  const [tab, setTab] = useState<'ingredients' | 'steps'>('ingredients');
  const [fav, setFav] = useState(false);
  const [canResume, setCanResume] = useState(false);
  const [resumePhase, setResumePhase] = useState<'prep' | 'cooking'>('prep');
  const [shareMessage, setShareMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [conflictingSession, setConflictingSession] =
    useState<CookingSession | null>(null);
  const deleteConfirmRef = useRef<HTMLButtonElement | null>(null);
  const replaceSessionRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const resolved = recipeRepository.getById(recipeId) ?? null;
    setRecipe(resolved);
    if (!resolved) return;
    setFav(isFavorite(resolved.id));

    const syncView = () => {
      let session = getCookingSession();
      const hash = window.location.hash;
      const isCurrentSession = session?.recipeId === resolved.id;

      if (
        !isCurrentSession &&
        !session &&
        (hash === '#prep' || hash === '#cooking')
      ) {
        saveCookingSession({
          recipeId: resolved.id,
          phase: hash === '#prep' ? 'prep' : 'cooking',
          selectedServings: resolved.servings,
          checkedIngredientIds: [],
          stepIndex: 0,
          timer: null,
        });
        session = getCookingSession();
      }

      const resumable = session?.recipeId === resolved.id;
      setCanResume(resumable);
      if (resumable && session) {
        setServings(session.selectedServings ?? resolved.servings);
        setCheckedIngredientIds(session.checkedIngredientIds);
        setResumePhase(session.phase);
      } else {
        setServings(resolved.servings);
        setCheckedIngredientIds([]);
      }

      if (hash === '#done') {
        setView('done');
        return;
      }

      if (!resumable || !session) {
        setView('detail');
        return;
      }

      const nextView =
        hash === '#prep'
          ? 'prep'
          : hash === '#cooking'
            ? 'cooking'
            : session.phase;
      if (
        hash === '#continue' ||
        (hash !== '#prep' && hash !== '#cooking')
      ) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}#${nextView}`,
        );
      }
      setView(nextView);
    };

    syncView();
    window.addEventListener('popstate', syncView);
    window.addEventListener('hashchange', syncView);
    const unsubscribe = recipeRepository.subscribe(() => {
      setRecipe(recipeRepository.getById(recipeId) ?? null);
    });
    return () => {
      window.removeEventListener('popstate', syncView);
      window.removeEventListener('hashchange', syncView);
      unsubscribe();
    };
  }, [recipeId]);

  useEffect(() => {
    if (confirmDelete) deleteConfirmRef.current?.focus();
    if (conflictingSession) replaceSessionRef.current?.focus();
  }, [confirmDelete, conflictingSession]);

  const handleFavorite = useCallback(() => {
    if (!recipe) return;
    toggleFavorite(recipe.id);
    setFav((value) => !value);
  }, [recipe]);

  const showView = useCallback((nextView: RecipeView, push = false) => {
    const hash = nextView === 'detail' ? '' : `#${nextView}`;
    window.history[push ? 'pushState' : 'replaceState'](
      null,
      '',
      `${window.location.pathname}${hash}`,
    );
    setView(nextView);
  }, []);

  const openPreparation = useCallback(
    (replaceExisting = false) => {
      if (!recipe) return;
      const session = getCookingSession();
      if (
        session &&
        session.recipeId !== recipe.id &&
        !replaceExisting
      ) {
        setConflictingSession(session);
        return;
      }

      if (replaceExisting) clearCookingSession();
      const nextServings =
        session?.recipeId === recipe.id
          ? session.selectedServings ?? servings
          : servings;
      const nextChecked =
        session?.recipeId === recipe.id
          ? session.checkedIngredientIds
          : [];
      setServings(nextServings);
      setCheckedIngredientIds(nextChecked);
      saveCookingSession({
        recipeId: recipe.id,
        phase: 'prep',
        selectedServings: nextServings,
        checkedIngredientIds: nextChecked,
        stepIndex: 0,
        timer: null,
      });
      setCanResume(true);
      setResumePhase('prep');
      setConflictingSession(null);
      showView('prep', view === 'detail');
    },
    [recipe, servings, showView, view],
  );

  const resumeSession = useCallback(() => {
    if (!recipe) return;
    const session = getCookingSession();
    if (!session || session.recipeId !== recipe.id) {
      openPreparation();
      return;
    }
    setServings(session.selectedServings ?? recipe.servings);
    setCheckedIngredientIds(session.checkedIngredientIds);
    setResumePhase(session.phase);
    showView(session.phase);
  }, [openPreparation, recipe, showView]);

  const handlePrimaryAction = useCallback(() => {
    const session = getCookingSession();
    if (session?.recipeId === recipe?.id) {
      resumeSession();
      return;
    }
    openPreparation();
  }, [openPreparation, recipe?.id, resumeSession]);

  const updatePreparation = useCallback(
    (nextServings: number, nextChecked: string[]) => {
      if (!recipe) return;
      setServings(nextServings);
      setCheckedIngredientIds(nextChecked);
      saveCookingSession({
        recipeId: recipe.id,
        phase: 'prep',
        selectedServings: nextServings,
        checkedIngredientIds: nextChecked,
        stepIndex: 0,
        timer: null,
      });
      setCanResume(true);
      setResumePhase('prep');
    },
    [recipe],
  );

  const startCooking = useCallback(() => {
    if (!recipe) return;
    saveCookingSession({
      recipeId: recipe.id,
      phase: 'cooking',
      selectedServings: servings,
      checkedIngredientIds,
      stepIndex: 0,
      timer: null,
    });
    setCanResume(true);
    setResumePhase('cooking');
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}#cooking`,
    );
    setView('cooking');
  }, [checkedIngredientIds, recipe, servings]);

  const exitCooking = useCallback(() => {
    setCanResume(true);
    setResumePhase('cooking');
    showView('detail');
  }, [showView]);

  const finishCooking = useCallback(() => {
    if (!recipe) return;
    clearCookingSession();
    markCooked(recipe.id);
    setCanResume(false);
    setResumePhase('prep');
    setCheckedIngredientIds([]);
    showView('done');
  }, [recipe, showView]);

  const returnToRecipe = useCallback(() => {
    showView('detail');
  }, [showView]);

  const cookAgain = useCallback(() => {
    if (!recipe) return;
    setCheckedIngredientIds([]);
    clearCookingSession();
    openPreparation(true);
  }, [openPreparation, recipe]);

  const handleShare = async () => {
    if (!recipe) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: recipe.title,
          text: recipe.description,
          url: window.location.href,
        });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setShareMessage('הקישור הועתק');
        return;
      }
      setShareMessage('השיתוף אינו נתמך בדפדפן הזה');
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === 'AbortError') {
        return;
      }
      setShareMessage('לא הצלחנו לשתף את המתכון');
    }
  };

  const handleDelete = () => {
    if (!recipe || recipe.isBuiltIn) return;
    if (recipeRepository.delete(recipe.id)) {
      router.replace('/my-recipes');
    }
  };

  if (recipe === undefined) return null;

  if (recipe === null) {
    return (
      <div className='recipe-page'>
        <div className='empty-state'>
          <h1 className='empty-title'>המתכון לא נמצא</h1>
          <Link href='/' className='primary-link-button'>
            חזרה לבית
          </Link>
        </div>
        <div className='recipe-desktop-nav'>
          <BottomNav />
        </div>
      </div>
    );
  }

  if (view === 'prep') {
    return (
      <PreparationMode
        recipe={recipe}
        servings={servings}
        checkedIngredientIds={checkedIngredientIds}
        onServingsChange={(nextServings) =>
          updatePreparation(nextServings, checkedIngredientIds)
        }
        onToggleIngredient={(ingredientId) => {
          const nextChecked = checkedIngredientIds.includes(ingredientId)
            ? checkedIngredientIds.filter((id) => id !== ingredientId)
            : [...checkedIngredientIds, ingredientId];
          updatePreparation(servings, nextChecked);
        }}
        onExit={() => showView('detail')}
        onStart={startCooking}
      />
    );
  }

  if (view === 'cooking') {
    return (
      <CookingMode
        recipe={recipe}
        selectedServings={servings}
        checkedIngredientIds={checkedIngredientIds}
        onExit={exitCooking}
        onFinish={finishCooking}
      />
    );
  }

  if (view === 'done') {
    return (
      <CookingComplete
        recipe={recipe}
        onBackToRecipe={returnToRecipe}
        onCookAgain={cookAgain}
      />
    );
  }

  const ratio = servings / recipe.servings;

  return (
    <div className='recipe-page'>
      <div className='recipe-hero'>
        <RecipeImage
          src={recipe.image}
          alt={recipe.title}
          fill
          className='recipe-hero-image'
          priority
        />
        <div className='recipe-hero-shade' />

        <div className='recipe-hero-nav'>
          <Link href='/' className='hero-back' aria-label='חזרה'>
            <IconArrowRight size={22} />
          </Link>
          <div className='hero-actions'>
            <button
              className='hero-back'
              onClick={handleShare}
              aria-label='שיתוף'
            >
              <IconShare size={20} />
            </button>
            <button
              className={`hero-back ${fav ? 'heart-btn-active' : ''}`}
              onClick={handleFavorite}
              aria-label={fav ? 'הסרה מהמועדפים' : 'הוספה למועדפים'}
            >
              <IconHeart size={20} />
            </button>
          </div>
        </div>

        <div className='recipe-hero-content'>
          <h1 className='recipe-detail-title'>{recipe.title}</h1>
          <div className='recipe-meta-row'>
            {recipe.totalTime && (
              <span className='recipe-meta-pill'>
                <IconClock size={16} />
                {recipe.totalTime}
              </span>
            )}
            <span className='recipe-meta-pill'>
              <IconFlame size={16} />
              {recipe.difficulty}
            </span>
            <div className='servings-control'>
              <button
                className='servings-btn'
                onClick={() => setServings((value) => Math.max(1, value - 1))}
                aria-label='הפחתת מנה'
              >
                <IconMinus size={16} />
              </button>
              <span className='servings-value'>{servings} מנות</span>
              <button
                className='servings-btn'
                onClick={() => setServings((value) => value + 1)}
                aria-label='הוספת מנה'
              >
                <IconPlus size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {shareMessage && (
        <p className='recipe-action-status' role='status' aria-live='polite'>
          {shareMessage}
        </p>
      )}

      {!recipe.isBuiltIn && (
        <>
          <div className='recipe-owner-actions'>
            <Link href={`/recipes/${recipe.id}/edit`}>עריכה</Link>
            <button type='button' onClick={() => setConfirmDelete(true)}>
              מחיקה
            </button>
          </div>
          {confirmDelete && (
            <div
              className='inline-confirm recipe-delete-confirm'
              role='alert'
              onKeyDown={(event) => {
                if (event.key === 'Escape') setConfirmDelete(false);
              }}
            >
              <div>
                <strong>למחוק את המתכון?</strong>
                <p>הפעולה תמחק אותו מהמכשיר ולא ניתן יהיה לבטל אותה.</p>
              </div>
              <div className='inline-confirm-actions'>
                <button
                  ref={deleteConfirmRef}
                  className='danger-action'
                  onClick={handleDelete}
                >
                  מחיקה
                </button>
                <button
                  className='cancel-action'
                  onClick={() => setConfirmDelete(false)}
                >
                  ביטול
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <div className='recipe-tabs' aria-label='תוכן המתכון'>
        <button
          className={`recipe-tab ${tab === 'ingredients' ? 'active' : ''}`}
          aria-pressed={tab === 'ingredients'}
          onClick={() => setTab('ingredients')}
        >
          מרכיבים
        </button>
        <button
          className={`recipe-tab ${tab === 'steps' ? 'active' : ''}`}
          aria-pressed={tab === 'steps'}
          onClick={() => setTab('steps')}
        >
          שלבים
        </button>
      </div>

      <div className='recipe-content'>
        {tab === 'ingredients' ? (
          <>
            {recipe.description && (
              <p className='recipe-description'>{recipe.description}</p>
            )}
            <div className='ingredient-header-row'>
              <span>מרכיב</span>
              <span>כמות</span>
              <span>יחידה</span>
            </div>
            {recipe.ingredients.map((ingredient) => {
              return (
                <div className='ingredient-item' key={ingredient.id}>
                  <div className='ingredient-row'>
                    <span className='ingredient-name'>{ingredient.name}</span>
                    <span className='ingredient-amount'>
                      {scaleAmountText(ingredient.amount, ratio)}
                    </span>
                    <span className='ingredient-unit'>{ingredient.unit}</span>
                  </div>
                  {ingredient.substitution && (
                    <div className='ingredient-sub'>
                      <IconInfo size={16} />
                      <span>
                        <b>חלופה:</b> {ingredient.substitution}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
            {recipe.sourceUrl && (
              <a
                href={recipe.sourceUrl}
                className='recipe-source-link'
                target='_blank'
                rel='noreferrer'
              >
                מקור המתכון
              </a>
            )}
          </>
        ) : (
          <div className='steps-list'>
            {recipe.steps.map((step, index) => {
              const linkedIngredients = (step.ingredientIds ?? [])
                .map((ingredientId) =>
                  recipe.ingredients.find(
                    (ingredient) =>
                      String(ingredient.id) === String(ingredientId),
                  ),
                )
                .filter(
                  (
                    ingredient,
                  ): ingredient is Recipe['ingredients'][number] =>
                    Boolean(ingredient),
                );

              return (
                <div className='step-card' key={step.id}>
                  <span className='step-number'>{index + 1}</span>
                  <h3 className='step-title'>{step.title}</h3>
                  {step.note && <p className='step-note'>{step.note}</p>}
                  {linkedIngredients.length > 0 && (
                    <div className='step-linked-ingredients'>
                      <strong>על השיש:</strong>
                      <span>
                        {linkedIngredients
                          .map((ingredient) => ingredient.name)
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                  {step.timerSeconds && (
                    <span className='step-timer-badge'>
                      <IconTimer size={14} />
                      {Math.floor(step.timerSeconds / 60)} דקות
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {conflictingSession && (
        <section
          className='inline-confirm session-conflict'
          role='alert'
          onKeyDown={(event) => {
            if (event.key === 'Escape') setConflictingSession(null);
          }}
        >
          <div>
            <strong>יש בישול פעיל במתכון אחר</strong>
            <p>
              אפשר לחזור אליו, או לסגור את ההתקדמות הקיימת ולהכין את המתכון
              הזה.
            </p>
          </div>
          <div className='inline-confirm-actions'>
            <button
              type='button'
              className='danger-action'
              ref={replaceSessionRef}
              onClick={() => openPreparation(true)}
            >
              החלפה והכנה
            </button>
            <button
              type='button'
              className='cancel-action'
              onClick={() =>
                router.push(
                  `/recipe/${conflictingSession.recipeId}#continue`,
                )
              }
            >
              חזרה לבישול
            </button>
          </div>
        </section>
      )}

      <div className='start-cooking-bar'>
        <button className='start-cooking-btn' onClick={handlePrimaryAction}>
          <span>
            {canResume
              ? resumePhase === 'prep'
                ? 'המשך הכנה'
                : 'המשך בישול'
              : 'הכנה לבישול'}
          </span>
          <IconArrowLeft size={22} />
        </button>
      </div>
      <div className='recipe-desktop-nav'>
        <BottomNav />
      </div>
    </div>
  );
}
