'use client';

import { FormEvent, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Ingredient, Recipe, RecipeStep } from '@/lib/recipes';
import {
  recipeRepository,
  type RecipeDraft,
} from '@/lib/recipe-repository';
import {
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconPlus,
  IconX,
} from './Icons';
import AutoGrowTextarea from './AutoGrowTextarea';

function rowId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function emptyIngredient(): Ingredient {
  return { id: rowId('ingredient'), name: '', amount: '', unit: '' };
}

function emptyStep(): RecipeStep {
  return {
    id: rowId('step'),
    title: '',
    note: '',
    ingredients: [],
  };
}

function initialValue(
  initialRecipe?: Recipe,
  initialDraft?: RecipeDraft,
): RecipeDraft {
  if (initialDraft) {
    return {
      ...initialDraft,
      ingredients:
        initialDraft.ingredients.length > 0
          ? initialDraft.ingredients
          : [emptyIngredient()],
      steps: initialDraft.steps.length > 0 ? initialDraft.steps : [emptyStep()],
    };
  }
  if (initialRecipe) {
    return {
      title: initialRecipe.title,
      description: initialRecipe.description,
      image: initialRecipe.image,
      servings: initialRecipe.servings,
      ingredients: initialRecipe.ingredients,
      steps: initialRecipe.steps,
      sourceUrl: initialRecipe.sourceUrl,
      totalTime: initialRecipe.totalTime,
      prepTime: initialRecipe.prepTime,
      cookTime: initialRecipe.cookTime,
      difficulty: initialRecipe.difficulty,
      tags: initialRecipe.tags,
    };
  }
  return {
    title: '',
    description: '',
    image: '',
    servings: 4,
    ingredients: [emptyIngredient()],
    steps: [emptyStep()],
    sourceUrl: null,
  };
}

