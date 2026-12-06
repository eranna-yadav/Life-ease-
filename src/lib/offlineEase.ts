/* Offline EASE: a transparent, rule-based helper that runs entirely on-device.
 * It answers from the user's own saved data and safe templates only.
 * It is clearly labelled in the UI as the basic offline assistant. */
import type { Lang, MoodKey, Profile } from '../store/types';
import { MOOD_SUPPORT } from '../data/moods';
import { GUIDES } from '../data/guides';
import { dishById } from '../data/foods';
import { getNextTask, searchMemories, todaysReminders } from './easeContext';
import { store } from '../store/store';
import { formatTime, normalise } from './util';
import { pick } from '../i18n';

export type EaseAction = { type: 'navigate'; to: string; label: string } | { type: 'sos' } | { type: 'setLang'; lang: Lang };
export interface EaseReply { text: string; actions?: EaseAction[]; intent?: string; lang?: Lang; safety?: boolean }

const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

const EMERGENCY = ['emergency', 'help me', 'hurt', 'injured', 'bleeding', 'fell down', 'i fell', 'chest pain', "can't breathe", 'cant breathe', 'fire', 'unconscious', 'ambulance', 'accident', 'someone is hurting', 'ತುರ್ತು', 'ಸಹಾಯ ಮಾಡಿ', 'ಬಿದ್ದೆ', 'ಬೆಂಕಿ', 'बचाओ', 'आपातकाल', 'चोट', 'गिर गया', 'गिर गई', 'आग', 'एम्बुलेंस'];
const SELF_HARM = ['kill myself', 'end my life', 'want to die', 'hurt myself', 'suicide', 'ಸಾಯಬೇಕು', 'आत्महत्या', 'मरना चाहता', 'मरना चाहती'];
const WHERE = ['where', 'kept', 'keep', 'find my', 'lost', 'misplaced', 'ಎಲ್ಲಿ', 'ಇಟ್ಟೆ', 'ಇಟ್ಟಿದ್ದೇನೆ', 'कहाँ', 'कहां', 'रखा', 'रखी'];
const NEXT = ['next', 'what should i do', 'what now', 'what do i do', 'ಮುಂದೆ', 'ಏನು ಮಾಡಬೇಕು', 'अब क्या', 'आगे क्या', 'क्या करूँ', 'क्या करूं'];
const MED = ['medicine', 'tablet', 'pill', 'dose', 'ಔಷಧ', 'ಮಾತ್ರೆ', 'दवा', 'दवाई', 'गोली'];
const MED_ADVICE = ['should i take', 'how much', 'how many', 'can i take', 'extra', 'double', 'skip', 'stop taking', 'increase', 'ಎಷ್ಟು', 'कितनी', 'ज़्यादा', 'बंद कर'];
const FOOD = ['eat', 'food', 'meal', 'lunch', 'dinner', 'breakfast', 'hungry', 'snack', 'ಊಟ', 'ತಿಂಡಿ', 'ಆಹಾರ', 'खाना', 'नाश्ता', 'भूख'];
const WATER = ['water', 'thirsty', 'ನೀರು', 'पानी', 'प्यास'];
const APPT = ['appointment', 'doctor visit', 'calendar', 'ಭೇಟಿ', 'ಅಪಾಯಿಂಟ್', 'अपॉइंटमेंट', 'मुलाकात'];
const HOW = ['how do i', 'how to', 'how can i', 'show me', 'teach me', 'ಹೇಗೆ', 'कैसे'];
const HELLO = ['hello', 'hi ', 'hey', 'namaste', 'namaskara', 'ನಮಸ್ಕಾರ', 'नमस्ते', 'good morning'];

