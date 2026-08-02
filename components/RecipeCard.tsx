"use client";

import Link from "next/link";
import Image from "next/image";
import type { Recipe } from "@/lib/recipes";
import { IconClock, IconFlame } from "./Icons";

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link href={`/recipe/${recipe.id}`} className="recipe-card">
      <div className="card-image-wrap">
        <Image
          src={recipe.image}
          alt={recipe.title}
          fill
          sizes="(max-width: 540px) 100vw, (max-width: 900px) 50vw, 25vw"
          className="card-image"
          style={{ objectFit: "cover" }}
        />
        <div className="card-badge">
          <IconFlame size={14} />
          {recipe.difficulty}
        </div>
      </div>
      <div className="card-body">
        <h3 className="card-title">{recipe.title}</h3>
        <p className="card-subtitle">{recipe.subtitle}</p>
        <div className="card-meta">
          <span className="card-meta-item">
            <IconClock size={16} />
            {recipe.totalTime}
          </span>
          <span className="card-meta-item">
            {recipe.ingredients.length} מרכיבים
          </span>
        </div>
      </div>
    </Link>
  );
}
