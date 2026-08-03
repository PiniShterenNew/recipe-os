import assert from 'node:assert/strict';
import { extractRecipeFromHtml } from '../lib/recipe-import.ts';

const schema = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      name: 'Example',
    },
    {
      '@type': ['Recipe', 'HowTo'],
      name: 'עוגת לימון',
      description: 'עוגה פשוטה',
      image: [{ url: 'https://example.com/cake.jpg' }],
      recipeYield: '8 מנות',
      recipeIngredient: ['2 כוסות קמח', '1 לימון'],
      recipeInstructions: [
        {
          '@type': 'HowToStep',
          text: 'מערבבים את הקמח',
          description: 'עוצרים כשהבלילה אחידה',
          performTime: 'PT2M',
        },
        { '@type': 'HowToStep', name: 'אופים 30 דקות' },
      ],
      prepTime: 'PT15M',
      cookTime: 'PT30M',
      totalTime: 'PT45M',
    },
  ],
});

const html = `
<!doctype html>
<html>
  <head>
    <script type='application/ld+json'>${schema}</script>
  </head>
</html>
`;

const recipe = extractRecipeFromHtml(html, 'https://example.com/recipe');
assert.equal(recipe.title, 'עוגת לימון');
assert.equal(recipe.servings, 8);
assert.equal(recipe.ingredients.length, 2);
assert.equal(recipe.ingredients[0].name, 'קמח');
assert.equal(recipe.steps.length, 2);
assert.deepEqual(recipe.steps[0].ingredientIds, ['ingredient-1']);
assert.equal(recipe.steps[0].note, 'עוצרים כשהבלילה אחידה');
assert.equal(recipe.steps[0].timerSeconds, 120);
assert.equal(recipe.steps[1].title, 'אופים 30 דקות');
assert.equal(recipe.totalTime, '45 דקות');
assert.equal(recipe.sourceUrl, 'https://example.com/recipe');

assert.throws(
  () =>
    extractRecipeFromHtml(
      `<script type='application/ld+json'>${JSON.stringify({ '@type': 'Article' })}</script>`,
      'https://example.com/article',
    ),
  /לא נמצא מתכון מובנה/,
);

process.stdout.write('recipe import extraction: passed');
