import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CaretDown,
  CaretUp,
  Check,
  Clock,
  DotsSixVertical,
  Info,
  Lightning,
  LinkSimple,
  List,
  Microphone,
  Minus,
  Pause,
  PencilSimple,
  Play,
  Plus,
  Sparkle,
  Timer,
  X,
} from "@phosphor-icons/react";
import { BottomSheet, KeyboardInput, MobileScroll, useKeyboard } from "./mobile";

type Ingredient = {
  amount: string;
  name: string;
  image: string;
};

type EditableIngredient = {
  id: number;
  name: string;
  amount: string;
  unit: string;
  substitution?: string;
};

type RecipeStep = {
  id: number;
  title: string;
  titleLines?: string[];
  note: string;
  ingredients: Ingredient[];
  timerSeconds?: number;
};

const steps: RecipeStep[] = [
  {
    id: 3,
    title: "חממו את המחבת על אש בינונית",
    note: "המתינו עד שהמחבת חמה, אך לא מעשנת.",
    ingredients: [],
  },
  {
    id: 4,
    title: "טגנו את מחית הקארי במשך 2 דקות",
    note: "ערבבו עד שהמחית ריחנית והצבע שלה מעמיק.",
    ingredients: [
      { amount: "2 כפות", name: "מחית קארי ירוק", image: "/assets/recipe/green-curry-paste.png" },
    ],
    timerSeconds: 120,
  },
  {
    id: 5,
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
    id: 6,
    title: "הוסיפו את העוף והפלפל החריף",
    note: "בשלו עד שהעוף אטום מבחוץ ומצופה היטב ברוטב.",
    ingredients: [],
    timerSeconds: 480,
  },
  {
    id: 7,
    title: "טעמו ואיזנו את התיבול",
    note: "הוסיפו מעט ליים או מלח רק אם צריך.",
    ingredients: [],
  },
];

const initialIngredients: EditableIngredient[] = [
  { id: 1, name: "חלב קוקוס", amount: "400", unit: "מ״ל", substitution: "קרם קוקוס · התאמה ל־350 מ״ל" },
  { id: 2, name: "מחית קארי ירוק", amount: "2", unit: "כפות" },
  { id: 3, name: "חציל תאילנדי", amount: "2", unit: "יח׳" },
  { id: 4, name: "עוף (חזה)", amount: "150", unit: "גרם" },
  { id: 5, name: "רוטב דגים", amount: "1", unit: "כף" },
];

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

export default function Prototype() {
  const [screen, setScreen] = useState<"editor" | "cooking">("editor");

  useEffect(() => {
    const resetDeviceViewport = () => {
      const deviceScreen = document.querySelector<HTMLElement>(".device-screen");
      if (deviceScreen) deviceScreen.scrollTop = 0;
    };
    resetDeviceViewport();
    window.requestAnimationFrame(resetDeviceViewport);
  }, [screen]);

  return (
    <div className="recipe-app" dir="rtl">
      {screen === "editor" ? (
        <RecipeEditor onStartCooking={() => setScreen("cooking")} />
      ) : (
        <CookingMode onExit={() => setScreen("editor")} />
      )}
    </div>
  );
}

