import type { L10n } from '../i18n';
import type { MoodKey } from '../store/types';

export const MOODS: { key: MoodKey; emoji: string; color: string }[] = [
  { key: 'happy', emoji: '😊', color: 'bg-yellow-100 border-yellow-300 dark:bg-yellow-900/30' },
  { key: 'sad', emoji: '😢', color: 'bg-sky-100 border-sky-300 dark:bg-sky-900/30' },
  { key: 'worried', emoji: '😟', color: 'bg-orange-100 border-orange-300 dark:bg-orange-900/30' },
  { key: 'lonely', emoji: '🥺', color: 'bg-purple-100 border-purple-300 dark:bg-purple-900/30' },
  { key: 'scared', emoji: '😨', color: 'bg-indigo-100 border-indigo-300 dark:bg-indigo-900/30' },
  { key: 'angry', emoji: '😠', color: 'bg-red-100 border-red-300 dark:bg-red-900/30' },
  { key: 'confused', emoji: '😕', color: 'bg-teal-100 border-teal-300 dark:bg-teal-900/30' },
  { key: 'stressed', emoji: '😣', color: 'bg-pink-100 border-pink-300 dark:bg-pink-900/30' },
];

/** Supportive, non-diagnostic replies used by Offline EASE and shown on the mood page. */
export const MOOD_SUPPORT: Record<MoodKey, { reply: L10n; ideas: L10n[]; reachOut: boolean }> = {
  happy: {
    reply: { en: 'That’s lovely to hear! What made you smile today?', kn: 'ಕೇಳಿ ತುಂಬಾ ಖುಷಿಯಾಯಿತು! ಇಂದು ನಿಮ್ಮನ್ನು ನಗಿಸಿದ್ದು ಏನು?', hi: 'यह सुनकर बहुत अच्छा लगा! आज आपको किस बात ने मुस्कुराया?' },
    ideas: [
      { en: 'Share the good news with someone you love', kn: 'ಒಳ್ಳೆಯ ಸುದ್ದಿಯನ್ನು ಪ್ರೀತಿಪಾತ್ರರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ', hi: 'अच्छी खबर किसी अपने के साथ बाँटें' },
      { en: 'Write it in your notes to remember', kn: 'ನೆನಪಿಗಾಗಿ ಟಿಪ್ಪಣಿಯಲ್ಲಿ ಬರೆಯಿರಿ', hi: 'याद रखने के लिए नोट्स में लिखें' },
    ],
    reachOut: false,
  },
  sad: {
    reply: { en: 'I’m sorry you’re feeling sad. It’s okay to feel this way. Would you like to tell me what happened?', kn: 'ನಿಮಗೆ ದುಃಖವಾಗಿರುವುದಕ್ಕೆ ಬೇಸರವಾಗಿದೆ. ಹೀಗೆ ಅನಿಸುವುದು ಸಹಜ. ಏನಾಯಿತು ಎಂದು ಹೇಳುವಿರಾ?', hi: 'मुझे दुख है कि आप उदास हैं। ऐसा महसूस करना ठीक है। क्या बताना चाहेंगे कि क्या हुआ?' },
    ideas: [
      { en: 'Take 5 slow breaths', kn: '5 ನಿಧಾನ ಉಸಿರು ತೆಗೆದುಕೊಳ್ಳಿ', hi: '5 धीमी साँसें लें' },
      { en: 'Listen to a favourite song', kn: 'ಇಷ್ಟದ ಹಾಡು ಕೇಳಿ', hi: 'पसंदीदा गाना सुनें' },
      { en: 'Call someone you trust', kn: 'ನಂಬಿಕೆಯವರಿಗೆ ಕರೆ ಮಾಡಿ', hi: 'किसी भरोसेमंद को कॉल करें' },
    ],
    reachOut: true,
  },
  worried: {
    reply: { en: 'Worries can feel heavy. Let’s slow down together. What is worrying you?', kn: 'ಚಿಂತೆ ಭಾರವೆನಿಸಬಹುದು. ಜೊತೆಯಾಗಿ ನಿಧಾನಿಸೋಣ. ನಿಮಗೆ ಏನು ಚಿಂತೆ?', hi: 'चिंता भारी लग सकती है। चलिए साथ में धीमे चलें। आपको किस बात की चिंता है?' },
    ideas: [
      { en: 'Breathe in for 4, hold 4, out for 4', kn: '4 ಎಣಿಕೆ ಉಸಿರೆಳೆ, 4 ಹಿಡಿ, 4 ಬಿಡು', hi: '4 तक साँस लें, 4 रोकें, 4 तक छोड़ें' },
      { en: 'Write the worry down', kn: 'ಚಿಂತೆಯನ್ನು ಬರೆಯಿರಿ', hi: 'चिंता लिख डालें' },
      { en: 'Tell a trusted adult', kn: 'ನಂಬಿಕೆಯ ದೊಡ್ಡವರಿಗೆ ಹೇಳಿ', hi: 'किसी भरोसेमंद बड़े को बताएँ' },
    ],
    reachOut: true,
  },
  lonely: {
    reply: { en: 'Feeling lonely is hard, and I’m glad you told me. I’m here to chat. Is there someone you’d like to call today?', kn: 'ಒಂಟಿತನ ಕಷ್ಟ, ನೀವು ಹೇಳಿದ್ದು ಒಳ್ಳೆಯದಾಯಿತು. ಮಾತನಾಡಲು ನಾನಿದ್ದೇನೆ. ಇಂದು ಯಾರಿಗಾದರೂ ಕರೆ ಮಾಡಲು ಬಯಸುವಿರಾ?', hi: 'अकेलापन मुश्किल होता है, और अच्छा हुआ आपने बताया। मैं बात करने के लिए यहाँ हूँ। क्या आज किसी को कॉल करना चाहेंगे?' },
    ideas: [
      { en: 'Call a family member or friend', kn: 'ಕುಟುಂಬದವರು ಅಥವಾ ಸ್ನೇಹಿತರಿಗೆ ಕರೆ ಮಾಡಿ', hi: 'परिवार या दोस्त को कॉल करें' },
      { en: 'Step outside or sit by a window', kn: 'ಹೊರಗೆ ಹೋಗಿ ಅಥವಾ ಕಿಟಕಿ ಬಳಿ ಕುಳಿತುಕೊಳ್ಳಿ', hi: 'बाहर निकलें या खिड़की के पास बैठें' },
      { en: 'Look at old photos and share a memory', kn: 'ಹಳೆಯ ಫೋಟೋ ನೋಡಿ ನೆನಪು ಹಂಚಿಕೊಳ್ಳಿ', hi: 'पुरानी तस्वीरें देखें और कोई याद बाँटें' },
    ],
    reachOut: true,
  },
  scared: {
    reply: { en: 'I hear you. Feeling scared is not your fault. Are you safe right now? If not, please use the SOS button or call a trusted adult straight away.', kn: 'ನಾನು ಕೇಳುತ್ತಿದ್ದೇನೆ. ಭಯವಾಗುವುದು ನಿಮ್ಮ ತಪ್ಪಲ್ಲ. ಈಗ ನೀವು ಸುರಕ್ಷಿತವಾಗಿದ್ದೀರಾ? ಇಲ್ಲದಿದ್ದರೆ SOS ಬಟನ್ ಒತ್ತಿ ಅಥವಾ ತಕ್ಷಣ ನಂಬಿಕೆಯ ದೊಡ್ಡವರಿಗೆ ಕರೆ ಮಾಡಿ.', hi: 'मैं सुन रहा हूँ। डरना आपकी गलती नहीं है। क्या आप अभी सुरक्षित हैं? नहीं तो SOS बटन दबाएँ या तुरंत किसी भरोसेमंद बड़े को कॉल करें।' },
    ideas: [
      { en: 'Go near a trusted adult', kn: 'ನಂಬಿಕೆಯ ದೊಡ್ಡವರ ಬಳಿ ಹೋಗಿ', hi: 'किसी भरोसेमंद बड़े के पास जाएँ' },
      { en: 'Turn on a light', kn: 'ಲೈಟ್ ಹಚ್ಚಿ', hi: 'लाइट जलाएँ' },
      { en: 'Hug a pillow and breathe slowly', kn: 'ದಿಂಬು ಅಪ್ಪಿಕೊಂಡು ನಿಧಾನವಾಗಿ ಉಸಿರಾಡಿ', hi: 'तकिया गले लगाकर धीरे साँस लें' },
    ],
    reachOut: true,
  },
  angry: {
    reply: { en: 'It’s okay to feel angry. Let’s cool down before we act. What made you angry?', kn: 'ಕೋಪ ಬರುವುದು ಸಹಜ. ಏನಾದರೂ ಮಾಡುವ ಮೊದಲು ಶಾಂತವಾಗೋಣ. ಏನು ಕೋಪ ತರಿಸಿತು?', hi: 'गुस्सा आना ठीक है। कुछ करने से पहले शांत हो लें। किस बात पर गुस्सा आया?' },
    ideas: [
      { en: 'Count slowly to 10', kn: 'ನಿಧಾನವಾಗಿ 10ರವರೆಗೆ ಎಣಿಸಿ', hi: 'धीरे-धीरे 10 तक गिनें' },
      { en: 'Drink a glass of water', kn: 'ಒಂದು ಲೋಟ ನೀರು ಕುಡಿಯಿರಿ', hi: 'एक गिलास पानी पिएँ' },
      { en: 'Squeeze and relax your hands', kn: 'ಕೈ ಬಿಗಿ ಹಿಡಿದು ಸಡಿಲಿಸಿ', hi: 'मुट्ठी कसें और ढीली छोड़ें' },
    ],
    reachOut: false,
  },
  confused: {
    reply: { en: 'No problem — let’s figure it out step by step. What is confusing you?', kn: 'ಪರವಾಗಿಲ್ಲ — ಹಂತ ಹಂತವಾಗಿ ತಿಳಿಯೋಣ. ಏನು ಗೊಂದಲವಾಗಿದೆ?', hi: 'कोई बात नहीं — चलिए कदम-दर-कदम समझते हैं। किस बात में उलझन है?' },
    ideas: [
      { en: 'Open “Show Me How” guides', kn: '“ಹೇಗೆ ಎಂದು ತೋರಿಸು” ತೆರೆಯಿರಿ', hi: '“मुझे दिखाओ कैसे” खोलें' },
      { en: 'Ask EASE a question', kn: 'ಈಸ್‌ಗೆ ಪ್ರಶ್ನೆ ಕೇಳಿ', hi: 'ईज़ से सवाल पूछें' },
      { en: 'Ask a family member to help', kn: 'ಕುಟುಂಬದವರ ಸಹಾಯ ಕೇಳಿ', hi: 'परिवार से मदद माँगें' },
    ],
    reachOut: false,
  },
  stressed: {
    reply: { en: 'That sounds like a lot. Let’s take one small thing at a time. Would a short breathing break help?', kn: 'ಅದು ತುಂಬಾ ಎನಿಸುತ್ತದೆ. ಒಂದೊಂದೇ ಸಣ್ಣ ಕೆಲಸ ಮಾಡೋಣ. ಸ್ವಲ್ಪ ಉಸಿರಾಟದ ವಿರಾಮ ಸಹಾಯ ಮಾಡಬಹುದೇ?', hi: 'यह बहुत ज़्यादा लग रहा है। एक-एक छोटा काम करें। क्या एक छोटा साँस वाला ब्रेक मदद करेगा?' },
    ideas: [
      { en: 'Stretch your arms and shoulders', kn: 'ಕೈ ಮತ್ತು ಭುಜ ಚಾಚಿ', hi: 'हाथ और कंधे फैलाएँ' },
      { en: 'Make a short to-do list', kn: 'ಸಣ್ಣ ಕೆಲಸದ ಪಟ್ಟಿ ಮಾಡಿ', hi: 'छोटी सी काम की सूची बनाएँ' },
      { en: 'Take a 5-minute break', kn: '5 ನಿಮಿಷ ವಿರಾಮ ತೆಗೆದುಕೊಳ್ಳಿ', hi: '5 मिनट का ब्रेक लें' },
    ],
    reachOut: true,
  },
};

