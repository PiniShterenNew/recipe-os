import { recipes } from "@/lib/recipes";
import RecipeCard from "@/components/RecipeCard";
import BottomNav from "@/components/BottomNav";
import InstallPrompt from "@/components/InstallPrompt";
import HomeClient from "./HomeClient";

export default function HomePage() {
  const allTags = Array.from(new Set(recipes.flatMap((r) => r.tags)));

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="header-title">
          Recipe<span className="header-accent">OS</span>
        </span>
      </header>

      <section className="home-hero">
        <p className="home-greeting">שלום, שף</p>
        <h1 className="home-title">מה מבשלים היום?</h1>
        <p className="home-subtitle">
          כל המתכונים האהובים במקום אחד, עם מצב בישול חכם
        </p>
      </section>

      <HomeClient recipes={recipes} tags={allTags} />

      <InstallPrompt />

      <section>
        <div className="section-header">
          <h2 className="section-title">כל המתכונים</h2>
        </div>
        <div className="recipe-grid">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      </section>

      <BottomNav />
    </div>
  );
}
