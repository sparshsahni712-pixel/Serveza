import { colors, fontFamily, borderRadius, boxShadow, screens, spacing } from './src/config/tokens.js'
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { screens, extend: { colors: { ...colors }, fontFamily, borderRadius, boxShadow, spacing } },
  plugins: [] }
