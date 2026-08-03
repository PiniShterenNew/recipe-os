'use client';

import Link from 'next/link';
import type { Recipe } from '@/lib/recipes';
import { IconClock, IconFlame } from './Icons';
import RecipeImage from './RecipeImage';

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link href={`/recipe/${recipe.id}`} className='recipe-card'>
      <div className='card-image-wrap'>
        <RecipeImage
          src={recipe.image}
          alt={recipe.title}
          fill
          className='card-image'
        />
        <div className='card-badge'>
          <IconFlame size={14} />
          {recipe.difficulty}
        </div>
      </div>
      <div className='card-body'>
        <h3 className='card-title'>{recipe.title}</h3>
        <p className='card-subtitle'>{recipe.description}</p>
        <div className='card-meta'>
          {recipe.totalTime && (
            <span className='card-meta-item'>
              <IconClock size={16} />
              {recipe.totalTime}
            </span>
          )}
          <span className='card-meta-item'>
            {recipe.ingredients.length} מרכיבים
          </span>
        </div>
      </div>
    </Link>
  );
}
