'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  IconChef,
  IconHome,
  IconPlus,
  IconSearch,
  IconUser,
} from './Icons';

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className='bottom-nav' aria-label='ניווט ראשי'>
      <span className='nav-brand' aria-hidden='true'>
        Recipe<span>OS</span>
      </span>
      <Link
        href='/'
        className={`nav-item nav-home ${pathname === '/' ? 'active' : ''}`}
        aria-current={pathname === '/' ? 'page' : undefined}
      >
        <IconHome />
        <span>בית</span>
      </Link>
      <Link
        href='/search'
        className={`nav-item nav-search ${pathname === '/search' ? 'active' : ''}`}
        aria-current={pathname === '/search' ? 'page' : undefined}
      >
        <IconSearch />
        <span>חיפוש</span>
      </Link>
      <Link
        href='/recipes/new'
        className={`nav-add ${pathname.startsWith('/recipes/new') ? 'active' : ''}`}
        aria-label='הוספת מתכון'
        aria-current={pathname.startsWith('/recipes/new') ? 'page' : undefined}
      >
        <span className='nav-add-icon'>
          <IconPlus />
        </span>
        <span>הוספה</span>
      </Link>
      <Link
        href='/my-recipes'
        className={`nav-item nav-mine ${pathname === '/my-recipes' ? 'active' : ''}`}
        aria-current={pathname === '/my-recipes' ? 'page' : undefined}
      >
        <IconChef />
        <span>המתכונים שלי</span>
      </Link>
      <Link
        href='/settings'
        className={`nav-item nav-settings ${pathname === '/settings' ? 'active' : ''}`}
        aria-current={pathname === '/settings' ? 'page' : undefined}
      >
        <IconUser />
        <span>פרופיל</span>
      </Link>
    </nav>
  );
}
