# Find My Yojna — Animation Infrastructure & Motion System

## 1. Overview & Motion Philosophy

Find My Yojna uses lightweight CSS animations and hardware-accelerated transitions to make interactions feel organic and responsive.

Motion serves functional purposes:
1. **Nova Assistant States:** Continuous organic levitation, radiance breathing, and thinking/speaking pulses.
2. **Contextual Transitions:** Gentle upward slides for search results and scheme cards.
3. **Citizen Feedback:** Clear progress bars, indeterminate spinners, and status chips.

---

## 2. Nova AI Orb Motion

The Nova assistant orb (`AIOrb`) transitions smoothly across four distinct states:

| Orb State | Keyframe Animations | Visual Behavior |
|---|---|---|
| `idle` | `hs-orb-float` (5s) + `hs-gradient-shift` (8s) | Gentle vertical float with shifting color gradient |
| `listening` | `hs-orb-pulse` (1.8s) | Slow rhythmic expansion and soft lavender glow |
| `thinking` | `hs-orb-pulse` (1.1s) + `hs-gradient-shift` (4s) | Rapid pulse with energetic color cycle |
| `speaking` | `hs-orb-pulse` (0.7s) | Brisk harmonic vibration matching voice output |

```tsx
import { AIOrb } from '@/components/assistant';

// Render Nova in thinking state
<AIOrb state="thinking" size={96} label="Nova is evaluating PM-KISAN rules" />
```

---

## 3. Presets & Utility Classes

| Class Name | Animation Trigger | Description |
|---|---|---|
| `.fmy-animate-float` | Infinite | 6px vertical hover cycle (4s) |
| `.fmy-animate-fade-in` | On Mount | Opacity 0 → 1 (250ms) |
| `.fmy-animate-slide-in-up` | On Mount | Opacity 0 + 12px Y-translation → 0 (350ms) |
| `.fmy-animate-scale-in` | On Mount | Scale 0.97 → 1 with spring easing (250ms) |
| `.fmy-shimmer-wrapper` | Infinite | Linear skeleton shimmer (2s) |
| `.fmy-stagger-1` to `.fmy-stagger-6` | Delay | Cascading entrance delay (60ms intervals) |

---

## 4. TypeScript Motion Helpers

```ts
import {
  staggerStyle,
  getStaggerDelay,
  isReducedMotionPreferred,
  motionTokens,
  type OrbState,
} from '@/animations';

// Staggered list items
const items = ['PM-KISAN', 'PM SVANidhi', 'PM Surya Ghar'];

return (
  <div>
    {items.map((scheme, index) => (
      <div key={scheme} className="hs-card hs-stagger-in" style={staggerStyle(index, 60)}>
        {scheme}
      </div>
    ))}
  </div>
);
```

---

## 5. Reduced-Motion Compliance (`prefers-reduced-motion`)

Both `keyframes.css` and `globals.css` enforce universal accessibility:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

In React components, use the `useReducedMotion()` hook:
```tsx
import { useReducedMotion } from '@/hooks';

const prefersReduced = useReducedMotion();
// Conditionally bypass canvas particle effects or heavy transforms
```
