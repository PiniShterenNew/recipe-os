"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import type { Recipe } from "@/lib/recipes";
import {
  IconArrowLeft,
  IconArrowRight,
  IconChevronDown,
  IconChevronUp,
  IconLightning,
  IconMic,
  IconPause,
  IconPlay,
  IconTimer,
  IconX,
} from "./Icons";

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function CookingMode({
  recipe,
  onExit,
}: {
  recipe: Recipe;
  onExit: () => void;
}) {
  const steps = recipe.steps;
  const [stepIndex, setStepIndex] = useState(0);
  const [ingredientsOpen, setIngredientsOpen] = useState(true);
  const [awake, setAwake] = useState(true);
  const [listening, setListening] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(steps[0]?.timerSeconds ?? 0);
  const voiceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const step = steps[stepIndex];
  const previous = steps[stepIndex - 1];
  const next = steps[stepIndex + 1];

  useEffect(() => {
    setTimerRunning(false);
    setTimerSeconds(step?.timerSeconds ?? 0);
  }, [step?.id, step?.timerSeconds]);

  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimerSeconds((v) => {
        if (v <= 1) {
          setTimerRunning(false);
          if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  const requestWakeLock = useCallback(async () => {
    if (!("wakeLock" in navigator)) return;
    try {
      wakeLockRef.current = await navigator.wakeLock.request("screen");
    } catch {}
  }, []);

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockRef.current) {
      await wakeLockRef.current.release();
      wakeLockRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (awake) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
    return () => { releaseWakeLock(); };
  }, [awake, requestWakeLock, releaseWakeLock]);

  useEffect(() => {
    return () => {
      if (voiceTimeout.current) clearTimeout(voiceTimeout.current);
    };
  }, []);

  const goNext = () => setStepIndex((i) => Math.min(i + 1, steps.length - 1));
  const goBack = () => setStepIndex((i) => Math.max(i - 1, 0));

  const simulateVoice = () => {
    if (voiceTimeout.current) clearTimeout(voiceTimeout.current);
    setListening(true);
    voiceTimeout.current = setTimeout(() => {
      setListening(false);
      goNext();
    }, 1400);
  };

  if (!step) return null;

  return (
    <div className="cooking-page fade-in">
      <Image
        src={recipe.image}
        alt=""
        fill
        className="cooking-bg"
        style={{ objectFit: "cover", objectPosition: "40% center" }}
        priority
      />
      <div className="cooking-bg-shade" />

      <header className="cooking-header">
        <button className="cooking-exit" onClick={onExit} aria-label="יציאה ממצב בישול">
          <IconX size={22} />
        </button>
        <div className="cooking-header-text">
          <h1 className="cooking-recipe-title">{recipe.title}</h1>
          <p className="cooking-step-count">
            שלב {stepIndex + 1} מתוך {steps.length}
          </p>
        </div>
        <button
          className={`cooking-awake ${awake ? "on" : ""}`}
          onClick={() => setAwake((v) => !v)}
          aria-pressed={awake}
        >
          <IconLightning size={14} />
          <span>{awake ? "פעיל" : "כבוי"}</span>
          <span className="cooking-awake-dot" />
        </button>
      </header>

      <div className="cooking-body">
        <div className="step-display">
          {previous && (
            <div className="step-prev-label">
              <strong>הושלם</strong>
              <span>{previous.title}</span>
            </div>
          )}

          <h2 className="step-main-title">
            {step.titleLines
              ? step.titleLines.map((line) => <span key={line}>{line}</span>)
              : step.title}
          </h2>
          <p className="step-main-note">{step.note}</p>

          {next ? (
            <p className="step-next-preview">{next.title}</p>
          ) : (
            <p className="step-next-preview">המנה מוכנה להגשה</p>
          )}
        </div>
      </div>

      <div className="cooking-ingredients">
        <button
          className="ingredients-toggle"
          onClick={() => setIngredientsOpen((v) => !v)}
          aria-expanded={ingredientsOpen}
        >
          <span>מה על השיש עכשיו</span>
          {ingredientsOpen ? <IconChevronDown /> : <IconChevronUp />}
        </button>
        {ingredientsOpen && (
          <div className="cooking-ingredient-list">
            {step.ingredients.length > 0 ? (
              step.ingredients.map((ing) => (
                <div className="cooking-ingredient-row" key={ing.name}>
                  {ing.image ? (
                    <Image
                      src={ing.image}
                      alt=""
                      width={48}
                      height={48}
                      className="cooking-ingredient-img"
                    />
                  ) : (
                    <div
                      className="cooking-ingredient-img"
                      style={{ background: "var(--bg-card)" }}
                    />
                  )}
                  <div>
                    <div className="cooking-ingredient-amount">{ing.amount}</div>
                    <div className="cooking-ingredient-name">{ing.name}</div>
                  </div>
                </div>
              ))
            ) : (
              <p className="cooking-empty-ingredients">
                לא צריך להוסיף מרכיבים בשלב הזה.
              </p>
            )}
          </div>
        )}
      </div>

      {step.timerSeconds ? (
        <button
          className={`cooking-timer ${timerRunning ? "running" : ""}`}
          onClick={() => setTimerRunning((v) => !v)}
          aria-label={timerRunning ? "השהיית הטיימר" : "הפעלת הטיימר"}
        >
          <IconTimer size={24} className="timer-icon" />
          <span className="timer-value">{formatTime(timerSeconds)}</span>
          <span className="timer-label">טיימר</span>
          {timerRunning ? (
            <IconPause size={20} className="timer-play" />
          ) : (
            <IconPlay size={20} className="timer-play" />
          )}
        </button>
      ) : null}

      <nav className="cooking-actions" aria-label="ניווט שלבים">
        <button
          className="cook-action cook-action-back"
          onClick={goBack}
          disabled={!previous}
        >
          <IconArrowRight size={26} />
          <span className="cook-action-label">חזור</span>
        </button>
        <button
          className={`cook-action cook-action-voice ${listening ? "listening" : ""}`}
          onClick={simulateVoice}
        >
          {listening ? <IconX size={26} /> : <IconMic size={28} />}
          <span className="cook-action-label">
            {listening ? "מקשיב..." : "קולי"}
          </span>
          <span className="cook-action-hint">
            {listening ? 'אמרו: "הבא"' : "הבא, חזור, טיימר"}
          </span>
        </button>
        <button
          className="cook-action cook-action-next"
          onClick={goNext}
          disabled={!next}
        >
          <IconArrowLeft size={30} />
          <span className="cook-action-label">הבא</span>
        </button>
      </nav>
    </div>
  );
}