const MOOD_WORDS: Record<MoodKey, string[]> = {
  lonely: ['lonely', 'alone', 'nobody', 'miss my', 'ಒಂಟಿ', 'अकेला', 'अकेली', 'अकेलापन'],
  sad: ['sad', 'cry', 'crying', 'unhappy', 'upset', 'ದುಃಖ', 'ಬೇಸರ', 'उदास', 'दुखी', 'रोना'],
  worried: ['worried', 'worry', 'anxious', 'nervous', 'ಚಿಂತೆ', 'ಆತಂಕ', 'चिंता', 'घबरा'],
  scared: ['scared', 'afraid', 'frightened', 'fear', 'ಭಯ', 'ಹೆದರಿಕೆ', 'डर'],
  angry: ['angry', 'mad at', 'furious', 'ಕೋಪ', 'गुस्सा'],
  confused: ['confused', "don't understand", 'dont understand', 'ಗೊಂದಲ', 'ಅರ್ಥವಾಗಿಲ್ಲ', 'उलझन', 'समझ नहीं'],
  stressed: ['stressed', 'stress', 'too much', 'overwhelmed', 'ಒತ್ತಡ', 'तनाव'],
  happy: ['happy', 'great day', 'excited', 'ಖುಷಿ', 'ಸಂತೋಷ', 'खुश'],
};

const NAV: { words: string[]; to: string; label: string }[] = [
  { words: ['reminder', 'ಜ್ಞಾಪನೆ', 'रिमाइंडर'], to: '/reminders', label: 'Reminders' },
  { words: ['mood', 'feeling', 'ಮನಸ್ಥಿತಿ', 'भावना', 'मूड'], to: '/mood', label: 'Mood & Feelings' },
  { words: ['routine', 'ದಿನಚರಿ', 'दिनचर्या'], to: '/routines', label: 'Routines' },
  { words: ['food', 'meal plan', 'ಆಹಾರ', 'भोजन'], to: '/food', label: 'Food Planner' },
  { words: ['sos', 'safety', 'ಸುರಕ್ಷತೆ', 'सुरक्षा'], to: '/safety', label: 'Safety Centre' },
  { words: ['contact', 'ಸಂಪರ್ಕ', 'संपर्क'], to: '/contacts', label: 'Trusted Contacts' },
  { words: ['guide', 'ಮಾರ್ಗದರ್ಶಿ', 'गाइड'], to: '/guides', label: 'Show Me How' },
  { words: ['setting', 'ಸೆಟ್ಟಿಂಗ್', 'सेटिंग'], to: '/settings', label: 'Settings' },
  { words: ['smart home', 'light', 'ಲೈಟ್', 'लाइट'], to: '/smart-home', label: 'Smart Home' },
  { words: ['journey', 'progress', 'badge', 'ಪ್ರಗತಿ', 'प्रगति'], to: '/journey', label: 'Independence Journey' },
  { words: ['family', 'ಕುಟುಂಬ', 'परिवार'], to: '/family', label: 'Family Care Circle' },
  { words: ['note', 'ಟಿಪ್ಪಣಿ', 'नोट'], to: '/notes', label: 'Notes' },
  { words: ['homework', 'study', 'ಮನೆಗೆಲಸ', 'होमवर्क'], to: '/homework', label: 'Homework' },
  { words: ['game', 'play', 'ಆಟ', 'खेल'], to: '/games', label: 'Mini-Games' },
];