export default function RecipeForm({
  initialRecipe,
  initialDraft,
  onCancel,
}: {
  initialRecipe?: Recipe;
  initialDraft?: RecipeDraft;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(() =>
    initialValue(initialRecipe, initialDraft),
  );
  const [showOptional, setShowOptional] = useState(
    () =>
      Boolean(initialRecipe) ||
      Boolean(initialDraft?.image || initialDraft?.description),
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [expandedStepIds, setExpandedStepIds] = useState<
    Set<string | number>
  >(
    () =>
      new Set(
        draft.steps
          .filter(
            (step) =>
              Boolean(step.note) ||
              Boolean(step.timerSeconds) ||
              Boolean(step.ingredientIds?.length),
          )
          .map((step) => step.id),
      ),
  );
  const stepNodesRef = useRef(new Map<string | number, HTMLDivElement>());
  const previousStepPositionsRef = useRef(
    new Map<string | number, DOMRect>(),
  );
  const formKind = initialRecipe
    ? 'edit'
    : initialDraft
      ? 'review'
      : 'manual';

  useLayoutEffect(() => {
    const previousPositions = previousStepPositionsRef.current;
    if (previousPositions.size === 0) return;
    previousStepPositionsRef.current = new Map();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    stepNodesRef.current.forEach((node, id) => {
      const previousPosition = previousPositions.get(id);
      if (!previousPosition) return;
      const offset = previousPosition.top - node.getBoundingClientRect().top;
      if (Math.abs(offset) < 1 || typeof node.animate !== 'function') return;

      node.animate(
        [
          { transform: `translateY(${offset}px)` },
          { transform: 'translateY(0)' },
        ],
        {
          duration: 260,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        },
      );
    });
  }, [draft.steps]);

  const updateIngredient = (
    index: number,
    field: 'name' | 'amount' | 'unit',
    value: string,
  ) => {
    setDraft((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index
          ? { ...ingredient, [field]: value }
          : ingredient,
      ),
    }));
  };

  const updateStep = (index: number, patch: Partial<RecipeStep>) => {
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step, stepIndex) =>
        stepIndex === index ? { ...step, ...patch } : step,
      ),
    }));
  };

  const toggleStepIngredient = (
    stepIndex: number,
    ingredientId: string | number,
  ) => {
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step, index) => {
        if (index !== stepIndex) return step;
        const selected = step.ingredientIds ?? [];
        return {
          ...step,
          ingredientIds: selected.some((id) => id === ingredientId)
            ? selected.filter((id) => id !== ingredientId)
            : [...selected, ingredientId],
        };
      }),
    }));
  };

  const toggleStepDetails = (stepId: string | number) => {
    setExpandedStepIds((current) => {
      const next = new Set(current);
      if (next.has(stepId)) next.delete(stepId);
      else next.add(stepId);
      return next;
    });
  };

  const addStep = () => {
    const step = emptyStep();
    setDraft((current) => ({
      ...current,
      steps: [...current.steps, step],
    }));
    setExpandedStepIds((current) => new Set(current).add(step.id));
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.steps.length) return;
    const positions = new Map<string | number, DOMRect>();
    stepNodesRef.current.forEach((node, id) => {
      positions.set(id, node.getBoundingClientRect());
    });
    previousStepPositionsRef.current = positions;
    setDraft((current) => {
      const steps = [...current.steps];
      [steps[index], steps[target]] = [steps[target], steps[index]];
      return { ...current, steps };
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const ingredients = draft.ingredients.filter((ingredient) =>
        ingredient.name.trim(),
      );
      const validIngredientIds = new Set(
        ingredients.map((ingredient) => String(ingredient.id)),
      );
      const value: RecipeDraft = {
        ...draft,
        ingredients,
        steps: draft.steps
          .filter((step) => step.title.trim())
          .map((step) => ({
            ...step,
            ingredientIds: (step.ingredientIds ?? []).filter((ingredientId) =>
              validIngredientIds.has(String(ingredientId)),
            ),
          })),
      };
      const saved = initialRecipe
        ? recipeRepository.update(initialRecipe.id, value)
        : recipeRepository.create(value);
      router.push(`/recipe/${saved.id}`);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'לא הצלחנו לשמור את המתכון',
      );
      setSaving(false);
    }
  };

  return (
    <form className='recipe-form' onSubmit={handleSubmit}>
      <div className='recipe-form-intro'>
        <span className='flow-step-label'>
          {formKind === 'review'
            ? 'שלב 2 מתוך 2'
            : formKind === 'edit'
              ? 'עריכת מתכון'
              : '3 חלקים קצרים'}
        </span>
        <h2>
          {formKind === 'review'
            ? 'עברו על הפרטים לפני השמירה'
            : formKind === 'edit'
              ? 'עדכנו רק את מה שצריך'
              : 'בואו נבנה את המתכון'}
        </h2>
        <p>
          {formKind === 'review'
            ? 'בדקו את שם המתכון, המרכיבים והשלבים. אפשר לתקן כל פרט.'
            : 'ממלאים פרטים בסיסיים, מוסיפים מרכיבים ולבסוף את שלבי ההכנה.'}
        </p>
      </div>

      <section className='form-section form-section-first'>
        <div className='form-section-title'>
          <span className='form-section-number'>1</span>
          <div>
            <h2>פרטי המתכון</h2>
            <p>שם ומספר מנות הם העיקר. תמונה ותיאור אינם חובה.</p>
          </div>
        </div>
      <label className='field-label'>
        <span>שם המתכון <small>חובה</small></span>
        <input
          className='field-input'
          value={draft.title}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              title: event.target.value,
            }))
          }
          required
        />
      </label>

      <button
        type='button'
        className='optional-fields-toggle'
        aria-expanded={showOptional}
        onClick={() => setShowOptional((value) => !value)}
      >
        <span>תמונה ותיאור</span>
        <small>לא חובה</small>
        <IconChevronDown
          size={18}
          className={showOptional ? 'is-open' : ''}
        />
      </button>

      <div
        className={`optional-fields-shell ${showOptional ? 'is-open' : ''}`}
        aria-hidden={!showOptional}
        inert={showOptional ? undefined : true}
      >
        <div className='optional-fields'>
          <label className='field-label'>
            <span>קישור לתמונה</span>
            <input
              className='field-input'
              type='url'
              inputMode='url'
              dir='ltr'
              placeholder='https://'
              value={draft.image}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  image: event.target.value,
                }))
              }
            />
          </label>

          <label className='field-label'>
            <span>תיאור קצר</span>
            <AutoGrowTextarea
              className='field-input field-textarea'
              placeholder='למשל: ארוחה מהירה לכל המשפחה'
              value={draft.description}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </label>
        </div>
      </div>

      <label className='field-label field-small'>
        <span>מספר מנות <small>חובה</small></span>
        <input
          className='field-input'
          type='number'
          min='1'
          inputMode='numeric'
          value={draft.servings}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              servings: Number(event.target.value),
            }))
          }
          required
        />
      </label>
      </section>

      <section className='form-section'>
        <div className='form-section-header'>
          <div className='form-section-title'>
            <span className='form-section-number'>2</span>
            <div>
              <h2>מרכיבים</h2>
              <p>הוסיפו לפחות מרכיב אחד. כמות ויחידה יכולות להישאר ריקות.</p>
            </div>
          </div>
          <button
            type='button'
            className='secondary-action'
            onClick={() =>
              setDraft((current) => ({
                ...current,
                ingredients: [...current.ingredients, emptyIngredient()],
              }))
            }
          >
            <IconPlus size={17} />
            הוספה
          </button>
        </div>
        <div className='ingredient-edit-head' aria-hidden='true'>
          <span>מרכיב</span>
          <span>כמות</span>
          <span>יחידה</span>
          <span />
        </div>
        {formKind === 'review' && initialDraft?.ingredients.length === 0 && (
          <div className='form-import-notice' role='status'>
            <strong>לא נמצאו מרכיבים בעמוד המקור</strong>
            <span>הוסיפו כאן את המרכיבים החסרים לפני השמירה.</span>
          </div>
        )}
        <div className='ingredient-edit-list'>
          {draft.ingredients.map((ingredient, index) => (
            <div className='ingredient-edit-row' key={ingredient.id}>
              <input
                className='field-input'
                placeholder='למשל: עגבניות'
                aria-label={`שם מרכיב ${index + 1}`}
                value={ingredient.name}
                onChange={(event) =>
                  updateIngredient(index, 'name', event.target.value)
                }
              />
              <input
                className='field-input'
                placeholder='2'
                aria-label={`כמות מרכיב ${index + 1}`}
                value={ingredient.amount}
                onChange={(event) =>
                  updateIngredient(index, 'amount', event.target.value)
                }
              />
              <input
                className='field-input'
                placeholder='יח׳'
                aria-label={`יחידת מרכיב ${index + 1}`}
                value={ingredient.unit}
                onChange={(event) =>
                  updateIngredient(index, 'unit', event.target.value)
                }
              />
              <button
                type='button'
                className='icon-action'
                aria-label={`הסרת מרכיב ${index + 1}`}
                disabled={draft.ingredients.length === 1}
                onClick={() =>
                  setDraft((current) => {
                    const removedId = current.ingredients[index]?.id;
                    return {
                      ...current,
                      ingredients: current.ingredients.filter(
                        (_, ingredientIndex) => ingredientIndex !== index,
                      ),
                      steps: current.steps.map((step) => ({
                        ...step,
                        ingredientIds: (step.ingredientIds ?? []).filter(
                          (ingredientId) => ingredientId !== removedId,
                        ),
                      })),
                    };
                  })
                }
              >
                <IconX size={18} />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className='form-section'>
        <div className='form-section-header'>
          <div className='form-section-title'>
            <span className='form-section-number'>3</span>
            <div>
              <h2>שלבי הכנה</h2>
              <p>כתבו פעולה אחת ברורה בכל שלב, לפי סדר העבודה.</p>
            </div>
          </div>
          <button
            type='button'
            className='secondary-action'
            onClick={addStep}
          >
            <IconPlus size={17} />
            הוספה
          </button>
        </div>
        {formKind === 'review' && draft.ingredients.length > 0 && (
          <div className='form-import-notice' role='status'>
            <strong>כדאי להכין את השלבים גם למצב הבישול</strong>
            <span>
              פתחו “מה צריך בשלב הזה?” כדי לקשר מרכיבים, טיפ וטיימר.
              אפשר להשאיר שלב ללא מרכיבים כשלא צריך להוסיף דבר.
            </span>
          </div>
        )}
        <div className='step-edit-list'>
          {draft.steps.map((step, index) => {
            const detailsOpen = expandedStepIds.has(step.id);
            const selectedIngredientCount = step.ingredientIds?.length ?? 0;
            const detailSummary = [
              selectedIngredientCount > 0
                ? `${selectedIngredientCount} מרכיבים`
                : '',
              step.timerSeconds
                ? `${Math.round(step.timerSeconds / 60)} דקות`
                : '',
              step.note ? 'יש טיפ' : '',
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <div
                className='step-edit-card'
                key={step.id}
                ref={(node) => {
                  if (node) stepNodesRef.current.set(step.id, node);
                  else stepNodesRef.current.delete(step.id);
                }}
              >
                <div className='step-edit-row'>
                  <span className='edit-step-number'>{index + 1}</span>
                  <AutoGrowTextarea
                    className='field-input field-textarea'
                    placeholder='למשל: חממו שמן במחבת על אש בינונית'
                    aria-label={`שלב הכנה ${index + 1}`}
                    value={step.title}
                    onChange={(event) =>
                      updateStep(index, { title: event.target.value })
                    }
                  />
                  <div className='step-order-actions'>
                    <button
                      type='button'
                      className='icon-action'
                      aria-label='העלאת שלב'
                      disabled={index === 0}
                      onClick={() => moveStep(index, -1)}
                    >
                      <IconChevronUp size={18} />
                    </button>
                    <button
                      type='button'
                      className='icon-action'
                      aria-label='הורדת שלב'
                      disabled={index === draft.steps.length - 1}
                      onClick={() => moveStep(index, 1)}
                    >
                      <IconChevronDown size={18} />
                    </button>
                    <button
                      type='button'
                      className='icon-action'
                      aria-label={`הסרת שלב ${index + 1}`}
                      disabled={draft.steps.length === 1}
                      onClick={() => {
                        setExpandedStepIds((current) => {
                          const next = new Set(current);
                          next.delete(step.id);
                          return next;
                        });
                        setDraft((current) => ({
                          ...current,
                          steps: current.steps.filter(
                            (_, stepIndex) => stepIndex !== index,
                          ),
                        }));
                      }}
                    >
                      <IconX size={18} />
                    </button>
                  </div>
                </div>

                <button
                  type='button'
                  className='step-details-toggle'
                  aria-expanded={detailsOpen}
                  aria-controls={`step-details-${step.id}`}
                  onClick={() => toggleStepDetails(step.id)}
                >
                  <span>
                    <strong>מה צריך בשלב הזה?</strong>
                    <small>{detailSummary || 'מרכיבים, טיפ וטיימר'}</small>
                  </span>
                  <IconChevronDown
                    size={18}
                    className={detailsOpen ? 'is-open' : ''}
                  />
                </button>

                <div
                  id={`step-details-${step.id}`}
                  className={`step-details-shell ${detailsOpen ? 'is-open' : ''}`}
                  aria-hidden={!detailsOpen}
                  inert={detailsOpen ? undefined : true}
                >
                  <div className='step-details'>
                    <fieldset className='step-ingredient-picker'>
                      <legend>מרכיבים לשלב</legend>
                      <p>בחרו רק את מה שצריך להיות על השיש עכשיו.</p>
                      <div className='step-ingredient-options'>
                        {draft.ingredients.map(
                          (ingredient, ingredientIndex) => {
                            const selected = (step.ingredientIds ?? []).some(
                              (ingredientId) =>
                                ingredientId === ingredient.id,
                            );
                            return (
                              <label
                                className={`step-ingredient-option ${selected ? 'is-selected' : ''}`}
                                key={ingredient.id}
                              >
                                <input
                                  type='checkbox'
                                  checked={selected}
                                  onChange={() =>
                                    toggleStepIngredient(
                                      index,
                                      ingredient.id,
                                    )
                                  }
                                />
                                <span
                                  className='step-ingredient-check'
                                  aria-hidden='true'
                                >
                                  <IconCheck size={14} />
                                </span>
                                <span className='step-ingredient-option-copy'>
                                  <strong>
                                    {ingredient.name ||
                                      `מרכיב ${ingredientIndex + 1}`}
                                  </strong>
                                  <small>
                                    {ingredient.amount || ingredient.unit
                                      ? `${ingredient.amount} ${ingredient.unit}`
                                      : 'ללא כמות'}
                                  </small>
                                </span>
                              </label>
                            );
                          },
                        )}
                      </div>
                    </fieldset>

                    <div className='step-detail-fields'>
                      <label className='field-label'>
                        <span>
                          טיפ לשלב <small>לא חובה</small>
                        </span>
                        <AutoGrowTextarea
                          className='field-input field-textarea'
                          placeholder='למשל: ערבבו עד שהרוטב מסמיך'
                          aria-label={`טיפ לשלב ${index + 1}`}
                          value={step.note}
                          onChange={(event) =>
                            updateStep(index, { note: event.target.value })
                          }
                        />
                      </label>
                      <label className='field-label step-timer-field'>
                        <span>
                          טיימר בדקות <small>לא חובה</small>
                        </span>
                        <input
                          className='field-input'
                          type='number'
                          min='1'
                          step='1'
                          inputMode='numeric'
                          placeholder='למשל: 10'
                          aria-label={`טיימר לשלב ${index + 1}`}
                          value={
                            step.timerSeconds
                              ? Math.round(step.timerSeconds / 60)
                              : ''
                          }
                          onChange={(event) => {
                            const minutes = Number(event.target.value);
                            updateStep(index, {
                              timerSeconds:
                                minutes > 0
                                  ? Math.round(minutes * 60)
                                  : undefined,
                            });
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {error && (
        <p className='form-error' role='alert'>
          {error}
        </p>
      )}

      <div
        className={`form-footer-actions ${onCancel ? 'has-cancel' : ''}`}
      >
        {onCancel && (
          <button type='button' className='text-action' onClick={onCancel}>
            ביטול וחזרה
          </button>
        )}
        <button type='submit' className='primary-action' disabled={saving}>
          {saving ? 'שומר...' : 'שמירת מתכון'}
        </button>
      </div>
    </form>
  );
}
