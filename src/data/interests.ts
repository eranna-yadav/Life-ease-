import type { L10n } from '../i18n';
import type { Mode } from '../store/types';

/** Interests a person can pick on their profile. `word` is used to build their special title. */
export const INTERESTS: { id: string; emoji: string; label: L10n; word: L10n }[] = [
  { id: 'drawing', emoji: '🎨', label: { en: 'Drawing', kn: 'ಚಿತ್ರಕಲೆ', hi: 'चित्रकारी' }, word: { en: 'Art', kn: 'ಕಲಾ', hi: 'कला' } },
  { id: 'music', emoji: '🎵', label: { en: 'Music', kn: 'ಸಂಗೀತ', hi: 'संगीत' }, word: { en: 'Music', kn: 'ಸಂಗೀತ', hi: 'संगीत' } },
  { id: 'dance', emoji: '💃', label: { en: 'Dance', kn: 'ನೃತ್ಯ', hi: 'नृत्य' }, word: { en: 'Dance', kn: 'ನೃತ್ಯ', hi: 'नृत्य' } },
  { id: 'cricket', emoji: '🏏', label: { en: 'Cricket', kn: 'ಕ್ರಿಕೆಟ್', hi: 'क्रिकेट' }, word: { en: 'Cricket', kn: 'ಕ್ರಿಕೆಟ್', hi: 'क्रिकेट' } },
  { id: 'football', emoji: '⚽', label: { en: 'Football', kn: 'ಫುಟ್‌ಬಾಲ್', hi: 'फ़ुटबॉल' }, word: { en: 'Football', kn: 'ಫುಟ್‌ಬಾಲ್', hi: 'फ़ुटबॉल' } },
  { id: 'reading', emoji: '📚', label: { en: 'Reading', kn: 'ಓದು', hi: 'पढ़ना' }, word: { en: 'Book', kn: 'ಪುಸ್ತಕ', hi: 'किताबी' } },
  { id: 'stories', emoji: '📖', label: { en: 'Stories', kn: 'ಕಥೆಗಳು', hi: 'कहानियाँ' }, word: { en: 'Story', kn: 'ಕಥಾ', hi: 'कहानी' } },
  { id: 'space', emoji: '🚀', label: { en: 'Space', kn: 'ಬಾಹ್ಯಾಕಾಶ', hi: 'अंतरिक्ष' }, word: { en: 'Space', kn: 'ಅಂತರಿಕ್ಷ', hi: 'अंतरिक्ष' } },
  { id: 'science', emoji: '🔬', label: { en: 'Science', kn: 'ವಿಜ್ಞಾನ', hi: 'विज्ञान' }, word: { en: 'Science', kn: 'ವಿಜ್ಞಾನ', hi: 'विज्ञान' } },
  { id: 'animals', emoji: '🐾', label: { en: 'Animals', kn: 'ಪ್ರಾಣಿಗಳು', hi: 'जानवर' }, word: { en: 'Animal', kn: 'ಪ್ರಾಣಿ', hi: 'पशु' } },
  { id: 'games', emoji: '🧩', label: { en: 'Games & puzzles', kn: 'ಆಟ ಮತ್ತು ಒಗಟು', hi: 'खेल और पहेलियाँ' }, word: { en: 'Puzzle', kn: 'ಒಗಟು', hi: 'पहेली' } },
  { id: 'gardening', emoji: '🌱', label: { en: 'Gardening', kn: 'ತೋಟಗಾರಿಕೆ', hi: 'बागवानी' }, word: { en: 'Garden', kn: 'ತೋಟದ', hi: 'बगिया' } },
  { id: 'cooking', emoji: '🍳', label: { en: 'Cooking', kn: 'ಅಡುಗೆ', hi: 'खाना बनाना' }, word: { en: 'Kitchen', kn: 'ಅಡುಗೆ', hi: 'रसोई' } },
  { id: 'prayer', emoji: '🙏', label: { en: 'Prayer & bhajans', kn: 'ಪ್ರಾರ್ಥನೆ ಮತ್ತು ಭಜನೆ', hi: 'पूजा और भजन' }, word: { en: 'Peace', kn: 'ಶಾಂತಿ', hi: 'शांति' } },
  { id: 'yoga', emoji: '🧘', label: { en: 'Yoga', kn: 'ಯೋಗ', hi: 'योग' }, word: { en: 'Yoga', kn: 'ಯೋಗ', hi: 'योग' } },
  { id: 'walking', emoji: '🚶', label: { en: 'Walking', kn: 'ನಡಿಗೆ', hi: 'सैर' }, word: { en: 'Walking', kn: 'ನಡಿಗೆ', hi: 'सैर' } },
  { id: 'travel', emoji: '🧳', label: { en: 'Travel', kn: 'ಪ್ರವಾಸ', hi: 'यात्रा' }, word: { en: 'Travel', kn: 'ಪ್ರವಾಸ', hi: 'यात्रा' } },
  { id: 'craft', emoji: '🧶', label: { en: 'Craft & knitting', kn: 'ಕರಕುಶಲ', hi: 'शिल्प और बुनाई' }, word: { en: 'Craft', kn: 'ಕರಕುಶಲ', hi: 'शिल्प' } },
  { id: 'tv', emoji: '📺', label: { en: 'TV & movies', kn: 'ಟಿವಿ ಮತ್ತು ಸಿನಿಮಾ', hi: 'टीवी और फ़िल्में' }, word: { en: 'Movie', kn: 'ಸಿನಿಮಾ', hi: 'फ़िल्मी' } },
  { id: 'helping', emoji: '🤝', label: { en: 'Helping others', kn: 'ಇತರರಿಗೆ ಸಹಾಯ', hi: 'दूसरों की मदद' }, word: { en: 'Kindness', kn: 'ಕರುಣೆಯ', hi: 'दयालु' } },
];

