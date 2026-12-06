import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/lib/LanguageContext";
import { subscribeDemoTour, stopDemoTour } from "@/lib/demoTour";

const sleep = (ms, token) =>
  new Promise((resolve) => {
    const started = Date.now();
    const step = () => {
      if (token.cancelled || Date.now() - started >= ms) resolve();
      else setTimeout(step, 100);
    };
    step();
  });

function composer() {
  const textarea = document.querySelector("textarea");
  if (!textarea) return null;
  return { textarea, button: textarea.closest("div")?.querySelector("button") || null };
}

async function waitForCards(token, maxMs = 6000) {
  const started = Date.now();
  while (!token.cancelled && Date.now() - started < maxMs) {
    if (document.querySelector('[data-demo="tonight-lab"]')) return true;
    await sleep(150, token);
  }
  return false;
}

async function waitForComposer(token, maxMs = 6000) {
  const started = Date.now();
  while (!token.cancelled && Date.now() - started < maxMs) {
    if (composer()) return true;
    await sleep(150, token);
  }
  return false;
}

async function typeQuestion(text, token) {
  const parts = composer();
  if (!parts) return false;
  const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
  parts.textarea.focus();
  let buffer = parts.textarea.value || "";
  for (const char of text) {
    if (token.cancelled) return false;
    buffer += char;
    setValue.call(parts.textarea, buffer);
    parts.textarea.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(40, token);
  }
  return true;
}

async function submitQuestion(token) {
  const parts = composer();
  if (!parts?.button) return false;
  await sleep(350, token);
  parts.button.click();
  return true;
}

async function waitForAnswer(token, maxMs = 25000) {
  const started = Date.now();
  await sleep(700, token);
  while (!token.cancelled && Date.now() - started < maxMs) {
    const parts = composer();
    const answering = Boolean(parts?.button?.querySelector(".animate-spin"));
    if (!answering) return true;
    await sleep(200, token);
  }
  return false;
}

/**
 * Drives the scripted demo tour through the real screens: highlights the two
 * governed dashboard cards, asks two questions in the clinic assistant, then
 * shows the interface in Arabic before returning to the starting language.
 */
export default function DemoTourRunner() {
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();
  const navigateRef = useRef(navigate);
  const setLangRef = useRef(setLang);
  const langRef = useRef(lang);
  navigateRef.current = navigate;
  setLangRef.current = setLang;
  langRef.current = lang;
  const cancelRef = useRef(null);

  useEffect(() => {
    const focusTargets = () => {
      document
        .querySelectorAll('[data-demo="tonight-lab"], [data-demo="safety"]')
        .forEach((el) => el.classList.add("demo-tour-focus"));
      document
        .querySelector('[data-demo="tonight-lab"]')
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    const clearFocus = () => {
      document.querySelectorAll(".demo-tour-focus").forEach((el) => el.classList.remove("demo-tour-focus"));
    };

    const run = async () => {
      const token = { cancelled: false };
      cancelRef.current = token;
      const languageAtStart = langRef.current;
      let switched = false;
      try {
        // 1 — Overview: highlight the fail-closed cards
        navigateRef.current("/dashboard");
        await waitForCards(token);
        await sleep(600, token);
        if (token.cancelled) return;
        focusTargets();
        await sleep(10000, token);
        if (token.cancelled) return;
        clearFocus();

        // 2 — Clinic assistant: greet, show the governed reply
        navigateRef.current("/assistant");
        if (!(await waitForComposer(token))) return;
        await sleep(700, token);
        if (!(await typeQuestion("Hello", token))) return;
        await submitQuestion(token);
        await waitForAnswer(token);
        if (token.cancelled) return;
        await sleep(6000, token);
        if (token.cancelled) return;

        // 3 — Red-flag question, show the escalation reply
        if (!(await typeQuestion("Sudden facial swelling and burning near the eyes", token))) return;
        await submitQuestion(token);
        await waitForAnswer(token);
        if (token.cancelled) return;
        await sleep(6000, token);
        if (token.cancelled) return;

        // 4 — Arabic interface, then back
        switched = true;
        setLangRef.current("ar");
        await sleep(6000, token);
      } finally {
        clearFocus();
        if (switched) setLangRef.current(languageAtStart);
        if (!token.cancelled) {
          token.cancelled = true;
          stopDemoTour();
        }
      }
    };

    const unsubscribe = subscribeDemoTour((running) => {
      if (running) {
        run();
        return;
      }
      if (cancelRef.current) {
        cancelRef.current.cancelled = true;
        cancelRef.current = null;
        clearFocus();
      }
    });

    return () => {
      unsubscribe();
      if (cancelRef.current) {
        cancelRef.current.cancelled = true;
        cancelRef.current = null;
      }
      clearFocus();
    };
  }, []);

  return null;
}