export const SAFETY_TIPS: { icon: string; text: L10n }[] = [
  { icon: '🚪', text: { en: 'Keep the door locked. Don’t open it to strangers.', kn: 'ಬಾಗಿಲು ಹಾಕಿಡಿ. ಅಪರಿಚಿತರಿಗೆ ತೆರೆಯಬೇಡಿ.', hi: 'दरवाज़ा बंद रखें। अजनबियों के लिए न खोलें।' } },
  { icon: '🔥', text: { en: 'Don’t use the stove or matches alone.', kn: 'ಒಬ್ಬರೇ ಒಲೆ ಅಥವಾ ಬೆಂಕಿಕಡ್ಡಿ ಬಳಸಬೇಡಿ.', hi: 'अकेले चूल्हा या माचिस न इस्तेमाल करें।' } },
  { icon: '📞', text: { en: 'Know who to call: your trusted contacts and 112.', kn: 'ಯಾರಿಗೆ ಕರೆ ಮಾಡಬೇಕು ತಿಳಿದಿರಲಿ: ವಿಶ್ವಾಸಾರ್ಹ ಸಂಪರ್ಕಗಳು ಮತ್ತು 112.', hi: 'जानें किसे कॉल करना है: भरोसेमंद संपर्क और 112।' } },
  { icon: '🔌', text: { en: 'Keep away from electrical sockets and wires.', kn: 'ವಿದ್ಯುತ್ ಸಾಕೆಟ್ ಮತ್ತು ತಂತಿಗಳಿಂದ ದೂರವಿರಿ.', hi: 'बिजली के सॉकेट और तारों से दूर रहें।' } },
  { icon: '🚶', text: { en: 'Move slowly; use handrails and keep floors dry to avoid falls.', kn: 'ನಿಧಾನವಾಗಿ ನಡೆಯಿರಿ; ಬೀಳದಂತೆ ಹಿಡಿಕೆ ಬಳಸಿ, ನೆಲ ಒಣಗಿರಲಿ.', hi: 'धीरे चलें; गिरने से बचने के लिए रेलिंग पकड़ें और फ़र्श सूखा रखें।' } },
  { icon: '💬', text: { en: 'If something feels wrong, tell a trusted adult. You will not be in trouble.', kn: 'ಏನಾದರೂ ಸರಿಯಿಲ್ಲ ಅನಿಸಿದರೆ ನಂಬಿಕೆಯ ದೊಡ್ಡವರಿಗೆ ಹೇಳಿ. ನಿಮಗೆ ತೊಂದರೆಯಾಗುವುದಿಲ್ಲ.', hi: 'कुछ गलत लगे तो किसी भरोसेमंद बड़े को बताएँ। आपको डाँट नहीं पड़ेगी।' } },
];

export const BADGES: { id: string; emoji: string; title: string; need: number; kind: 'total' | 'streak' | 'guides' | 'mood' | 'water' }[] = [
  { id: 'first-step', emoji: '👣', title: 'First Step', need: 1, kind: 'total' },
  { id: 'helper-10', emoji: '⭐', title: 'Ten Done', need: 10, kind: 'total' },
  { id: 'helper-50', emoji: '🌟', title: 'Fifty Strong', need: 50, kind: 'total' },
  { id: 'streak-3', emoji: '🔥', title: '3-Day Rhythm', need: 3, kind: 'streak' },
  { id: 'streak-7', emoji: '🏆', title: 'Week Champion', need: 7, kind: 'streak' },
  { id: 'learner', emoji: '📘', title: 'Quick Learner', need: 1, kind: 'guides' },
  { id: 'feelings', emoji: '💛', title: 'Feelings Friend', need: 3, kind: 'mood' },
  { id: 'hydrated', emoji: '💧', title: 'Water Hero', need: 8, kind: 'water' },
];
