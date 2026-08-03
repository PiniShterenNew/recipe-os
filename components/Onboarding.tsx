'use client';

import { useCallback, useState } from 'react';
import { setOnboarded, setUserName } from '@/lib/storage';
import {
  IconArrowLeft,
  IconChef,
  IconFlame,
  IconHeart,
  IconTimer,
} from './Icons';

type Step = {
  icon: React.ReactNode;
  title: string;
  description: string;
  accent: string;
};

const steps: Step[] = [
  {
    icon: <IconChef size={56} />,
    title: 'ברוכים הבאים ל-Recipe OS',
    description:
      'עוזר הבישול החכם שלכם — מתכונים, טיימרים ושליטה קולית, הכל במקום אחד.',
    accent: '#a8d64d',
  },
  {
    icon: <IconFlame size={56} />,
    title: 'מצב בישול אינטראקטיבי',
    description:
      'עקבו אחרי כל שלב עם טיימר, מרכיבים מותאמים לשלב, והמסך נשאר דולק.',
    accent: '#f59e0b',
  },
  {
    icon: <IconHeart size={56} />,
    title: 'שמרו את המתכונים שלכם',
    description:
      'הוסיפו מתכונים למועדפים וחזרו אליהם בקלות בכל פעם שתרצו לבשל.',
    accent: '#ef4444',
  },
  {
    icon: <IconTimer size={56} />,
    title: 'עובד גם בלי אינטרנט',
    description:
      'האפליקציה נשמרת על המכשיר ועובדת גם בלי חיבור. התקינו מהמסך הראשי.',
    accent: '#3b82f6',
  },
];

export default function Onboarding({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [exiting, setExiting] = useState(false);

  const isLast = step === steps.length;
  const current = steps[step];

  const finish = useCallback(() => {
    setExiting(true);
    if (name.trim()) setUserName(name.trim());
    setOnboarded();
    setTimeout(onComplete, 400);
  }, [name, onComplete]);

  const next = () => {
    if (step < steps.length) setStep((value) => value + 1);
  };

  return (
    <div className={`onboarding ${exiting ? 'onboarding-exit' : ''}`}>
      <div className='onboarding-bg' />

      {!isLast && (
        <button
          className='onboarding-skip'
          onClick={() => setStep(steps.length)}
        >
          דלגו
        </button>
      )}

      <div className='onboarding-content' key={step}>
        {isLast ? (
          <div className='onboarding-slide onboarding-name-slide'>
            <div
              className='onboarding-icon-wrap'
              style={{ color: '#a8d64d' }}
            >
              <IconChef size={56} />
            </div>
            <h1 className='onboarding-title'>איך קוראים לכם?</h1>
            <p className='onboarding-desc'>
              כדי שנוכל לברך אתכם כשאתם חוזרים
            </p>
            <input
              className='onboarding-name-input'
              type='text'
              placeholder='השם שלכם (אופציונלי)'
              value={name}
              onChange={(event) => setName(event.target.value)}
              dir='rtl'
              autoFocus
              onKeyDown={(event) => {
                if (event.key === 'Enter') finish();
              }}
            />
            <button className='onboarding-start' onClick={finish}>
              <span>בואו נתחיל לבשל</span>
              <IconArrowLeft size={22} />
            </button>
          </div>
        ) : (
          <div className='onboarding-slide'>
            <div
              className='onboarding-icon-wrap'
              style={{ color: current.accent }}
            >
              {current.icon}
            </div>
            <h1 className='onboarding-title'>{current.title}</h1>
            <p className='onboarding-desc'>{current.description}</p>
            <button className='onboarding-next' onClick={next}>
              <span>המשך</span>
              <IconArrowLeft size={20} />
            </button>
          </div>
        )}
      </div>

      <div className='onboarding-dots'>
        {steps.map((_, index) => (
          <span
            key={index}
            className={`onboarding-dot ${index === step ? 'active' : ''} ${index < step ? 'done' : ''}`}
          />
        ))}
        <span className={`onboarding-dot ${isLast ? 'active' : ''}`} />
      </div>
    </div>
  );
}
