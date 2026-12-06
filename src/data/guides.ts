import type { L10n } from '../i18n';

export interface GuideStep { icon: string; bg: string; text: L10n }
export interface Guide { id: string; title: L10n; icon: string; audience: ('kids' | 'elderly' | 'all')[]; steps: GuideStep[] }

/** Visual step-by-step guides (available offline). Illustrations are large emoji scenes. */
export const GUIDES: Guide[] = [
  {
    id: 'brush-teeth', icon: '🪥', audience: ['kids', 'all'],
    title: { en: 'Brush your teeth', kn: 'ಹಲ್ಲುಜ್ಜುವುದು', hi: 'दाँत ब्रश करना' },
    steps: [
      { icon: '🚰', bg: 'from-sky-100 to-sky-200', text: { en: 'Wet your toothbrush with a little water.', kn: 'ಹಲ್ಲುಜ್ಜುವ ಬ್ರಷ್ ಅನ್ನು ಸ್ವಲ್ಪ ನೀರಿನಿಂದ ಒದ್ದೆ ಮಾಡು.', hi: 'टूथब्रश को थोड़े पानी से गीला करो।' } },
      { icon: '🫛', bg: 'from-mint-100 to-mint-200', text: { en: 'Put a pea-sized bit of toothpaste on it.', kn: 'ಬಟಾಣಿ ಗಾತ್ರದಷ್ಟು ಪೇಸ್ಟ್ ಹಾಕು.', hi: 'उस पर मटर के दाने जितना टूथपेस्ट लगाओ।' } },
      { icon: '😁', bg: 'from-cream-200 to-cream-300', text: { en: 'Brush the front teeth in small circles.', kn: 'ಮುಂದಿನ ಹಲ್ಲುಗಳನ್ನು ಸಣ್ಣ ವೃತ್ತಗಳಲ್ಲಿ ಉಜ್ಜು.', hi: 'आगे के दाँतों को छोटे-छोटे गोल घुमाकर ब्रश करो।' } },
      { icon: '🦷', bg: 'from-teal-100 to-teal-200', text: { en: 'Brush the back teeth, top and bottom.', kn: 'ಹಿಂದಿನ ಹಲ್ಲುಗಳನ್ನು ಮೇಲೆ ಮತ್ತು ಕೆಳಗೆ ಉಜ್ಜು.', hi: 'पीछे के दाँत ऊपर और नीचे ब्रश करो।' } },
      { icon: '👅', bg: 'from-pink-100 to-pink-200', text: { en: 'Gently brush your tongue too.', kn: 'ನಾಲಿಗೆಯನ್ನೂ ಮೆತ್ತಗೆ ಉಜ್ಜು.', hi: 'जीभ को भी धीरे से साफ़ करो।' } },
      { icon: '💦', bg: 'from-sky-100 to-teal-100', text: { en: 'Spit, rinse your mouth and the brush. All clean!', kn: 'ಉಗುಳು, ಬಾಯಿ ಮತ್ತು ಬ್ರಷ್ ತೊಳೆ. ಸ್ವಚ್ಛ!', hi: 'थूको, मुँह और ब्रश धो लो। एकदम साफ़!' } },
    ],
  },
  {
    id: 'wash-hands', icon: '🧼', audience: ['kids', 'elderly', 'all'],
    title: { en: 'Wash your hands', kn: 'ಕೈ ತೊಳೆಯುವುದು', hi: 'हाथ धोना' },
    steps: [
      { icon: '🚿', bg: 'from-sky-100 to-sky-200', text: { en: 'Wet your hands with clean water.', kn: 'ಶುದ್ಧ ನೀರಿನಿಂದ ಕೈ ಒದ್ದೆ ಮಾಡಿ.', hi: 'साफ़ पानी से हाथ गीले करें।' } },
      { icon: '🧼', bg: 'from-mint-100 to-mint-200', text: { en: 'Rub soap on both hands.', kn: 'ಎರಡೂ ಕೈಗಳಿಗೆ ಸೋಪು ಹಚ್ಚಿ.', hi: 'दोनों हाथों पर साबुन लगाएँ।' } },
      { icon: '🤲', bg: 'from-cream-200 to-cream-300', text: { en: 'Scrub palms, backs, fingers and nails for 20 seconds.', kn: 'ಅಂಗೈ, ಹಿಂಭಾಗ, ಬೆರಳು, ಉಗುರುಗಳನ್ನು 20 ಸೆಕೆಂಡ್ ಉಜ್ಜಿ.', hi: 'हथेली, पीछे का हिस्सा, उँगलियाँ और नाखून 20 सेकंड रगड़ें।' } },
      { icon: '💧', bg: 'from-teal-100 to-teal-200', text: { en: 'Rinse off all the soap.', kn: 'ಸೋಪನ್ನು ಸಂಪೂರ್ಣ ತೊಳೆಯಿರಿ.', hi: 'सारा साबुन धो दें।' } },
      { icon: '🧻', bg: 'from-sky-100 to-mint-100', text: { en: 'Dry with a clean towel.', kn: 'ಸ್ವಚ್ಛ ಟವೆಲ್‌ನಿಂದ ಒರೆಸಿ.', hi: 'साफ़ तौलिये से सुखाएँ।' } },
    ],
  },
  {
    id: 'pack-bag', icon: '🎒', audience: ['kids'],
    title: { en: 'Pack your school bag', kn: 'ಶಾಲೆಯ ಚೀಲ ತಯಾರಿಸು', hi: 'स्कूल बैग तैयार करना' },
    steps: [
      { icon: '📅', bg: 'from-sky-100 to-sky-200', text: { en: 'Check tomorrow’s timetable.', kn: 'ನಾಳೆಯ ವೇಳಾಪಟ್ಟಿ ನೋಡು.', hi: 'कल की समय-सारणी देखो।' } },
      { icon: '📚', bg: 'from-cream-200 to-cream-300', text: { en: 'Put in the books and notebooks you need.', kn: 'ಬೇಕಾದ ಪುಸ್ತಕ ಮತ್ತು ನೋಟ್‌ಬುಕ್ ಹಾಕು.', hi: 'ज़रूरी किताबें और कॉपियाँ रखो।' } },
      { icon: '✏️', bg: 'from-mint-100 to-mint-200', text: { en: 'Check your pencil box: pencil, eraser, sharpener.', kn: 'ಪೆನ್ಸಿಲ್ ಬಾಕ್ಸ್ ನೋಡು: ಪೆನ್ಸಿಲ್, ರಬ್ಬರ್, ಶಾರ್ಪನರ್.', hi: 'पेंसिल बॉक्स देखो: पेंसिल, रबर, शार्पनर।' } },
      { icon: '📝', bg: 'from-teal-100 to-teal-200', text: { en: 'Add finished homework.', kn: 'ಮುಗಿಸಿದ ಮನೆಗೆಲಸ ಹಾಕು.', hi: 'पूरा किया होमवर्क रखो।' } },
      { icon: '🍱', bg: 'from-orange-100 to-orange-200', text: { en: 'Remember your lunch box and water bottle.', kn: 'ಊಟದ ಡಬ್ಬಿ ಮತ್ತು ನೀರಿನ ಬಾಟಲಿ ಮರೆಯಬೇಡ.', hi: 'टिफ़िन और पानी की बोतल याद रखो।' } },
    ],
  },
  {
    id: 'medicine-check', icon: '💊', audience: ['elderly'],
    title: { en: 'Take medicines safely', kn: 'ಔಷಧಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ತೆಗೆದುಕೊಳ್ಳಿ', hi: 'दवा सुरक्षित तरीके से लेना' },
    steps: [
      { icon: '👓', bg: 'from-sky-100 to-sky-200', text: { en: 'Wear your glasses and sit in good light.', kn: 'ಕನ್ನಡಕ ಹಾಕಿ, ಚೆನ್ನಾಗಿ ಬೆಳಕಿರುವಲ್ಲಿ ಕುಳಿತುಕೊಳ್ಳಿ.', hi: 'चश्मा पहनें और अच्छी रोशनी में बैठें।' } },
      { icon: '📋', bg: 'from-cream-200 to-cream-300', text: { en: 'Open your medicine reminder in LIFE-EASE and read the name and dose entered by your doctor or caregiver.', kn: 'ಲೈಫ್-ಈಸ್‌ನಲ್ಲಿ ಔಷಧಿ ಜ್ಞಾಪನೆ ತೆರೆದು ವೈದ್ಯರು/ಆರೈಕೆದಾರರು ನಮೂದಿಸಿದ ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣ ಓದಿ.', hi: 'लाइफ-ईज़ में दवा रिमाइंडर खोलें और डॉक्टर/देखभालकर्ता द्वारा लिखा नाम और खुराक पढ़ें।' } },
      { icon: '💊', bg: 'from-mint-100 to-mint-200', text: { en: 'Match it with the name on the strip or bottle.', kn: 'ಪಟ್ಟಿ ಅಥವಾ ಬಾಟಲಿಯ ಮೇಲಿನ ಹೆಸರಿನೊಂದಿಗೆ ಹೊಂದಿಸಿ.', hi: 'पत्ते या बोतल पर लिखे नाम से मिलाएँ।' } },
      { icon: '🥛', bg: 'from-teal-100 to-teal-200', text: { en: 'Take it with water, as your doctor advised.', kn: 'ವೈದ್ಯರು ಹೇಳಿದಂತೆ ನೀರಿನೊಂದಿಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.', hi: 'डॉक्टर की सलाह के अनुसार पानी के साथ लें।' } },
      { icon: '✅', bg: 'from-mint-100 to-teal-100', text: { en: 'Tap “Mark as taken”. If unsure, call your caregiver or pharmacist — do not guess.', kn: '“ತೆಗೆದುಕೊಂಡೆ” ಒತ್ತಿ. ಅನುಮಾನವಿದ್ದರೆ ಆರೈಕೆದಾರ ಅಥವಾ ಔಷಧಿ ವ್ಯಾಪಾರಿಗೆ ಕರೆ ಮಾಡಿ — ಊಹಿಸಬೇಡಿ.', hi: '“ले ली” दबाएँ। संदेह हो तो देखभालकर्ता या फ़ार्मासिस्ट को कॉल करें — अंदाज़ा न लगाएँ।' } },
    ],
  },
  {
    id: 'video-call', icon: '📱', audience: ['elderly'],
    title: { en: 'Make a video call', kn: 'ವೀಡಿಯೊ ಕರೆ ಮಾಡುವುದು', hi: 'वीडियो कॉल करना' },
    steps: [
      { icon: '🔓', bg: 'from-sky-100 to-sky-200', text: { en: 'Unlock your phone.', kn: 'ನಿಮ್ಮ ಫೋನ್ ಅನ್‌ಲಾಕ್ ಮಾಡಿ.', hi: 'फ़ोन अनलॉक करें।' } },
      { icon: '💬', bg: 'from-mint-100 to-mint-200', text: { en: 'Open your calling app (for example WhatsApp).', kn: 'ಕರೆ ಆ್ಯಪ್ ತೆರೆಯಿರಿ (ಉದಾ: WhatsApp).', hi: 'कॉलिंग ऐप खोलें (जैसे WhatsApp)।' } },
      { icon: '👨‍👩‍👧', bg: 'from-cream-200 to-cream-300', text: { en: 'Tap the name of the person you want to call.', kn: 'ನೀವು ಕರೆ ಮಾಡಬೇಕಾದವರ ಹೆಸರು ಒತ್ತಿ.', hi: 'जिसे कॉल करना है उसके नाम पर टैप करें।' } },
      { icon: '📹', bg: 'from-teal-100 to-teal-200', text: { en: 'Tap the camera icon at the top.', kn: 'ಮೇಲಿರುವ ಕ್ಯಾಮೆರಾ ಚಿಹ್ನೆ ಒತ್ತಿ.', hi: 'ऊपर कैमरा वाले निशान पर टैप करें।' } },
      { icon: '😊', bg: 'from-pink-100 to-pink-200', text: { en: 'Hold the phone in front of your face and say hello!', kn: 'ಫೋನನ್ನು ಮುಖದ ಎದುರು ಹಿಡಿದು ನಮಸ್ಕಾರ ಹೇಳಿ!', hi: 'फ़ोन चेहरे के सामने रखें और नमस्ते कहें!' } },
    ],
  },
  {
    id: 'use-sos', icon: '🆘', audience: ['kids', 'elderly', 'all'],
    title: { en: 'Use the SOS button', kn: 'SOS ಬಟನ್ ಬಳಸುವುದು', hi: 'SOS बटन इस्तेमाल करना' },
    steps: [
      { icon: '🔴', bg: 'from-red-100 to-red-200', text: { en: 'Tap the red SOS button at the top of any screen.', kn: 'ಯಾವುದೇ ಪರದೆಯ ಮೇಲಿರುವ ಕೆಂಪು SOS ಬಟನ್ ಒತ್ತಿ.', hi: 'किसी भी स्क्रीन पर ऊपर लाल SOS बटन दबाएँ।' } },
      { icon: '🧭', bg: 'from-cream-200 to-cream-300', text: { en: 'Choose what kind of help you need.', kn: 'ನಿಮಗೆ ಯಾವ ಸಹಾಯ ಬೇಕು ಎಂದು ಆರಿಸಿ.', hi: 'चुनें कि आपको किस तरह की मदद चाहिए।' } },
      { icon: '📞', bg: 'from-mint-100 to-mint-200', text: { en: 'Pick a person or the emergency number, then confirm the call.', kn: 'ಒಬ್ಬರನ್ನು ಅಥವಾ ತುರ್ತು ಸಂಖ್ಯೆಯನ್ನು ಆರಿಸಿ, ಕರೆಯನ್ನು ಖಚಿತಪಡಿಸಿ.', hi: 'किसी व्यक्ति या आपातकालीन नंबर को चुनें, फिर कॉल की पुष्टि करें।' } },
      { icon: '🗣️', bg: 'from-teal-100 to-teal-200', text: { en: 'Say your name, where you are, and what happened.', kn: 'ನಿಮ್ಮ ಹೆಸರು, ಎಲ್ಲಿದ್ದೀರಿ, ಏನಾಯಿತು ಎಂದು ಹೇಳಿ.', hi: 'अपना नाम, आप कहाँ हैं और क्या हुआ, बताएँ।' } },
    ],
  },
  {
    id: 'bedtime', icon: '🌙', audience: ['kids'],
    title: { en: 'Get ready for bed', kn: 'ಮಲಗಲು ತಯಾರಾಗು', hi: 'सोने की तैयारी' },
    steps: [
      { icon: '🧸', bg: 'from-cream-200 to-cream-300', text: { en: 'Put your toys away.', kn: 'ಆಟಿಕೆಗಳನ್ನು ಎತ್ತಿಡು.', hi: 'खिलौने जगह पर रखो।' } },
      { icon: '🛁', bg: 'from-sky-100 to-sky-200', text: { en: 'Wash up and change into night clothes.', kn: 'ಕೈಕಾಲು ತೊಳೆದು ರಾತ್ರಿ ಬಟ್ಟೆ ಹಾಕಿಕೊ.', hi: 'हाथ-मुँह धोकर रात के कपड़े पहनो।' } },
      { icon: '🪥', bg: 'from-mint-100 to-mint-200', text: { en: 'Brush your teeth.', kn: 'ಹಲ್ಲುಜ್ಜು.', hi: 'दाँत ब्रश करो।' } },
      { icon: '📖', bg: 'from-purple-100 to-purple-200', text: { en: 'Read a story with a grown-up.', kn: 'ದೊಡ್ಡವರೊಂದಿಗೆ ಒಂದು ಕಥೆ ಓದು.', hi: 'किसी बड़े के साथ एक कहानी पढ़ो।' } },
      { icon: '😴', bg: 'from-indigo-100 to-indigo-200', text: { en: 'Lights off. Sweet dreams!', kn: 'ಲೈಟ್ ಆರಿಸು. ಸಿಹಿ ಕನಸುಗಳು!', hi: 'लाइट बंद। मीठे सपने!' } },
    ],
  },
];
export const guideById = (id?: string) => GUIDES.find((g) => g.id === id);
