import { recipes } from "@/lib/recipes";
import BottomNav from "@/components/BottomNav";
import InstallPrompt from "@/components/InstallPrompt";
import HomeClient from "./HomeClient";
import HomeWrapper from "./HomeWrapper";
import HomeRecipeGrid from "./HomeRecipeGrid";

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
        <HomeRecipeGrid builtinRecipes={recipes} />
      </HomeWrapper>

      <BottomNav />
    </div>
  );
}
