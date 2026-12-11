"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import styles from "../courses.module.css";
import { HomeIcon } from "../../home/home-controls";

const ratings = Array.from({ length: 10 }, (_, index) => index + 1);

export default function DifficultySelect({ disabled = false, initialValue = 1, label = "Difficulty Rating", name = "difficulty" }: {
  disabled?: boolean; initialValue?: number; label?: string; name?: string;
}) {
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(initialValue);
  const id = useId();
  const options = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (open) options.current?.querySelector<HTMLElement>(`[data-rating="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) { setActive(value); setOpen(true); }
      else setActive((current) => Math.min(10, Math.max(1, current + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setOpen(true);
      setActive(event.key === "Home" ? 1 : 10);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) { setValue(active); setOpen(false); }
      else { setActive(value); setOpen(true); }
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "Tab") setOpen(false);
  }

  return (
    <div className={styles.field}>
      <span id={`${id}-label`}>{label}</span>
      <div className={styles.difficultySelect} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
        <input type="hidden" name={name} value={value} />
        <button type="button" disabled={disabled} role="combobox" aria-labelledby={`${id}-label`}
          aria-expanded={open} aria-controls={`${id}-options`} aria-haspopup="listbox"
          aria-activedescendant={open ? `${id}-option-${active}` : undefined}
          className={styles.difficultyTrigger} onKeyDown={handleKeyDown}
          onClick={() => { setActive(value); setOpen((current) => !current); }}>
          <span>{value}</span><HomeIcon name="chevron" className={styles.difficultyChevron} />
        </button>
        {open && !disabled && (
          <ul id={`${id}-options`} ref={options} role="listbox" aria-labelledby={`${id}-label`}
            className={styles.difficultyOptions}>
            {ratings.map((rating) => (
              <li key={rating} id={`${id}-option-${rating}`} data-rating={rating} role="option"
                aria-selected={value === rating} data-active={active === rating}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setActive(rating)}
                onClick={() => { setValue(rating); setOpen(false); }}>
                {rating}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
