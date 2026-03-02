# Chart & Visualization Library Evaluation

**Research Date**: March 2025
**Project**: Taste Radar, Rating Distributions, Match Rings Visualization

---

## Executive Recommendation

### PRIMARY CHOICE: **Recharts v2.12.x**

**Use Recharts as the primary charting library** because it offers the best balance of ease of implementation, community support, responsive design, and comprehensive chart type support for your specific needs (radar charts, horizontal bar charts, and responsive rendering).

**Why Recharts**:
- ✅ **Largest community**: 24.8K GitHub stars, most active development
- ✅ **Radar charts**: Excellent support with full customization (shape, animation, labels)
- ✅ **Ease of use**: Component-based, React-idiomatic API
- ✅ **Responsive out-of-box**: `ResponsiveContainer` component handles mobile/desktop
- ✅ **Animation support**: Built-in smooth animations on all charts
- ✅ **Horizontal bar charts**: Full support via flipped Bar component layout
- ✅ **Good documentation**: Clear examples and API references
- ✅ **Dark theme capable**: Via CSS overrides and component props

**For complementary features**:
- **Circular progress rings**: Use `react-circular-progressbar` (lightweight, SVG-based)
- **Animated number counters**: Use `motion` library or `framer-motion` (smooth spring animations)

---

## INSTALLATION

### Primary Library: Recharts
```bash
npm install recharts@2.12.x
# or
yarn add recharts@2.12.x
# or
pnpm add recharts@2.12.x
```

### Complementary Libraries
```bash
# For circular progress rings
npm install react-circular-progressbar

# For animated number counters (lightweight option - 2.5KB)
npm install motion
# OR for more features
npm install framer-motion
```

---

## USAGE EXAMPLES

### 1. Radar Chart (Taste Radar Widget)

```jsx
import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';

const TasteRadarChart = () => {
  const data = [
    { category: 'Sweet', value: 75 },
    { category: 'Salty', value: 60 },
    { category: 'Savory', value: 85 },
    { category: 'Spicy', value: 50 },
    { category: 'Umami', value: 70 },
    { category: 'Bitter', value: 40 },
  ];

  return (
    <ResponsiveContainer width="100%" height={400}>
      <RadarChart data={data}>
        <PolarGrid strokeDasharray="3 3" />
        <PolarAngleAxis dataKey="category" />
        <PolarRadiusAxis angle={90} domain={[0, 100]} />
        <Radar
          name="Taste Profile"
          dataKey="value"
          stroke="#8884d8"
          fill="#8884d8"
          fillOpacity={0.6}
          animationDuration={800}
          animationEasing="ease-in-out"
        />
      </RadarChart>
    </ResponsiveContainer>
  );
};

export default TasteRadarChart;
```

**Customization for Dark Theme**:
```jsx
const darkThemeProps = {
  PolarGridProps: {
    stroke: '#404040',
    fill: 'transparent',
  },
  AxisProps: {
    stroke: '#9ca3af',
    style: { fontSize: '12px', fill: '#d1d5db' },
  },
};

// Apply via inline styles or CSS modules
<PolarGrid {...darkThemeProps.PolarGridProps} />
<PolarAngleAxis
  {...darkThemeProps.AxisProps}
  dataKey="category"
/>
```

---

### 2. Horizontal Bar Chart (Rating Distribution)

```jsx
import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const RatingDistributionChart = () => {
  const data = [
    { name: 'Flavor', rating: 4.8 },
    { name: 'Texture', rating: 4.2 },
    { name: 'Presentation', rating: 4.5 },
    { name: 'Value', rating: 3.9 },
    { name: 'Service', rating: 4.7 },
  ];

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" domain={[0, 5]} />
        <YAxis type="category" dataKey="name" width={100} />
        <Tooltip />
        <Bar
          dataKey="rating"
          fill="#8884d8"
          animationDuration={600}
          radius={[0, 8, 8, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default RatingDistributionChart;
```