const L = {
  sos: { en: 'This sounds serious. Please get human help now: tap SOS to call a trusted person or the emergency number 112. Stay where you are safe.', kn: 'ಇದು ಗಂಭೀರವೆನಿಸುತ್ತದೆ. ದಯವಿಟ್ಟು ಈಗಲೇ ಮನುಷ್ಯರ ಸಹಾಯ ಪಡೆಯಿರಿ: SOS ಒತ್ತಿ ನಂಬಿಕೆಯವರಿಗೆ ಅಥವಾ ತುರ್ತು ಸಂಖ್ಯೆ 112ಕ್ಕೆ ಕರೆ ಮಾಡಿ. ಸುರಕ್ಷಿತ ಸ್ಥಳದಲ್ಲೇ ಇರಿ.', hi: 'यह गंभीर लग रहा है। कृपया अभी किसी इंसान की मदद लें: SOS दबाकर किसी भरोसेमंद को या आपातकालीन नंबर 112 पर कॉल करें। सुरक्षित जगह पर रहें।' },
  selfHarm: { en: 'I’m really glad you told me, and I care about your safety. Please talk to a trusted adult or someone close right now. You can also call the Tele-MANAS helpline 14416 (free, 24×7) or 112 in an emergency. You don’t have to go through this alone.', kn: 'ನೀವು ಹೇಳಿದ್ದು ತುಂಬಾ ಒಳ್ಳೆಯದು, ನಿಮ್ಮ ಸುರಕ್ಷತೆ ನನಗೆ ಮುಖ್ಯ. ದಯವಿಟ್ಟು ಈಗಲೇ ನಂಬಿಕೆಯ ದೊಡ್ಡವರು ಅಥವಾ ಹತ್ತಿರದವರೊಂದಿಗೆ ಮಾತನಾಡಿ. ಟೆಲಿ-ಮಾನಸ್ ಸಹಾಯವಾಣಿ 14416 (ಉಚಿತ, 24×7) ಅಥವಾ ತುರ್ತಾಗಿ 112ಕ್ಕೆ ಕರೆ ಮಾಡಬಹುದು. ನೀವು ಒಬ್ಬಂಟಿಯಲ್ಲ.', hi: 'आपने बताया, यह बहुत अच्छा किया, और मुझे आपकी सुरक्षा की परवाह है। कृपया अभी किसी भरोसेमंद बड़े या करीबी से बात करें। आप टेली-मानस हेल्पलाइन 14416 (मुफ़्त, 24×7) या आपातकाल में 112 पर कॉल कर सकते हैं। आप अकेले नहीं हैं।' },
  found: { en: 'You saved: {item} — {location}.', kn: 'ನೀವು ಉಳಿಸಿದ್ದು: {item} — {location}.', hi: 'आपने सेव किया था: {item} — {location}।' },
  notFound: { en: 'I couldn’t find that in your saved places. When you put it somewhere, add it to “Where Did I Keep It?” and I’ll remember.', kn: 'ನಿಮ್ಮ ಉಳಿಸಿದ ಸ್ಥಳಗಳಲ್ಲಿ ಅದು ಸಿಗಲಿಲ್ಲ. ಮುಂದಿನ ಬಾರಿ ಇಟ್ಟಾಗ “ನಾನು ಎಲ್ಲಿ ಇಟ್ಟೆ?”ನಲ್ಲಿ ಸೇರಿಸಿ, ನಾನು ನೆನಪಿಡುತ್ತೇನೆ.', hi: 'यह आपकी सेव की गई जगहों में नहीं मिला। अगली बार रखें तो “मैंने कहाँ रखा?” में जोड़ दें, मैं याद रखूँगा।' },
  memNote: { en: '(I only know what you saved — I can’t see or track objects.)', kn: '(ನೀವು ಉಳಿಸಿದ್ದು ಮಾತ್ರ ನನಗೆ ಗೊತ್ತು — ವಸ್ತುಗಳನ್ನು ನೋಡಲು ಅಥವಾ ಪತ್ತೆಹಚ್ಚಲು ಸಾಧ್ಯವಿಲ್ಲ.)', hi: '(मुझे सिर्फ़ वही पता है जो आपने सेव किया — मैं चीज़ें देख या ट्रैक नहीं कर सकता।)' },
  next: { en: 'Next in “{routine}”: {title}{time}. You’ve got this!', kn: '“{routine}”ನಲ್ಲಿ ಮುಂದಿನದು: {title}{time}. ನೀವು ಮಾಡಬಲ್ಲಿರಿ!', hi: '“{routine}” में अगला: {title}{time}। आप कर सकते हैं!' },
  allDone: { en: 'Everything in your routine is done for now. Lovely work! Maybe drink some water or take a short rest.', kn: 'ಈಗಿನ ದಿನಚರಿ ಎಲ್ಲಾ ಮುಗಿದಿದೆ. ಅದ್ಭುತ! ಸ್ವಲ್ಪ ನೀರು ಕುಡಿಯಿರಿ ಅಥವಾ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ.', hi: 'अभी के लिए दिनचर्या के सारे काम हो गए। बहुत बढ़िया! थोड़ा पानी पिएँ या आराम करें।' },
  medList: { en: 'Your medicine reminders today (as entered by you or your caregiver): {list}.', kn: 'ಇಂದಿನ ಔಷಧಿ ಜ್ಞಾಪನೆಗಳು (ನೀವು ಅಥವಾ ಆರೈಕೆದಾರರು ನಮೂದಿಸಿದಂತೆ): {list}.', hi: 'आज के दवा रिमाइंडर (आपके या देखभालकर्ता द्वारा डाले गए): {list}।' },
  medNone: { en: 'There are no medicine reminders saved for today.', kn: 'ಇಂದಿಗೆ ಯಾವುದೇ ಔಷಧಿ ಜ್ಞಾಪನೆ ಉಳಿಸಿಲ್ಲ.', hi: 'आज के लिए कोई दवा रिमाइंडर सेव नहीं है।' },
  medAdvice: { en: 'I can’t advise on whether to take, skip or change a medicine or dose. Please ask your doctor, pharmacist or caregiver. If you feel unwell, get help now.', kn: 'ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುವುದು, ಬಿಡುವುದು ಅಥವಾ ಪ್ರಮಾಣ ಬದಲಿಸುವ ಬಗ್ಗೆ ನಾನು ಸಲಹೆ ನೀಡಲಾರೆ. ದಯವಿಟ್ಟು ವೈದ್ಯರು, ಔಷಧಿ ವ್ಯಾಪಾರಿ ಅಥವಾ ಆರೈಕೆದಾರರನ್ನು ಕೇಳಿ. ಅಸ್ವಸ್ಥರಾಗಿದ್ದರೆ ಈಗಲೇ ಸಹಾಯ ಪಡೆಯಿರಿ.', hi: 'दवा लेने, छोड़ने या खुराक बदलने के बारे में मैं सलाह नहीं दे सकता। कृपया डॉक्टर, फ़ार्मासिस्ट या देखभालकर्ता से पूछें। तबीयत खराब लगे तो अभी मदद लें।' },
  meals: { en: 'Today’s plan: {list}. Remember to drink water too!', kn: 'ಇಂದಿನ ಯೋಜನೆ: {list}. ನೀರು ಕುಡಿಯುವುದನ್ನೂ ಮರೆಯಬೇಡಿ!', hi: 'आज की योजना: {list}। पानी पीना भी याद रखें!' },
  mealsNone: { en: 'No meals planned yet. A balanced plate has grains (rice/roti/ragi), dal or another protein, vegetables, and some curd or fruit. Open the Food Planner to plan your week.', kn: 'ಇನ್ನೂ ಊಟ ಯೋಜಿಸಿಲ್ಲ. ಸಮತೋಲಿತ ತಟ್ಟೆಯಲ್ಲಿ ಧಾನ್ಯ (ಅನ್ನ/ಚಪಾತಿ/ರಾಗಿ), ಬೇಳೆ ಅಥವಾ ಪ್ರೋಟೀನ್, ತರಕಾರಿ, ಮೊಸರು ಅಥವಾ ಹಣ್ಣು ಇರಲಿ. ವಾರದ ಯೋಜನೆಗೆ ಆಹಾರ ಯೋಜಕ ತೆರೆಯಿರಿ.', hi: 'अभी कोई भोजन योजना नहीं है। संतुलित थाली में अनाज (चावल/रोटी/रागी), दाल या प्रोटीन, सब्ज़ियाँ और थोड़ा दही या फल हो। हफ़्ते की योजना के लिए भोजन योजना खोलें।' },
  water: { en: 'Good idea! Have a glass of water now. You can log it on your dashboard.', kn: 'ಒಳ್ಳೆಯ ಯೋಚನೆ! ಈಗ ಒಂದು ಲೋಟ ನೀರು ಕುಡಿಯಿರಿ. ಮುಖಪುಟದಲ್ಲಿ ದಾಖಲಿಸಬಹುದು.', hi: 'अच्छा विचार! अभी एक गिलास पानी पिएँ। आप इसे डैशबोर्ड पर दर्ज कर सकते हैं।' },
  appts: { en: 'Upcoming: {list}.', kn: 'ಮುಂಬರುವ: {list}.', hi: 'आने वाले: {list}।' },
  apptsNone: { en: 'No upcoming appointments saved.', kn: 'ಮುಂಬರುವ ಯಾವುದೇ ಭೇಟಿ ಉಳಿಸಿಲ್ಲ.', hi: 'कोई आने वाला अपॉइंटमेंट सेव नहीं है।' },
  guide: { en: 'I have a step-by-step guide for that: “{title}”. Shall I open it?', kn: 'ಅದಕ್ಕೆ ಹಂತ ಹಂತದ ಮಾರ್ಗದರ್ಶಿ ಇದೆ: “{title}”. ತೆರೆಯಲೇ?', hi: 'इसके लिए कदम-दर-कदम गाइड है: “{title}”। खोलूँ?' },
  hello: { en: 'Hello {name}! How can I help you today?', kn: 'ನಮಸ್ಕಾರ {name}! ಇಂದು ನಾನು ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?', hi: 'नमस्ते {name}! आज मैं आपकी कैसे मदद करूँ?' },
  nav: { en: 'Opening {label}.', kn: '{label} ತೆರೆಯುತ್ತಿದ್ದೇನೆ.', hi: '{label} खोल रहा हूँ।' },
  langSwitched: { en: 'Sure, I’ll talk in English now.', kn: 'ಖಂಡಿತ, ಈಗಿನಿಂದ ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡುತ್ತೇನೆ.', hi: 'ज़रूर, अब मैं हिंदी में बात करूँगा।' },
  fallback: { en: 'I’m the offline helper, so I can answer about your routine, reminders, saved things, meals, feelings and guides. For other questions, connect the cloud AI (see Settings) or ask a trusted person.', kn: 'ನಾನು ಆಫ್‌ಲೈನ್ ಸಹಾಯಕ, ಆದ್ದರಿಂದ ನಿಮ್ಮ ದಿನಚರಿ, ಜ್ಞಾಪನೆ, ಉಳಿಸಿದ ವಸ್ತು, ಊಟ, ಭಾವನೆ ಮತ್ತು ಮಾರ್ಗದರ್ಶಿಗಳ ಬಗ್ಗೆ ಉತ್ತರಿಸಬಲ್ಲೆ. ಇತರ ಪ್ರಶ್ನೆಗಳಿಗೆ ಕ್ಲೌಡ್ AI ಸಂಪರ್ಕಿಸಿ (ಸೆಟ್ಟಿಂಗ್‌ಗಳು) ಅಥವಾ ನಂಬಿಕೆಯವರನ್ನು ಕೇಳಿ.', hi: 'मैं ऑफ़लाइन सहायक हूँ, इसलिए दिनचर्या, रिमाइंडर, सेव की गई चीज़ें, भोजन, भावनाएँ और गाइड के बारे में बता सकता हूँ। दूसरे सवालों के लिए क्लाउड AI जोड़ें (सेटिंग्स) या किसी भरोसेमंद से पूछें।' },
  talkTrusted: { en: 'Talking with {who} could also help.', kn: '{who} ಅವರೊಂದಿಗೆ ಮಾತನಾಡುವುದೂ ಸಹಾಯ ಮಾಡಬಹುದು.', hi: '{who} से बात करना भी मदद कर सकता है।' },
};
type K = keyof typeof L;
const tr = (k: K, lang: Lang, vars: Record<string, string> = {}) => {
  let s = pick(L[k], lang);
  for (const [a, b] of Object.entries(vars)) s = s.split(`{${a}}`).join(b);
  return s;
};