export const interestById = (id: string) => INTERESTS.find((i) => i.id === id);

/** Age bands shown on the profile (a range, not a birth date). */
export const AGE_BANDS: Record<Mode, string[]> = {
  kids: ['3–5', '6–8', '9–12', '13–17'],
  elderly: ['60–69', '70–79', '80–89', '90+'],
  caregiver: ['18–30', '31–45', '46–60', '61+'],
};

/** Friendly role words for the title, by mode (and age for kids). Only positive words. */
const ROLES: Record<'kidsYoung' | 'kids' | 'elderly' | 'caregiver', L10n[]> = {
  kidsYoung: [
    { en: 'Buddy', kn: 'ಗೆಳೆಯ', hi: 'दोस्त' },
    { en: 'Explorer', kn: 'ಅನ್ವೇಷಕ', hi: 'खोजी' },
    { en: 'Star', kn: 'ತಾರೆ', hi: 'सितारा' },
  ],
  kids: [
    { en: 'Champ', kn: 'ಚಾಂಪ್', hi: 'चैंपियन' },
    { en: 'Explorer', kn: 'ಅನ್ವೇಷಕ', hi: 'खोजी' },
    { en: 'Hero', kn: 'ಹೀರೋ', hi: 'हीरो' },
  ],
  elderly: [
    { en: 'Guru', kn: 'ಗುರು', hi: 'गुरु' },
    { en: 'Star', kn: 'ತಾರೆ', hi: 'सितारा' },
    { en: 'Friend', kn: 'ಸ್ನೇಹಿತ', hi: 'मित्र' },
  ],
  caregiver: [
    { en: 'Captain', kn: 'ಕ್ಯಾಪ್ಟನ್', hi: 'कप्तान' },
    { en: 'Hero', kn: 'ಹೀರೋ', hi: 'हीरो' },
    { en: 'Guide', kn: 'ಮಾರ್ಗದರ್ಶಿ', hi: 'मार्गदर्शक' },
  ],
};

/** Used when no interests are chosen yet. */
const DEFAULT_WORD: Record<keyof typeof ROLES, L10n> = {
  kidsYoung: { en: 'Little', kn: 'ಪುಟ್ಟ', hi: 'नन्हा' },
  kids: { en: 'Super', kn: 'ಸೂಪರ್', hi: 'सुपर' },
  elderly: { en: 'Wise', kn: 'ಜ್ಞಾನಿ', hi: 'ज्ञानी' },
  caregiver: { en: 'Caring', kn: 'ಕಾಳಜಿಯ', hi: 'स्नेही' },
};

const roleKey = (mode: Mode, ageBand?: string): keyof typeof ROLES =>
  mode === 'kids' ? (ageBand === '3–5' || ageBand === '6–8' ? 'kidsYoung' : 'kids') : mode;

/** All title ideas for a person, built from their top interests (rule-based, on-device). */
export function titleSuggestions(p: { mode: Mode; ageBand?: string; interests?: string[] }): { word: L10n; role: L10n; emoji: string }[] {
  const key = roleKey(p.mode, p.ageBand);
  const words = (p.interests || []).map(interestById).filter(Boolean).slice(0, 3) as typeof INTERESTS;
  const base = words.length ? words.map((w) => ({ word: w.word, emoji: w.emoji })) : [{ word: DEFAULT_WORD[key], emoji: p.mode === 'kids' ? '🌟' : p.mode === 'elderly' ? '🌸' : '💚' }];
  const out: { word: L10n; role: L10n; emoji: string }[] = [];
  // Interleave so "Try another" changes the interest first, then the role.
  for (const role of ROLES[key]) for (const b of base) out.push({ word: b.word, role, emoji: b.emoji });
  return out;
}

/** The title to show for a profile in the given language, or null if titles are turned off. */
export function profileTitle(
  p: { mode: Mode; ageBand?: string; interests?: string[]; titleMode?: 'auto' | 'custom' | 'off'; titleIndex?: number; customTitle?: string },
  lang: 'en' | 'kn' | 'hi',
): { text: string; emoji: string } | null {
  if (p.titleMode === 'off') return null;
  if (p.titleMode === 'custom' && p.customTitle?.trim()) return { text: p.customTitle.trim(), emoji: '✨' };
  const list = titleSuggestions(p);
  const s = list[(p.titleIndex || 0) % list.length];
  return { text: `${s.word[lang] || s.word.en} ${s.role[lang] || s.role.en}`, emoji: s.emoji };
}