---

### 3. Circular Progress Ring (Vibe Match %)

**Use `react-circular-progressbar` - Recharts doesn't include progress indicators**

```bash
npm install react-circular-progressbar
```

```jsx
import React from 'react';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

const VibeMatchRing = ({ percentage = 78 }) => {
  return (
    <div style={{ width: 200, height: 200, margin: '0 auto' }}>
      <CircularProgressbar
        value={percentage}
        text={`${percentage}%`}
        styles={buildStyles({
          rotation: 0.25,
          strokeLinecap: 'round',
          textSize: '16px',
          pathTransitionDuration: 0.5,
          pathColor: `rgba(136, 132, 216, ${percentage / 100})`,
          textColor: '#8884d8',
          trailColor: '#eaeaf2',
          backgroundColor: '#f0f0f0',
        })}
      />
    </div>
  );
};

// Dark theme variant
const VibeMatchRingDark = ({ percentage = 78 }) => {
  return (
    <div style={{ width: 200, height: 200, margin: '0 auto' }}>
      <CircularProgressbar
        value={percentage}
        text={`${percentage}%`}
        styles={buildStyles({
          rotation: 0.25,
          strokeLinecap: 'round',
          textSize: '16px',
          pathTransitionDuration: 0.5,
          pathColor: '#6366f1',
          textColor: '#e5e7eb',
          trailColor: '#374151',
          backgroundColor: '#1f2937',
        })}
      />
    </div>
  );
};

export default VibeMatchRing;
```

---

### 4. Animated Number Counter

**Option A: Motion library (smallest, lightweight)**

```bash
npm install motion
```

```jsx
import React from 'react';
import { animate } from 'motion';

const AnimatedNumber = ({ from = 0, to = 100, duration = 1 }) => {
  const [displayValue, setDisplayValue] = React.useState(from);

  React.useEffect(() => {
    const unsubscribe = animate(from, to, (value) => {
      setDisplayValue(Math.round(value));
    }, { duration });

    return unsubscribe;
  }, [from, to, duration]);

  return <span>{displayValue}</span>;
};

// Usage
export default function MatchScore() {
  return (
    <div>
      <h2>Match Score: <AnimatedNumber from={0} to={78} duration={1.5} />%</h2>
      <p>Price: $<AnimatedNumber from={0} to={19.99} duration={1.2} /></p>
    </div>
  );
}
```

**Option B: Framer Motion (more features, larger)**

```bash
npm install framer-motion
```

```jsx
import React from 'react';
import { motion } from 'framer-motion';

const AnimatedNumber = ({ from = 0, to = 100 }) => {
  const [displayValue, setDisplayValue] = React.useState(from);

  React.useEffect(() => {
    const controls = {
      x: to,
      transition: {
        duration: 1.5,
        ease: 'easeOut',
      },
    };

    let animationFrame;
    let currentValue = from;

    const animate = setInterval(() => {
      currentValue += (to - from) / 30;
      if (currentValue >= to) {
        currentValue = to;
        clearInterval(animate);
      }
      setDisplayValue(Math.round(currentValue * 100) / 100);
    }, 50);

    return () => clearInterval(animate);
  }, [from, to]);

  return <motion.span>{displayValue}</motion.span>;
};

export default AnimatedNumber;
```

---

## INTEGRATION NOTES

### React Version Compatibility
- **Recharts**: Works with React 16.8+ (uses hooks internally)
- **react-circular-progressbar**: Works with React 16+
- **motion**: Works with React 17+
- **framer-motion**: Works with React 16.8+

### Bundle Size Impact
```
Recharts (2.12.x):          ~42KB gzipped
react-circular-progressbar: ~4KB gzipped
motion:                     ~2.5KB gzipped
framer-motion:              ~16KB gzipped
Chart.js (comparison):      ~30KB gzipped

TOTAL BUNDLE (Recharts + react-circular-progressbar + motion):
~48.5KB gzipped
```

