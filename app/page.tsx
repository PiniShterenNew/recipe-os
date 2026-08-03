import BottomNav from '@/components/BottomNav';
import InstallPrompt from '@/components/InstallPrompt';
import HomeClient from './HomeClient';
import HomeWrapper from './HomeWrapper';

export default function HomePage() {
  return (
    <div className='app-shell'>
      <header className='app-header brand-header'>
        <span className='header-title'>
          Recipe<span className='header-accent'>OS</span>
        </span>
      </header>

      <HomeWrapper greeting={null}>
        <HomeClient />
        <InstallPrompt />
      </HomeWrapper>

      <BottomNav />
    </div>
  );
}
