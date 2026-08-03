import type { Ingredient, RecipeStep } from './recipes';
import type { RecipeDraft } from './recipe-repository';

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

function hasRecipeType(value: JsonObject) {
  const type = value['@type'];
  return type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'));
}

function findRecipeSchema(value: unknown): JsonObject | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipeSchema(item);
      if (found) return found;
    }
    return null;
  }
  const object = asObject(value);
  if (!object) return null;
  if (hasRecipeType(object)) return object;
  for (const child of Object.values(object)) {
    const found = findRecipeSchema(child);
    if (found) return found;
  }
  return null;
}

function parseJsonLdScripts(html: string) {
  const scripts: unknown[] = [];
  const pattern =
    /<script\b[^>]*type\s*=\s*[\x22']application\/ld\+json[\x22'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(pattern)) {
    const source = match[1]
      .trim()
      .replace(/&quot;/g, String.fromCharCode(34))
      .replace(/&#34;/g, String.fromCharCode(34))
      .replace(/&amp;/g, '&');
    if (!source) continue;
    try {
      scripts.push(JSON.parse(source));
    } catch {}
  }
  return scripts;
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanText(value: unknown) {
  return text(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:li|p|div)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;|&#34;/gi, String.fromCharCode(34))
    .replace(/&#39;|&apos;/gi, String.fromCharCode(39))
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function ingredientValues(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.flatMap(ingredientValues);

  if (typeof value === 'string') {
    return cleanText(value)
      .split(/\r?\n|(?:^|\s)[•●▪]\s*/)
      .map((ingredient) => ingredient.trim())
      .filter(Boolean);
  }

  const object = asObject(value);
  if (!object) return [];

  for (const key of [
    '@list',
    'itemListElement',
    'recipeIngredient',
    'recipeIngredients',
    'ingredients',
    'item',
  ]) {
    if (key in object) return ingredientValues(object[key]);
  }

  const indexedEntries = Object.entries(object)
    .filter(([key]) => /^\d+$/.test(key))
    .sort(([first], [second]) => Number(first) - Number(second));
  if (indexedEntries.length > 0) {
    return indexedEntries.flatMap(([, ingredient]) =>
      ingredientValues(ingredient),
    );
  }

  const hasIngredientText =
    cleanText(object.text) ||
    cleanText(object.name) ||
    cleanText(object.value) ||
    cleanText(object['@value']);
  return hasIngredientText ? [object] : [];
}

function imageUrl(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const url = imageUrl(item);
      if (url) return url;
    }
    return '';
  }
  const object = asObject(value);
  if (!object) return '';
  return text(object.url) || text(object.contentUrl);
}

function servings(value: unknown) {
  if (typeof value === 'number' && value > 0) return Math.round(value);
  const match = text(value).match(/\d+/);
  return match ? Math.max(1, Number(match[0])) : 1;
}

function parseIngredient(value: unknown, index: number): Ingredient | null {
  const object = asObject(value);
  if (object) {
    const writtenIngredient = cleanText(object.text);
    const ingredientName = cleanText(object.name);
    const propertyValue =
      cleanText(object.value) || cleanText(object['@value']);
    const source = writtenIngredient || ingredientName || propertyValue;
    if (!source) return null;

    const amount =
      cleanText(object.amount) ||
      cleanText(object.quantity) ||
      (ingredientName && propertyValue ? propertyValue : '');
    const unit =
      cleanText(object.unitText) ||
      cleanText(object.unitCode) ||
      cleanText(object.unit);

    if (amount || unit) {
      return {
        id: `ingredient-${index + 1}`,
        name: writtenIngredient || ingredientName || propertyValue,
        amount,
        unit,
      };
    }

    return parseIngredient(source, index);
  }

  const source = cleanText(value);
  if (!source) return null;
  const match = source.match(/^([\d.,/¼½¾⅓⅔⅛⅜⅝⅞-]+)\s+(.+)$/);

  if (!match) {
    return {
      id: `ingredient-${index + 1}`,
      name: source,
      amount: '',
      unit: '',
    };
  }

  const amount = match[1].trim();
  const remainder = match[2].trim();
  const [possibleUnit, ...nameParts] = remainder.split(/\s+/);
  const name = nameParts.length > 0 ? nameParts.join(' ') : possibleUnit;
  const unit = nameParts.length > 0 ? possibleUnit : '';
  return {
    id: `ingredient-${index + 1}`,
    name,
    amount,
    unit,
  };
}

type ImportedInstruction = {
  title: string;
  note: string;
  timerSeconds?: number;
};

function durationSeconds(value: unknown) {
  const source = text(value);
  if (!source) return undefined;
  const match = source.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i,
  );
  if (!match) return undefined;
  const seconds =
    Number(match[1] ?? 0) * 24 * 60 * 60 +
    Number(match[2] ?? 0) * 60 * 60 +
    Number(match[3] ?? 0) * 60 +
    Number(match[4] ?? 0);
  return seconds > 0 ? seconds : undefined;
}

function instructionSteps(value: unknown): ImportedInstruction[] {
  if (typeof value === 'string') {
    const normalized = cleanText(value);
    return normalized ? [{ title: normalized, note: '' }] : [];
  }
  if (Array.isArray(value)) return value.flatMap(instructionSteps);
  const object = asObject(value);
  if (!object) return [];
  if (object.itemListElement) {
    return instructionSteps(object.itemListElement);
  }
  const instruction = cleanText(object.text) || cleanText(object.name);
  if (!instruction) return [];
  const description = cleanText(object.description);
  const timerSeconds = durationSeconds(
    object.performTime ?? object.totalTime ?? object.duration,
  );
  return [
    {
      title: instruction,
      note: description && description !== instruction ? description : '',
      ...(timerSeconds ? { timerSeconds } : {}),
    },
  ];
}

function durationLabel(value: unknown) {
  const source = text(value);
  if (!source) return '';
  const match = source.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i,
  );
  if (!match) return source;
  const minutes =
    Number(match[1] ?? 0) * 24 * 60 +
    Number(match[2] ?? 0) * 60 +
    Number(match[3] ?? 0) +
    Math.ceil(Number(match[4] ?? 0) / 60);
  return minutes > 0 ? `${minutes} דקות` : source;
}