### Dark Theme Implementation

**Approach 1: CSS Variables (Recommended)**
```css
:root {
  --chart-primary: #8884d8;
  --chart-stroke: #d9d9d9;
  --chart-text: #333;
  --chart-trail: #eaeaf2;
}

[data-theme="dark"] {
  --chart-primary: #6366f1;
  --chart-stroke: #404040;
  --chart-text: #f5f5f5;
  --chart-trail: #374151;
}

/* Apply to Recharts via custom props */
```

**Approach 2: Dynamic Component Props**
```jsx
const getChartTheme = (isDark) => ({
  stroke: isDark ? '#404040' : '#d9d9d9',
  fill: isDark ? '#1f2937' : '#ffffff',
  textColor: isDark ? '#f5f5f5' : '#333333',
});
```

### Responsive Design Strategy

```jsx
import { useMediaQuery } from 'react-responsive';

const ResponsiveVisualization = () => {
  const isMobile = useMediaQuery({ maxWidth: 768 });

  return (
    <>
      {isMobile ? (
        // Mobile layout: stacked, smaller
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={data}>
            {/* mobile config */}
          </RadarChart>
        </ResponsiveContainer>
      ) : (
        // Desktop layout: full size
        <ResponsiveContainer width="100%" height={500}>
          <RadarChart data={data}>
            {/* desktop config */}
          </RadarChart>
        </ResponsiveContainer>
      )}
    </>
  );
};
```

### Animation Performance Tips

1. **Use `animationDuration={600-800}` for smooth but snappy feel**
2. **Set `isAnimationActive={!isMobile}` to disable on mobile for better performance**
3. **Use `animationEasing="ease-in-out"` for professional feel**
4. **Limit number of data points on mobile (virtualize large datasets)**

```jsx
<Radar
  dataKey="value"
  isAnimationActive={!isMobile}
  animationDuration={isMobile ? 0 : 800}
  animationEasing="ease-in-out"
/>
```

---

## ALTERNATIVES CONSIDERED

### Chart.js (react-chartjs-2) v4.4.x
**GitHub Stars**: 8K+
**Bundle Size**: ~30KB gzipped

**Pros**:
- Canvas-based rendering (better for large datasets)
- Excellent mobile performance
- Good radar chart support
- Smaller bundle than Recharts

**Cons**:
- Less React-idiomatic (wraps Canvas library)
- Harder to customize styling
- Limited animation control
- Theming support requires more manual work
- Documentation examples use Canvas patterns

**Verdict**: Better for data-heavy dashboards; not recommended for this project's focus on aesthetic visualizations.

---

### Nivo v0.80.x
**GitHub Stars**: 10.3K
**Bundle Size**: ~45KB gzipped (includes styling, can be modular)

**Pros**:
- Beautiful pre-styled charts out of box
- Built-in dark theme support
- Multiple rendering options (SVG, Canvas, server-side)
- Excellent radar chart customization
- Very active maintenance

**Cons**:
- Larger bundle size (similar to Recharts)
- Slightly steeper learning curve
- More prescriptive (less flexibility than Recharts)
- Requires more setup for custom styling
- API can feel "magical" for beginners

**Verdict**: Excellent choice if your team prioritizes aesthetic out-of-box styling and needs built-in dark theme. Trade-off: less control over component internals.

---

### Visx (by Airbnb) v0.19.x
**GitHub Stars**: 14.2K
**Bundle Size**: ~15KB core (modular, grows with usage)

**Pros**:
- Smallest bundle size with modular architecture
- Maximum customization via D3 primitives
- Excellent for custom, unique visualizations
- Tree-shakable (only pay for what you use)
- Great for performance-critical apps

**Cons**:
- Steep learning curve (requires D3 knowledge)
- Minimal styling defaults (you build everything)
- Not recommended for quick implementation
- Radar chart requires custom implementation
- Better for specialists than generalists

