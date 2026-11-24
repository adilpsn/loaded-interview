"use client";

import { useEffect, useState } from "react";

const ROLES = ["ML engineer", "backend", "product design", "data science", "staff engineer", "frontend"];

export function TypedRole() {
  const [text, setText] = useState(ROLES[0]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let role = 0;
    let typed = ROLES[0];
    let deleting = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      let wait: number;
      if (deleting) {
        typed = typed.slice(0, -1);
        wait = 45;
        if (!typed) {
          deleting = false;
          role = (role + 1) % ROLES.length;
          wait = 380;
        }
      } else {
        const word = ROLES[role];
        typed = word.slice(0, typed.length + 1);
        wait = 70 + Math.random() * 60;
        if (typed === word) {
          deleting = true;
          wait = 2200;
        }
      }
      setText(typed);
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 2200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <span className="typed">{text}</span>
      <span className="caret" />
    </>
  );
}
