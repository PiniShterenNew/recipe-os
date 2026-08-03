'use client';

import { FormEvent, useState } from 'react';
import BottomNav from '@/components/BottomNav';
import RecipeForm from '@/components/RecipeForm';
import { IconChef, IconDownload } from '@/components/Icons';
import type { RecipeDraft } from '@/lib/recipe-repository';

type Mode = 'import' | 'manual' | 'review';

export default function AddRecipeClient() {
  const [mode, setMode] = useState<Mode>('import');
  const [url, setUrl] = useState('');
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const importRecipe = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/import-recipe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const payload = (await response.json()) as {
        recipe?: RecipeDraft;
        error?: string;
      };
      if (!response.ok || !payload.recipe) {
        throw new Error(payload.error || 'לא הצלחנו לייבא את המתכון');
      }
      setDraft(payload.recipe);
      setMode('review');
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : 'לא הצלחנו לייבא את המתכון',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='app-shell library-page'>
      <header className='app-header'>
        <h1 className='header-title'>
          {mode === 'review'
            ? 'בדיקת המתכון'
            : mode === 'manual'
              ? 'הוספה ידנית'
              : 'הוספת מתכון'}
        </h1>
      </header>

      <main className='library-content form-page-content'>
        {mode === 'import' ? (
          <div className='add-recipe-start'>
            <section className='add-method-picker' aria-labelledby='add-method-title'>
              <div>
                <h2 id='add-method-title'>איך תרצו להוסיף?</h2>
                <p>אפשר להתחיל מקישור או להקליד את המתכון בעצמכם.</p>
              </div>
              <div className='add-method-options' role='group' aria-label='דרך הוספת מתכון'>
                <button
                  type='button'
                  className='add-method-option active'
                  aria-pressed='true'
                  onClick={() => setMode('import')}
                >
                  <span className='add-method-icon' aria-hidden='true'>
                    <IconDownload size={22} />
                  </span>
                  <span>
                    <strong>ייבוא מקישור</strong>
                    <small>הדרך המהירה</small>
                  </span>
                </button>
                <button
                  type='button'
                  className='add-method-option'
                  aria-pressed='false'
                  onClick={() => {
                    setError('');
                    setMode('manual');
                  }}
                >
                  <span className='add-method-icon' aria-hidden='true'>
                    <IconChef size={22} />
                  </span>
                  <span>
                    <strong>הזנה ידנית</strong>
                    <small>שלושה חלקים פשוטים</small>
                  </span>
                </button>
              </div>
            </section>

            <section className='import-panel'>
              <div>
                <span className='flow-step-label'>שלב 1 מתוך 2</span>
                <h2>הדביקו קישור למתכון</h2>
                <p>
                  נייבא את הפרטים ונעביר אתכם לבדיקה. שום דבר לא נשמר
                  אוטומטית.
                </p>
              </div>
              <form onSubmit={importRecipe}>
                <label className='field-label'>
                  <span>קישור לעמוד המתכון</span>
                  <input
                    className='field-input'
                    type='url'
                    inputMode='url'
                    dir='ltr'
                    placeholder='https://example.com/recipe'
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    required
                  />
                </label>
                {error && (
                  <div className='form-error form-error-panel' role='alert'>
                    <strong>לא הצלחנו לייבא.</strong>
                    <span>{error}</span>
                    <button
                      type='button'
                      className='error-recovery-action'
                      onClick={() => {
                        setError('');
                        setMode('manual');
                      }}
                    >
                      מעבר להזנה ידנית
                    </button>
                  </div>
                )}
                <button
                  type='submit'
                  className='primary-action'
                  disabled={loading}
                >
                  {loading ? 'מייבא את המתכון...' : 'ייבוא מתכון'}
                </button>
              </form>
            </section>
          </div>
        ) : (
          <RecipeForm
            key={mode === 'review' ? draft?.sourceUrl ?? 'review' : 'manual'}
            initialDraft={draft ?? undefined}
            onCancel={() => {
              setDraft(null);
              setMode('import');
            }}
          />
        )}
      </main>

      <BottomNav />
    </div>
  );
}