**Verdict**: Best for experienced teams needing custom, unique visualizations. Overkill for standard chart types.

---

## COMPARISON MATRIX

| Feature | Recharts | Nivo | Visx | Chart.js |
|---------|----------|------|------|----------|
| **Radar Charts** | ✅ Excellent | ✅ Excellent | ⚠️ Custom | ✅ Good |
| **Horizontal Bars** | ✅ Good | ✅ Excellent | ⚠️ Custom | ✅ Good |
| **Animations** | ✅ Built-in | ✅ Built-in | ✅ Full control | ⚠️ Limited |
| **Dark Theme** | ⚠️ Via CSS | ✅ Built-in | ✅ Custom | ⚠️ Via CSS |
| **Bundle Size** | ~42KB | ~45KB | ~15KB | ~30KB |
| **Learning Curve** | ✅ Easy | ⚠️ Medium | ❌ Steep |⚠️ Medium |
| **React Integration** | ✅ Excellent | ✅ Excellent | ✅ Excellent | ⚠️ Wrapper |
| **Community (GitHub)** | ✅ 24.8K | ⚠️ 10.3K | ⚠️ 14.2K | ✅ 8K+ |
| **Customization** | ✅ Good | ⚠️ Medium | ✅ Excellent | ⚠️ Limited |
| **Mobile Responsive** | ✅ ResponsiveContainer | ✅ Built-in | ⚠️ Manual | ✅ Canvas-based |
| **Performance (Large Data)** | ⚠️ SVG-only | ✅ Canvas option | ✅ Optimized | ✅ Canvas-based |

---

## FINAL RECOMMENDATION SUMMARY

### ✅ Use This Stack:

1. **Recharts 2.12.x** - Primary charting library
   - Radar charts for Taste profiles
   - Bar charts for Rating distributions
   - Responsive container for mobile/desktop

2. **react-circular-progressbar** - Progress rings
   - Lightweight SVG-based circular progress
   - Perfect for vibe match percentage display

3. **motion** (2.5KB) OR **framer-motion** (16KB) - Number animations
   - motion for minimal bundle impact
   - framer-motion for richer animation features

### Timeline to Implementation:
- **Setup**: 15 minutes (install dependencies)
- **Taste Radar widget**: 30 minutes (component + styling)
- **Rating Distribution chart**: 20 minutes (configure Bar layout)
- **Match Ring**: 20 minutes (configure react-circular-progressbar)
- **Animated counters**: 15 minutes (setup motion or framer-motion)
- **Dark theme**: 30 minutes (CSS variables + component props)

---

## SOURCES

Research conducted from 2025 documentation and comparisons:

- [8 Best React Chart Libraries for Visualizing Data in 2025](https://embeddable.com/blog/react-chart-libraries)
- [Best React chart libraries (2025 update): Features, performance & use cases - LogRocket](https://blog.logrocket.com/best-react-chart-libraries-2025/)
- [Recharts Official Documentation - Radar Component](https://recharts.github.io/en-US/api/Radar/)
- [Nivo Official Documentation - Radar Chart](https://nivo.rocks/radar/)
- [Nivo Theming Guide](https://nivo.rocks/guides/theming/)
- [Visx GitHub Repository](https://github.com/airbnb/visx)
- [Visx Documentation - Bundle Size & Performance](https://airbnb.io/projects/visx/)
- [react-circular-progressbar NPM Package](https://www.npmjs.com/package/react-circular-progressbar)
- [Motion Library - Animate Number](https://motion.dev/docs/react-animate-number)
- [React Chart Library Mobile Responsive Comparison 2025](https://blog.openreplay.com/react-chart-libraries-2025/)
- [Comparing 8 Popular React Charting Libraries — Performance, Features, and Use Cases](https://medium.com/@ponshriharini/comparing-8-popular-react-charting-libraries-performance-features-and-use-cases-cc178d80b3ba)
