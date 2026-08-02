"use client";

import { useState, useEffect } from "react";
import { isOnboarded, getUserName } from "@/lib/storage";
import Onboarding from "@/components/Onboarding";

export default function HomeWrapper({
  children,
  greeting,
}: {
  children: React.ReactNode;
  greeting: React.ReactNode;
}) {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [name, setName] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setShowOnboarding(!isOnboarded());
    setName(getUserName());
    setReady(true);
  }, []);

  if (!ready) return null;

  if (showOnboarding) {
    return (
      <Onboarding
        onComplete={() => {
          setShowOnboarding(false);
          setName(getUserName());
        }}
      />
    );
  }

  return (
    <>
      {typeof greeting === "function" ? greeting : (
        <section className="home-hero">
          <p className="home-greeting">
            {name ? `שלום, ${name}` : "שלום, שף"}
          </p>
          <h1 className="home-title">מה מבשלים היום?</h1>
          <p className="home-subtitle">
            כל המתכונים האהובים במקום אחד, עם מצב בישול חכם
          </p>
        </section>
      )}
      {children}
    </>
  );
}
