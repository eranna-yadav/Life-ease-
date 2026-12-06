import type { L10n } from '../i18n';
import type { MealSlot } from '../store/types';

export interface Dish {
  id: string;
  name: L10n;
  emoji: string;
  slots: MealSlot[];
  region: 'south' | 'north' | 'east' | 'west' | 'all';
  veg: boolean;
  egg?: boolean;
  contains: string[]; // common allergens: milk, nuts, gluten, peanut, soy, egg, fish, sesame
  tags: string[]; // 'protein' 'fibre' 'grain' 'veg' 'fruit' 'light' 'kids'
}

export const DISHES: Dish[] = [
  { id: 'idli', name: { en: 'Idli with sambar', kn: 'ಇಡ್ಲಿ ಸಾಂಬಾರ್', hi: 'इडली सांभर' }, emoji: '🍚', slots: ['breakfast', 'dinner'], region: 'south', veg: true, contains: [], tags: ['light', 'protein', 'kids'] },
  { id: 'ragi-dosa', name: { en: 'Ragi dosa', kn: 'ರಾಗಿ ದೋಸೆ', hi: 'रागी डोसा' }, emoji: '🥞', slots: ['breakfast', 'dinner'], region: 'south', veg: true, contains: [], tags: ['fibre', 'grain'] },
  { id: 'upma', name: { en: 'Vegetable upma', kn: 'ತರಕಾರಿ ಉಪ್ಪಿಟ್ಟು', hi: 'सब्ज़ी उपमा' }, emoji: '🥣', slots: ['breakfast'], region: 'south', veg: true, contains: ['gluten'], tags: ['veg', 'light'] },
  { id: 'poha', name: { en: 'Poha with peas', kn: 'ಅವಲಕ್ಕಿ', hi: 'मटर पोहा' }, emoji: '🍛', slots: ['breakfast', 'snack'], region: 'west', veg: true, contains: ['peanut'], tags: ['light', 'kids'] },
  { id: 'paratha', name: { en: 'Methi paratha with curd', kn: 'ಮೆಂತ್ಯ ಪರೋಟ ಮೊಸರು', hi: 'मेथी पराठा दही' }, emoji: '🫓', slots: ['breakfast', 'dinner'], region: 'north', veg: true, contains: ['gluten', 'milk'], tags: ['fibre', 'veg'] },
  { id: 'besan-chilla', name: { en: 'Besan chilla', kn: 'ಕಡಲೆ ಹಿಟ್ಟಿನ ಚಿಲ್ಲಾ', hi: 'बेसन चीला' }, emoji: '🥙', slots: ['breakfast', 'snack'], region: 'north', veg: true, contains: [], tags: ['protein'] },
  { id: 'egg-bhurji', name: { en: 'Egg bhurji with roti', kn: 'ಮೊಟ್ಟೆ ಬುರ್ಜಿ ರೊಟ್ಟಿ', hi: 'अंडा भुर्जी रोटी' }, emoji: '🍳', slots: ['breakfast', 'dinner'], region: 'all', veg: false, egg: true, contains: ['egg', 'gluten'], tags: ['protein'] },
  { id: 'ragi-mudde', name: { en: 'Ragi mudde with soppu saaru', kn: 'ರಾಗಿ ಮುದ್ದೆ ಸೊಪ್ಪು ಸಾರು', hi: 'रागी मुद्दे और साग' }, emoji: '🟤', slots: ['lunch', 'dinner'], region: 'south', veg: true, contains: [], tags: ['fibre', 'grain', 'veg'] },
  { id: 'bisibele', name: { en: 'Bisi bele bath', kn: 'ಬಿಸಿ ಬೇಳೆ ಬಾತ್', hi: 'बिसी बेले भात' }, emoji: '🍲', slots: ['lunch'], region: 'south', veg: true, contains: ['nuts'], tags: ['protein', 'veg'] },
  { id: 'curd-rice', name: { en: 'Curd rice with cucumber', kn: 'ಮೊಸರನ್ನ', hi: 'दही चावल' }, emoji: '🍚', slots: ['lunch', 'dinner'], region: 'south', veg: true, contains: ['milk'], tags: ['light', 'kids'] },
  { id: 'dal-rice', name: { en: 'Dal, rice and vegetable palya', kn: 'ಬೇಳೆ ಸಾರು, ಅನ್ನ, ಪಲ್ಯ', hi: 'दाल, चावल और सब्ज़ी' }, emoji: '🍛', slots: ['lunch', 'dinner'], region: 'all', veg: true, contains: [], tags: ['protein', 'veg', 'kids'] },
  { id: 'roti-sabzi', name: { en: 'Roti, dal and mixed sabzi', kn: 'ಚಪಾತಿ, ಬೇಳೆ, ತರಕಾರಿ', hi: 'रोटी, दाल और मिक्स सब्ज़ी' }, emoji: '🫓', slots: ['lunch', 'dinner'], region: 'north', veg: true, contains: ['gluten'], tags: ['fibre', 'protein', 'veg'] },
  { id: 'rajma', name: { en: 'Rajma chawal', kn: 'ರಾಜ್ಮಾ ಅನ್ನ', hi: 'राजमा चावल' }, emoji: '🫘', slots: ['lunch'], region: 'north', veg: true, contains: [], tags: ['protein', 'fibre'] },
  { id: 'khichdi', name: { en: 'Moong dal khichdi', kn: 'ಹೆಸರುಬೇಳೆ ಕಿಚಡಿ', hi: 'मूंग दाल खिचड़ी' }, emoji: '🥘', slots: ['lunch', 'dinner'], region: 'all', veg: true, contains: [], tags: ['light', 'protein'] },
  { id: 'fish-curry', name: { en: 'Fish curry with rice', kn: 'ಮೀನು ಸಾರು ಅನ್ನ', hi: 'मछली करी चावल' }, emoji: '🐟', slots: ['lunch', 'dinner'], region: 'east', veg: false, contains: ['fish'], tags: ['protein'] },
  { id: 'paneer', name: { en: 'Palak paneer with roti', kn: 'ಪಾಲಕ್ ಪನೀರ್ ಚಪಾತಿ', hi: 'पालक पनीर रोटी' }, emoji: '🥬', slots: ['lunch', 'dinner'], region: 'north', veg: true, contains: ['milk', 'gluten'], tags: ['protein', 'veg'] },
  { id: 'thepla', name: { en: 'Thepla with curd', kn: 'ತೆಪ್ಲಾ ಮೊಸರು', hi: 'थेपला दही' }, emoji: '🫓', slots: ['breakfast', 'dinner'], region: 'west', veg: true, contains: ['gluten', 'milk'], tags: ['fibre'] },
  { id: 'fruit', name: { en: 'Seasonal fruit bowl', kn: 'ಋತುಮಾನದ ಹಣ್ಣುಗಳು', hi: 'मौसमी फल' }, emoji: '🍎', slots: ['snack'], region: 'all', veg: true, contains: [], tags: ['fruit', 'kids'] },
  { id: 'sprouts', name: { en: 'Sprouts chaat', kn: 'ಮೊಳಕೆ ಕಾಳು ಚಾಟ್', hi: 'अंकुरित चाट' }, emoji: '🥗', slots: ['snack'], region: 'all', veg: true, contains: [], tags: ['protein', 'fibre'] },
  { id: 'buttermilk', name: { en: 'Buttermilk (majjige)', kn: 'ಮಜ್ಜಿಗೆ', hi: 'छाछ' }, emoji: '🥛', slots: ['snack'], region: 'all', veg: true, contains: ['milk'], tags: ['light'] },
  { id: 'chana', name: { en: 'Roasted chana & peanuts', kn: 'ಹುರಿಗಡಲೆ ಕಡಲೆಕಾಯಿ', hi: 'भुने चने और मूंगफली' }, emoji: '🥜', slots: ['snack'], region: 'all', veg: true, contains: ['peanut'], tags: ['protein'] },
  { id: 'makhana', name: { en: 'Roasted makhana', kn: 'ಹುರಿದ ಮಖಾನಾ', hi: 'भुना मखाना' }, emoji: '⚪', slots: ['snack'], region: 'east', veg: true, contains: [], tags: ['light', 'kids'] },
  { id: 'sundal', name: { en: 'Chana sundal', kn: 'ಕಡಲೆ ಸುಂಡಲ್', hi: 'चना सुंडल' }, emoji: '🫘', slots: ['snack'], region: 'south', veg: true, contains: [], tags: ['protein'] },
];