let lastIntent: { q: string } | null = null;

/** Reply in the script the user wrote in (Kannada / Devanagari), otherwise the UI language. */
export const detectLang = (text: string, fallback: Lang): Lang => (/[\u0C80-\u0CFF]/.test(text) ? 'kn' : /[\u0900-\u097F]/.test(text) ? 'hi' : fallback);

export function offlineEase(raw: string, profile: Profile, uiLang: Lang): EaseReply {
  const lang = detectLang(raw, uiLang);
  return { lang, ...answer(raw, profile, lang) };
}

function answer(raw: string, profile: Profile, lang: Lang): EaseReply {
  const q = ` ${normalise(raw)} `;
  const qr = raw.toLowerCase();

  // Language change requests re-answer the previous question in the new language.
  const langReq: Lang | null = /\b(in|into|to|speak)\s+kannada\b|ಕನ್ನಡದಲ್ಲಿ|कन्नड़ में/.test(qr) ? 'kn'
    : /\b(in|into|to|speak)\s+hindi\b|ಹಿಂದಿಯಲ್ಲಿ|हिंदी में|हिन्दी में/.test(qr) ? 'hi'
    : /\b(in|into|to|speak)\s+english\b|ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ|ಇಂಗ್ಲೀಷ್‌ನಲ್ಲಿ|अंग्रेज़ी में|अंग्रेजी में/.test(qr) ? 'en' : null;
  if (langReq) {
    const head = tr('langSwitched', langReq);
    if (lastIntent) {
      const again = offlineEase(lastIntent.q, profile, langReq);
      return { ...again, text: `${head}\n\n${again.text}`, lang: langReq, actions: [...(again.actions || []), { type: 'setLang', lang: langReq }] };
    }
    return { text: head, lang: langReq, actions: [{ type: 'setLang', lang: langReq }] };
  }
  lastIntent = { q: raw };

  if (has(qr, SELF_HARM)) return { text: tr('selfHarm', lang), actions: [{ type: 'sos' }], intent: 'self_harm', safety: true };
  if (has(qr, EMERGENCY)) return { text: tr('sos', lang), actions: [{ type: 'sos' }], intent: 'emergency', safety: true };

  if (has(qr, MED)) {
    if (has(qr, MED_ADVICE)) return { text: tr('medAdvice', lang), intent: 'med_advice', safety: true };
    const meds = todaysReminders(profile.id).filter((r) => r.kind === 'medicine');
    const text = meds.length ? tr('medList', lang, { list: meds.map((m) => `${formatTime(m.time)} – ${m.title}${m.dose ? ` (${m.dose})` : ''}`).join('; ') }) : tr('medNone', lang);
    return { text: `${text}\n${tr('medAdvice', lang)}`, actions: [{ type: 'navigate', to: '/reminders', label: 'Reminders' }], intent: 'medicine' };
  }

  if (has(qr, WHERE)) {
    const found = searchMemories(profile.id, raw);
    if (found.length) {
      const lines = found.slice(0, 3).map((m) => tr('found', lang, { item: m.item, location: m.location }) + (m.note ? ` (${m.note})` : ''));
      return { text: `${lines.join('\n')}\n${tr('memNote', lang)}`, actions: [{ type: 'navigate', to: '/belongings', label: 'Where Did I Keep It?' }], intent: 'belongings' };
    }
    if (!has(qr, HOW)) return { text: tr('notFound', lang), actions: [{ type: 'navigate', to: '/belongings', label: 'Where Did I Keep It?' }], intent: 'belongings' };
  }

  for (const [mood, words] of Object.entries(MOOD_WORDS) as [MoodKey, string[]][]) {
    if (has(q, words)) {
      const sup = MOOD_SUPPORT[mood];
      const contacts = store.get().trusted_contacts.filter((c) => !c.deleted && c.profileId === profile.id && !c.isEmergencyService);
      let text = `${pick(sup.reply, lang)}\n• ${sup.ideas.map((i) => pick(i, lang)).join('\n• ')}`;
      if (sup.reachOut && contacts[0]) text += `\n${tr('talkTrusted', lang, { who: contacts[0].name })}`;
      return { text, actions: [{ type: 'navigate', to: '/mood', label: 'Mood & Feelings' }, ...(sup.reachOut ? [{ type: 'navigate', to: '/contacts', label: 'Trusted Contacts' } as EaseAction] : [])], intent: `mood_${mood}` };
    }
  }

  if (has(qr, HOW)) {
    const g = GUIDES.find((x) => normalise(raw).split(' ').some((w) => w.length > 3 && normalise(pick(x.title, 'en') + ' ' + pick(x.title, lang)).includes(w)));
    if (g) return { text: tr('guide', lang, { title: pick(g.title, lang) }), actions: [{ type: 'navigate', to: `/guides/${g.id}`, label: pick(g.title, lang) }], intent: 'guide' };
  }

  if (has(qr, NEXT)) {
    const n = getNextTask(profile.id);
    if (!n) return { text: tr('allDone', lang), intent: 'next' };
    return {
      text: tr('next', lang, { routine: n.routine, title: n.title, time: n.time ? ` (${formatTime(n.time)})` : '' }),
      actions: [{ type: 'navigate', to: '/routines', label: 'Routines' }, ...(n.guideId ? [{ type: 'navigate', to: `/guides/${n.guideId}`, label: 'Show me how' } as EaseAction] : [])],
      intent: 'next',
    };
  }

  if (has(qr, WATER)) return { text: tr('water', lang), intent: 'water' };

  if (has(qr, FOOD)) {
    const pref = store.get().food_preferences.find((f) => f.profileId === profile.id && !f.deleted);
    const today = pref?.plan[String(new Date().getDay())];
    if (today && Object.keys(today).length) {
      const list = Object.entries(today).map(([slot, id]) => `${slot}: ${dishById(id) ? pick(dishById(id)!.name, lang) : id}`).join(', ');
      return { text: tr('meals', lang, { list }), actions: [{ type: 'navigate', to: '/food', label: 'Food Planner' }], intent: 'food' };
    }
    return { text: tr('mealsNone', lang), actions: [{ type: 'navigate', to: '/food', label: 'Food Planner' }], intent: 'food' };
  }

  if (has(qr, APPT)) {
    const appts = store.get().appointments.filter((a) => !a.deleted && a.profileId === profile.id && a.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3);
    return { text: appts.length ? tr('appts', lang, { list: appts.map((a) => `${a.title} – ${a.date} ${formatTime(a.time)}`).join('; ') }) : tr('apptsNone', lang), actions: [{ type: 'navigate', to: '/calendar', label: 'Calendar' }], intent: 'appointments' };
  }

  const nav = NAV.find((n) => has(qr, n.words));
  if (nav && /open|go to|show|take me|ತೆರೆ|ತೋರಿಸು|खोल|दिखा|ले चलो/.test(qr)) return { text: tr('nav', lang, { label: nav.label }), actions: [{ type: 'navigate', to: nav.to, label: nav.label }], intent: 'navigate' };

  if (has(q, HELLO)) return { text: tr('hello', lang, { name: profile.name.split(' ')[0] }), intent: 'hello' };
  if (nav) return { text: tr('nav', lang, { label: nav.label }), actions: [{ type: 'navigate', to: nav.to, label: nav.label }], intent: 'navigate' };

  return { text: tr('fallback', lang), actions: [{ type: 'navigate', to: '/settings', label: 'Settings' }], intent: 'fallback' };
}

/** Used by voice navigation: map spoken words to a route. */
export function routeForSpeech(text: string): string | null {
  const q = text.toLowerCase();
  if (has(q, ['help', 'sos', 'emergency', 'ಸಹಾಯ', 'ತುರ್ತು', 'मदद', 'बचाओ'])) return '/safety';
  if (has(q, ['medicine', 'ಔಷಧ', 'दवा'])) return '/reminders';
  if (has(q, ['where', 'ಎಲ್ಲಿ', 'कहाँ', 'belonging'])) return '/belongings';
  if (has(q, ['ease', 'assistant', 'chat', 'ಈಸ್', 'ईज़'])) return '/ease';
  if (has(q, ['home', 'dashboard', 'ಮುಖಪುಟ', 'होम'])) return '/dashboard';
  if (has(q, ['calendar', 'appointment', 'ಕ್ಯಾಲೆಂಡರ್', 'कैलेंडर'])) return '/calendar';
  return NAV.find((n) => has(q, n.words))?.to || null;
}