export function extractRecipeFromHtml(
  html: string,
  sourceUrl: string,
): RecipeDraft {
  const schemas = parseJsonLdScripts(html);
  let schema: JsonObject | null = null;
  for (const value of schemas) {
    schema = findRecipeSchema(value);
    if (schema) break;
  }
  if (!schema) {
    throw new Error('לא נמצא מתכון מובנה בעמוד הזה');
  }

  const title = text(schema.name) || text(schema.headline);
  if (!title) {
    throw new Error('המתכון בעמוד אינו כולל שם');
  }

  const ingredients = ingredientValues(
    schema.recipeIngredient ??
      schema.recipeIngredients ??
      schema.ingredients,
  )
    .map(parseIngredient)
    .filter((ingredient): ingredient is Ingredient => ingredient !== null);
  const steps: RecipeStep[] = instructionSteps(schema.recipeInstructions).map(
    (instruction, index) => {
      const normalizedTitle = instruction.title.toLocaleLowerCase('he');
      const ingredientIds = ingredients
        .filter((ingredient) => {
          const normalizedName = ingredient.name
            .trim()
            .toLocaleLowerCase('he');
          return (
            normalizedName.length >= 2 &&
            normalizedTitle.includes(normalizedName)
          );
        })
        .map((ingredient) => ingredient.id);

      return {
        id: `step-${index + 1}`,
        title: instruction.title,
        note: instruction.note,
        ingredientIds,
        ingredients: [],
        ...(instruction.timerSeconds
          ? { timerSeconds: instruction.timerSeconds }
          : {}),
      };
    },
  );

  return {
    title,
    description: text(schema.description),
    image: imageUrl(schema.image),
    servings: servings(schema.recipeYield),
    ingredients,
    steps,
    sourceUrl,
    totalTime: durationLabel(schema.totalTime),
    prepTime: durationLabel(schema.prepTime) || undefined,
    cookTime: durationLabel(schema.cookTime) || undefined,
  };
}
