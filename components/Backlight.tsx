'use client';
import { Lightbulb } from 'lucide-react';

export function toggleBacklight() {
  const lit = document.documentElement.classList.toggle('lit');
  localStorage.setItem('lit', lit ? '1' : '');
}

export function BacklightButton() {
  return (
    <button type="button" className="btn btn-quiet" onClick={toggleBacklight} aria-label="Backlight: switch light and dark">
      <Lightbulb size={16} /> <span className="hidden sm:inline">Light</span>
    </button>
  );
}