export const dishById = (id?: string) => DISHES.find((d) => d.id === id);

export const ALLERGENS = ['milk', 'nuts', 'peanut', 'gluten', 'egg', 'fish', 'soy', 'sesame'];

export function dishAllowed(d: Dish, pref: { vegetarian: boolean; eggetarian: boolean; allergies: string[]; dislikes: string[]; region: string }) {
  if (pref.vegetarian && !d.veg && !(pref.eggetarian && d.egg)) return false;
  const allergies = pref.allergies.map((a) => a.trim().toLowerCase()).filter(Boolean);
  if (d.contains.some((c) => allergies.includes(c))) return false;
  const name = d.name.en.toLowerCase();
  if (pref.dislikes.some((x) => x && name.includes(x.trim().toLowerCase()))) return false;
  return true;
}

/** Builds a varied week from allowed dishes, preferring the chosen region. General guidance only. */
export function suggestWeek(pref: Parameters<typeof dishAllowed>[1]) {
  const slots: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];
  const plan: Record<string, Partial<Record<MealSlot, string>>> = {};
  for (let day = 0; day < 7; day++) {
    plan[day] = {};
    for (const slot of slots) {
      let pool = DISHES.filter((d) => d.slots.includes(slot) && dishAllowed(d, pref));
      const regional = pool.filter((d) => pref.region === 'any' || d.region === pref.region || d.region === 'all');
      if (regional.length >= 2) pool = regional;
      if (pool.length) plan[day][slot] = pool[(day * 3 + slots.indexOf(slot)) % pool.length].id;
    }
  }
  return plan;
}
