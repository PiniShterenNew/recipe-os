export type Ingredient = {
  id: number | string;
  name: string;
  amount: string;
  unit: string;
  image?: string;
  substitution?: string;
};

export type RecipeStep = {
  id: number | string;
  title: string;
  titleLines?: string[];
  note: string;
  ingredientIds?: Array<number | string>;
  ingredients: { amount: string; name: string; image?: string }[];
  timerSeconds?: number;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  image: string;
  servings: number;
  totalTime: string;
  prepTime?: string;
  cookTime?: string;
  difficulty: string;
  tags: string[];
  ingredients: Ingredient[];
  steps: RecipeStep[];
  sourceUrl: string | null;
  createdAt: string;
  updatedAt: string;
  isBuiltIn: boolean;
};

type BuiltInRecipeSeed = Omit<
  Recipe,
  'description' | 'sourceUrl' | 'createdAt' | 'updatedAt' | 'isBuiltIn'
> & {
  subtitle: string;
};

const recipeSeeds: BuiltInRecipeSeed[] = [
  {
    id: "thai-green-curry",
    title: "קארי ירוק תאילנדי",
    subtitle: "קארי קלאסי עם חלב קוקוס ובזיליקום תאילנדי",
    image: "/assets/recipe/curry-hero.png",
    servings: 4,
    totalTime: "35 דקות",
    difficulty: "בינוני",
    tags: ["תאילנדי", "קארי", "חריף"],
    ingredients: [
      { id: 1, name: "חלב קוקוס", amount: "400", unit: "מ״ל", image: "/assets/recipe/coconut-milk.png", substitution: "קרם קוקוס · התאמה ל־350 מ״ל" },
      { id: 2, name: "מחית קארי ירוק", amount: "2", unit: "כפות", image: "/assets/recipe/green-curry-paste.png" },
      { id: 3, name: "חציל תאילנדי", amount: "2", unit: "יח׳" },
      { id: 4, name: "עוף (חזה)", amount: "150", unit: "גרם" },
      { id: 5, name: "רוטב דגים", amount: "1", unit: "כף" },
    ],
    steps: [
      {
        id: 1,
        title: "חממו את המחבת על אש בינונית",
        note: "המתינו עד שהמחבת חמה, אך לא מעשנת.",
        ingredients: [],
      },
      {
        id: 2,
        title: "טגנו את מחית הקארי במשך 2 דקות",
        note: "ערבבו עד שהמחית ריחנית והצבע שלה מעמיק.",
        ingredients: [
          { amount: "2 כפות", name: "מחית קארי ירוק", image: "/assets/recipe/green-curry-paste.png" },
        ],
        timerSeconds: 120,
      },
      {
        id: 3,
        title: "הוסיפו את חלב הקוקוס והביאו לרתיחה עדינה",
        titleLines: ["הוסיפו את", "חלב הקוקוס", "והביאו לרתיחה", "עדינה"],
        note: "ערבבו בעדינות. אל תתנו לרוטב לרתוח חזק.",
        ingredients: [
          { amount: "400 מ״ל", name: "חלב קוקוס", image: "/assets/recipe/coconut-milk.png" },
          { amount: "2 כפות", name: "מחית קארי ירוק", image: "/assets/recipe/green-curry-paste.png" },
        ],
        timerSeconds: 360,
      },
      {
        id: 4,
        title: "הוסיפו את העוף והפלפל החריף",
        note: "בשלו עד שהעוף אטום מבחוץ ומצופה היטב ברוטב.",
        ingredients: [],
        timerSeconds: 480,
      },
      {
        id: 5,
        title: "טעמו ואיזנו את התיבול",
        note: "הוסיפו מעט ליים או מלח רק אם צריך.",
        ingredients: [],
      },
    ],
  },
  {
    id: "shakshuka",
    title: "שקשוקה קלאסית",
    subtitle: "ביצים ברוטב עגבניות חריף עם פלפלים",
    image: "/assets/recipe/curry-hero.png",
    servings: 2,
    totalTime: "25 דקות",
    difficulty: "קל",
    tags: ["ישראלי", "ארוחת בוקר", "צמחוני"],
    ingredients: [
      { id: 1, name: "עגבניות מרוסקות", amount: "400", unit: "גרם" },
      { id: 2, name: "ביצים", amount: "4", unit: "יח׳" },
      { id: 3, name: "פלפל אדום", amount: "1", unit: "יח׳" },
      { id: 4, name: "בצל", amount: "1", unit: "יח׳" },
      { id: 5, name: "שום", amount: "3", unit: "שיניים" },
      { id: 6, name: "כמון", amount: "1", unit: "כפית" },
      { id: 7, name: "פפריקה", amount: "1", unit: "כפית" },
    ],
    steps: [
      { id: 1, title: "חממו שמן זית במחבת עמוקה", note: "אש בינונית-גבוהה.", ingredients: [] },
      { id: 2, title: "טגנו את הבצל והפלפל עד לריכוך", note: "כ-5 דקות עד שהם שקופים.", ingredients: [], timerSeconds: 300 },
      { id: 3, title: "הוסיפו שום ותבלינים וערבבו דקה", note: "עד שמתפזר ניחוח.", ingredients: [], timerSeconds: 60 },
      { id: 4, title: "הוסיפו את העגבניות ובשלו 10 דקות", note: "עד שהרוטב מסמיך.", ingredients: [], timerSeconds: 600 },
      { id: 5, title: "צרו שקעים ושברו לתוכם ביצים", note: "כסו ובשלו עד שהביצים מוכנות.", ingredients: [], timerSeconds: 420 },
    ],
  },
  {
    id: "hummus",
    title: "חומוס ביתי מושלם",
    subtitle: "חומוס קרמי וחלק עם טחינה גולמית",
    image: "/assets/recipe/curry-hero.png",
    servings: 6,
    totalTime: "15 דקות",
    difficulty: "קל",
    tags: ["ישראלי", "טבעוני", "מזון רחוב"],
    ingredients: [
      { id: 1, name: "חומוס מבושל", amount: "400", unit: "גרם" },
      { id: 2, name: "טחינה גולמית", amount: "3", unit: "כפות" },
      { id: 3, name: "מיץ לימון", amount: "2", unit: "כפות" },
      { id: 4, name: "שום", amount: "1", unit: "שן" },
      { id: 5, name: "קרח", amount: "3", unit: "קוביות" },
    ],
    steps: [
      { id: 1, title: "שטפו את החומוס והסירו קליפות", note: "ככל שתסירו יותר קליפות, החומוס יהיה חלק יותר.", ingredients: [] },
      { id: 2, title: "טחנו את כל המרכיבים במעבד מזון", note: "הריצו 3-4 דקות ברציפות.", ingredients: [], timerSeconds: 240 },
      { id: 3, title: "טעמו ותקנו תיבול", note: "הוסיפו מלח, לימון או טחינה לפי הטעם.", ingredients: [] },
    ],
  },
  {
    id: "pasta-aglio",
    title: "פסטה אליו אוליו",
    subtitle: "פסטה איטלקית קלאסית עם שום ופלפל חריף",
    image: "/assets/recipe/curry-hero.png",
    servings: 2,
    totalTime: "20 דקות",
    difficulty: "קל",
    tags: ["איטלקי", "פסטה", "מהיר"],
    ingredients: [
      { id: 1, name: "ספגטי", amount: "200", unit: "גרם" },
      { id: 2, name: "שום", amount: "6", unit: "שיניים" },
      { id: 3, name: "שמן זית", amount: "4", unit: "כפות" },
      { id: 4, name: "פלפל חריף", amount: "1", unit: "יח׳" },
      { id: 5, name: "פטרוזיליה", amount: "1", unit: "חופן" },
    ],
    steps: [
      { id: 1, title: "בשלו את הפסטה במים מלוחים", note: "שמרו כוס ממי הבישול.", ingredients: [], timerSeconds: 600 },
      { id: 2, title: "חממו שמן זית עם שום פרוס דק", note: "אש נמוכה-בינונית, אל תשרפו את השום.", ingredients: [], timerSeconds: 180 },
      { id: 3, title: "הוסיפו פלפל חריף ופסטה מסוננת", note: "ערבבו עם מעט ממי הבישול.", ingredients: [] },
      { id: 4, title: "הגישו עם פטרוזיליה טרייה", note: "תיבלו שמן זית נוסף מעל.", ingredients: [] },
    ],
  },
];

const BUILT_IN_DATE = '2026-01-01T00:00:00.000Z';

export const recipes: Recipe[] = recipeSeeds.map(({ subtitle, ...recipe }) => ({
  ...recipe,
  description: subtitle,
  sourceUrl: null,
  createdAt: BUILT_IN_DATE,
  updatedAt: BUILT_IN_DATE,
  isBuiltIn: true,
}));

export function getRecipe(id: string): Recipe | undefined {
  return recipes.find((r) => r.id === id);
}