function RecipeEditor({ onStartCooking }: { onStartCooking: () => void }) {
  const keyboard = useKeyboard();
  const [servings, setServings] = useState(4);
  const [tab, setTab] = useState<"ingredients" | "steps">("ingredients");
  const [ingredients, setIngredients] = useState(initialIngredients);
  const [substitutionOpen, setSubstitutionOpen] = useState(true);
  const [suggestion, setSuggestion] = useState<"open" | "accepted" | "dismissed">("open");
  const [saved, setSaved] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [draft, setDraft] = useState({ name: "", amount: "", unit: "" });

  useEffect(() => {
    if (editId !== null) return;
    window.requestAnimationFrame(() => {
      const deviceScreen = document.querySelector<HTMLElement>(".device-screen");
      if (deviceScreen) deviceScreen.scrollTop = 0;
    });
  }, [editId]);

  const openIngredient = (ingredient: EditableIngredient) => {
    setDraft({ name: ingredient.name, amount: ingredient.amount, unit: ingredient.unit });
    setEditId(ingredient.id);
  };

  const addIngredient = () => {
    const id = Math.max(0, ...ingredients.map((ingredient) => ingredient.id)) + 1;
    setDraft({ name: "", amount: "", unit: "" });
    setEditId(id);
  };

  const saveIngredient = () => {
    if (!draft.name.trim()) return;
    setIngredients((current) => {
      const exists = current.some((ingredient) => ingredient.id === editId);
      if (exists) {
        return current.map((ingredient) => ingredient.id === editId ? { ...ingredient, ...draft } : ingredient);
      }
      return [...current, { id: editId ?? Date.now(), ...draft }];
    });
    keyboard.hide();
    setEditId(null);
  };

  return (
    <>
      <MobileScroll className="app-screen editor-scroll">
        <main className="editor-screen" aria-label="עריכת מתכון">
          <header className="editor-hero">
            <img src="/assets/recipe/curry-hero.png" alt="קארי ירוק תאילנדי" draggable={false} />
            <div className="editor-hero-shade" aria-hidden="true" />
            <div className="editor-toolbar">
              <button type="button" className="icon-action" aria-label="חזרה">
                <ArrowRight size={27} weight="regular" />
              </button>
              <span>עריכת מתכון</span>
              <button
                type="button"
                className={`save-action ${saved ? "is-saved" : ""}`}
                onClick={() => setSaved(true)}
              >
                {saved ? <Check size={18} weight="bold" /> : null}
                {saved ? "נשמר" : "שמור"}
              </button>
            </div>
            <div className="editor-title">
              <h1>קארי ירוק תאילנדי</h1>
              <div className="serving-control" aria-label="מספר מנות">
                <button type="button" aria-label="הפחתת מנה" onClick={() => setServings((value) => Math.max(1, value - 1))}>
                  <Minus size={18} />
                </button>
                <strong>{servings} מנות</strong>
                <button type="button" aria-label="הוספת מנה" onClick={() => setServings((value) => value + 1)}>
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </header>

          <div className="editor-tabs" role="tablist" aria-label="חלקי המתכון">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "ingredients"}
              className={tab === "ingredients" ? "is-active" : ""}
              onClick={() => setTab("ingredients")}
            >
              מרכיבים
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "steps"}
              className={tab === "steps" ? "is-active" : ""}
              onClick={() => setTab("steps")}
            >
              שלבים
            </button>
          </div>

          {tab === "ingredients" ? (
            <section className="editor-body ingredients-editor">
              <div className="ingredient-head" aria-hidden="true">
                <span>מרכיב</span>
                <span>כמות</span>
                <span>יחידה</span>
                <span />
              </div>
              <div className="editable-list">
                {ingredients.map((ingredient) => (
                  <div className="editable-item" key={ingredient.id}>
                    <div className="editable-row">
                      <DotsSixVertical size={21} weight="bold" className="drag-icon" />
                      <strong>{ingredient.name}</strong>
                      <span>{ingredient.amount}</span>
                      <span>{ingredient.unit}</span>
                      <button type="button" aria-label={`עריכת ${ingredient.name}`} onClick={() => openIngredient(ingredient)}>
                        <PencilSimple size={20} />
                      </button>
                    </div>
                    {ingredient.substitution ? (
                      <button
                        type="button"
                        className="substitution-row"
                        aria-expanded={substitutionOpen}
                        onClick={() => setSubstitutionOpen((value) => !value)}
                      >
                        <Info size={20} />
                        <span><b>חלופה:</b> {substitutionOpen ? ingredient.substitution : "קרם קוקוס"}</span>
                        {substitutionOpen ? <CaretUp size={18} /> : <CaretDown size={18} />}
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              <button type="button" className="add-row" onClick={addIngredient}>
                <Plus size={21} />
                הוספת מרכיב
              </button>

              <ActiveStep suggestion={suggestion} setSuggestion={setSuggestion} />
            </section>
          ) : (
            <section className="editor-body steps-editor">
              <p className="section-kicker">3 שלבים מחוברים למרכיבים</p>
              <ActiveStep suggestion={suggestion} setSuggestion={setSuggestion} expanded />
              <button type="button" className="collapsed-step">
                <span className="step-bubble">3</span>
                <span><strong>הוסיפו את החציל ובשלו עד לריכוך</strong><small>8 דקות · 2 מרכיבים מקושרים</small></span>
                <CaretDown size={20} />
              </button>
              <button type="button" className="add-row"><Plus size={21} />הוספת שלב</button>
            </section>
          )}
        </main>
      </MobileScroll>

      <div className="editor-footer">
        <button type="button" onClick={() => { keyboard.hide(); onStartCooking(); }}>
          <span>התחל בישול</span>
          <ArrowLeft size={26} weight="bold" />
        </button>
      </div>

      <BottomSheet
        open={editId !== null}
        onOpenChange={(open) => { if (!open) setEditId(null); }}
        title={ingredients.some((ingredient) => ingredient.id === editId) ? "עריכת מרכיב" : "מרכיב חדש"}
        description="הכמות תותאם אוטומטית כשמשנים את מספר המנות"
        snap={0.6}
      >
        <div className="ingredient-form" dir="rtl">
          <label>
            <span>שם המרכיב</span>
            <KeyboardInput value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="למשל: חלב קוקוס" />
          </label>
          <div className="form-pair">
            <label><span>כמות</span><KeyboardInput value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} /></label>
            <label><span>יחידה</span><KeyboardInput value={draft.unit} onChange={(event) => setDraft({ ...draft, unit: event.target.value })} /></label>
          </div>
          <button type="button" className="form-save" onClick={saveIngredient}>שמירת מרכיב</button>
        </div>
      </BottomSheet>
    </>
  );
}

function ActiveStep({
  suggestion,
  setSuggestion,
  expanded = false,
}: {
  suggestion: "open" | "accepted" | "dismissed";
  setSuggestion: (value: "open" | "accepted" | "dismissed") => void;
  expanded?: boolean;
}) {
  return (
    <section className={`active-step-card ${expanded ? "is-expanded" : ""}`} aria-label="שלב פעיל">
      <div className="active-step-line" aria-hidden="true" />
      <span className="active-step-number">2</span>
      <div className="active-step-copy">
        <div className="active-step-label"><span>שלב פעיל</span><i /></div>
        <h2>הוסיפו את חלב הקוקוס והביאו לרתיחה עדינה</h2>
        <div className="step-duration"><Clock size={20} /><span>6 דקות</span></div>
        <p>משתמש במרכיבים:</p>
        <div className="linked-ingredients">
          <button type="button"><LinkSimple size={17} />חלב קוקוס</button>
          <button type="button"><LinkSimple size={17} />מחית קארי ירוק</button>
        </div>
      </div>
      {suggestion === "open" ? (
        <div className="ai-suggestion">
          <Sparkle size={22} weight="duotone" />
          <div><small>הצעת AI</small><p>אם משתמשים בקרם, להפחית מלח בשלב הבא</p></div>
          <div className="ai-actions">
            <button type="button" onClick={() => setSuggestion("accepted")}><Check size={18} />קבל</button>
            <button type="button" onClick={() => setSuggestion("dismissed")}><X size={18} />דלג</button>
          </div>
        </div>
      ) : (
        <button type="button" className="suggestion-result" onClick={() => setSuggestion("open")}>
          {suggestion === "accepted" ? <Check size={18} /> : <X size={18} />}
          {suggestion === "accepted" ? "ההצעה נוספה לשלב הבא" : "ההצעה הוסתרה"}
        </button>
      )}
    </section>
  );
}

function CookingMode({ onExit }: { onExit: () => void }) {
  const [stepIndex, setStepIndex] = useState(2);
  const [ingredientsOpen, setIngredientsOpen] = useState(true);
  const [awake, setAwake] = useState(true);
  const [listening, setListening] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(steps[2].timerSeconds ?? 0);
  const voiceTimeout = useRef<number | null>(null);

  const step = steps[stepIndex];
  const previous = steps[stepIndex - 1];
  const next = steps[stepIndex + 1];

  useEffect(() => {
    setTimerRunning(false);
    setTimerSeconds(step.timerSeconds ?? 0);
  }, [step.id]);

  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((value) => {
        if (value <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  useEffect(() => () => {
    if (voiceTimeout.current) window.clearTimeout(voiceTimeout.current);
  }, []);

  const goNext = () => setStepIndex((index) => Math.min(index + 1, steps.length - 1));
  const goBack = () => setStepIndex((index) => Math.max(index - 1, 0));

  const simulateVoice = () => {
    if (voiceTimeout.current) window.clearTimeout(voiceTimeout.current);
    setListening(true);
    voiceTimeout.current = window.setTimeout(() => {
      setListening(false);
      goNext();
    }, 1400);
  };

  return (
    <>
      <img className="cooking-background" src="/assets/recipe/curry-hero.png" alt="" aria-hidden="true" draggable={false} />
      <div className="cooking-background-shade" aria-hidden="true" />
      <MobileScroll className="app-screen cooking-scroll">
        <main className="cooking-screen" aria-label="מצב בישול פעיל">
          <header className="topbar">
            <button className="menu-button" type="button" aria-label="פתיחת תפריט" onClick={() => setMenuOpen(true)}>
              <List size={24} weight="bold" />
            </button>
            <div className="recipe-heading">
              <h1>קארי ירוק תאילנדי</h1>
              <p>שלב {step.id} מתוך 8</p>
            </div>
            <button className={`awake-control ${awake ? "is-on" : ""}`} type="button" aria-pressed={awake} onClick={() => setAwake((value) => !value)}>
              <Lightning size={17} weight="fill" />
              <span>{awake ? "פעיל תמיד" : "כיבוי רגיל"}</span>
              <i aria-hidden="true" />
            </button>
          </header>

          <section className="step-layout" aria-live="polite">
            <div className="step-copy">
              {previous ? <div className="previous-step"><strong>הושלם</strong><span>{previous.title}</span></div> : null}
              <div className="current-step">
                <h2 className={step.titleLines ? "has-lines" : undefined}>
                  {step.titleLines ? step.titleLines.map((line) => <span key={line}>{line}</span>) : step.title}
                </h2>
                <p>{step.note}</p>
              </div>
              {next ? <div className="next-step-preview"><span>{next.title}</span></div> : <div className="next-step-preview"><span>המנה מוכנה להגשה</span></div>}
            </div>
            <aside className="step-path" aria-label="התקדמות במתכון">
              <div className="path-line" aria-hidden="true" />
              {previous ? <span className="path-node path-complete"><Check size={15} weight="bold" /></span> : null}
              <span className="path-number path-previous">{previous?.id ?? step.id - 1}</span>
              <span className="path-number path-current">{step.id}</span>
              <span className="path-number path-next">{next?.id ?? step.id + 1}</span>
            </aside>
          </section>

          <section className={`counter-section ${ingredientsOpen ? "is-open" : ""}`}>
            <button className="section-toggle" type="button" aria-expanded={ingredientsOpen} onClick={() => setIngredientsOpen((value) => !value)}>
              {ingredientsOpen ? <CaretUp size={22} weight="bold" /> : <CaretDown size={22} weight="bold" />}
              <span>מה על השיש עכשיו</span>
            </button>
            {ingredientsOpen ? (
              <div className="ingredient-list">
                {step.ingredients.length ? step.ingredients.map((ingredient) => (
                  <div className="ingredient-row" key={`${step.id}-${ingredient.name}`}>
                    <img src={ingredient.image} alt="" draggable={false} />
                    <div><strong>{ingredient.amount}</strong><span>{ingredient.name}</span></div>
                  </div>
                )) : <p className="empty-counter">לא צריך להוסיף מרכיבים בשלב הזה.</p>}
              </div>
            ) : null}
          </section>

          {step.timerSeconds ? (
            <button className={`timer-control ${timerRunning ? "is-running" : ""}`} type="button" aria-label={timerRunning ? "השהיית הטיימר" : "הפעלת הטיימר"} onClick={() => setTimerRunning((value) => !value)}>
              <span className="timer-arrow"><ArrowLeft size={20} /></span>
              <strong>{formatTime(timerSeconds)}</strong><span>רתיחה</span>
              {timerRunning ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
              <Timer size={23} weight="duotone" />
            </button>
          ) : null}
        </main>
      </MobileScroll>

      <nav className="cooking-actions" aria-label="פעולות שלב">
        <button className="action action-next" type="button" onClick={goNext} disabled={!next}><ArrowLeft size={31} weight="bold" /><span>הבא</span></button>
        <button className={`action action-voice ${listening ? "is-listening" : ""}`} type="button" onClick={simulateVoice}>
          {listening ? <X size={27} /> : <Microphone size={31} weight="regular" />}
          <span>{listening ? "מקשיב…" : "אפשר גם לדבר"}</span>
          <small>{listening ? "אמרו: השלב הבא" : "הבא, חזור או טיימר"}</small>
        </button>
        <button className="action action-back" type="button" onClick={goBack} disabled={!previous}><ArrowRight size={28} weight="bold" /><span>חזור</span></button>
      </nav>

      <BottomSheet open={menuOpen} onOpenChange={setMenuOpen} title="אפשרויות בישול" description="כל מה שצריך בלי לצאת מהמתכון" snap={0.55}>
        <div className="menu-options" dir="rtl">
          <button type="button" onClick={() => { setAwake((value) => !value); setMenuOpen(false); }}><Lightning size={22} /><span>{awake ? "אפשר למסך להיכבות" : "להשאיר את המסך דולק"}</span></button>
          <button type="button" onClick={() => { setIngredientsOpen(true); setMenuOpen(false); }}><CaretUp size={22} /><span>הצגת המרכיבים של השלב</span></button>
          <button type="button" onClick={() => { setMenuOpen(false); onExit(); }}><PencilSimple size={22} /><span>חזרה לעריכת המתכון</span></button>
          <button type="button" onClick={() => setMenuOpen(false)}><X size={22} /><span>סגירת התפריט</span></button>
        </div>
      </BottomSheet>
    </>
  );
}
