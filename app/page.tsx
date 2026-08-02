import { recipes } from "@/lib/recipes";
import RecipeCard from "@/components/RecipeCard";
import BottomNav from "@/components/BottomNav";
import InstallPrompt from "@/components/InstallPrompt";
import HomeClient from "./HomeClient";
import HomeWrapper from "./HomeWrapper";

export default function HomePage() {
  const allTags = Array.from(new Set(recipes.flatMap((r) => r.tags)));

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="header-title">
          Recipe<span className="header-accent">OS</span>
        </span>
      </header>

      <HomeWrapper greeting={null}>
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
      </HomeWrapper>

      <BottomNav />
    </div>
  );
}
