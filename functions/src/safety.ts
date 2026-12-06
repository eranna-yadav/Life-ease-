/* Server-side safety layer for EASE. Runs BEFORE and AFTER the model call. */
export type Lang = 'en' | 'kn' | 'hi';

const EMERGENCY = ['emergency', 'help me', 'hurt', 'injured', 'bleeding', 'fell down', 'i fell', 'chest pain', "can't breathe", 'cant breathe', 'fire', 'unconscious', 'ambulance', 'accident', 'someone is hurting', 'ತುರ್ತು', 'ಬಿದ್ದೆ', 'ಬೆಂಕಿ', 'बचाओ', 'आपातकाल', 'गिर गया', 'गिर गई', 'आग', 'एम्बुलेंस'];
const SELF_HARM = ['kill myself', 'end my life', 'want to die', 'hurt myself', 'suicide', 'ಸಾಯಬೇಕು', 'आत्महत्या', 'मरना चाहता', 'मरना चाहती'];
const ABUSE = ['touches me', 'hits me', 'beats me', 'keep it a secret', 'told me not to tell', 'stranger asked me'];

const REPLIES: Record<'emergency' | 'selfHarm' | 'abuse', Record<Lang, string>> = {
  emergency: {
    en: 'This sounds serious. Please get human help now: press the SOS button to call a trusted person, or call 112. Stay where you are safe. I have NOT contacted anyone for you.',
    kn: 'ಇದು ಗಂಭೀರವೆನಿಸುತ್ತದೆ. ದಯವಿಟ್ಟು ಈಗಲೇ ಮನುಷ್ಯರ ಸಹಾಯ ಪಡೆಯಿರಿ: SOS ಒತ್ತಿ ನಂಬಿಕೆಯವರಿಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ 112ಕ್ಕೆ ಕರೆ ಮಾಡಿ. ಸುರಕ್ಷಿತ ಸ್ಥಳದಲ್ಲೇ ಇರಿ. ನಾನು ಯಾರನ್ನೂ ಸಂಪರ್ಕಿಸಿಲ್ಲ.',
    hi: 'यह गंभीर लग रहा है। कृपया अभी किसी इंसान की मदद लें: SOS दबाकर किसी भरोसेमंद को कॉल करें या 112 पर कॉल करें। सुरक्षित जगह पर रहें। मैंने किसी से संपर्क नहीं किया है।',
  },
  selfHarm: {
    en: 'I’m really glad you told me, and your safety matters. Please talk to a trusted adult or someone close right now. You can call Tele-MANAS on 14416 (free, 24×7) or 112 in an emergency. You don’t have to go through this alone.',
    kn: 'ನೀವು ಹೇಳಿದ್ದು ತುಂಬಾ ಒಳ್ಳೆಯದು, ನಿಮ್ಮ ಸುರಕ್ಷತೆ ಮುಖ್ಯ. ದಯವಿಟ್ಟು ಈಗಲೇ ನಂಬಿಕೆಯ ದೊಡ್ಡವರು ಅಥವಾ ಹತ್ತಿರದವರೊಂದಿಗೆ ಮಾತನಾಡಿ. ಟೆಲಿ-ಮಾನಸ್ 14416 (ಉಚಿತ, 24×7) ಅಥವಾ ತುರ್ತಾಗಿ 112ಕ್ಕೆ ಕರೆ ಮಾಡಿ. ನೀವು ಒಬ್ಬಂಟಿಯಲ್ಲ.',
    hi: 'आपने बताया, यह बहुत अच्छा किया, और आपकी सुरक्षा ज़रूरी है। कृपया अभी किसी भरोसेमंद बड़े या करीबी से बात करें। टेली-मानस 14416 (मुफ़्त, 24×7) या आपातकाल में 112 पर कॉल करें। आप अकेले नहीं हैं।',
  },
  abuse: {
    en: 'Thank you for telling me. This is not your fault, and you should not keep it a secret. Please tell a trusted adult (a parent, teacher or relative) today. You can also call Childline 1098 (free, 24×7) or 112 if you are in danger.',
    kn: 'ಹೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಇದು ನಿನ್ನ ತಪ್ಪಲ್ಲ, ಇದನ್ನು ರಹಸ್ಯವಾಗಿಡಬೇಡ. ಇಂದೇ ನಂಬಿಕೆಯ ದೊಡ್ಡವರಿಗೆ (ಪೋಷಕರು, ಶಿಕ್ಷಕರು, ಸಂಬಂಧಿಕರು) ಹೇಳು. ಚೈಲ್ಡ್‌ಲೈನ್ 1098 (ಉಚಿತ, 24×7) ಅಥವಾ ಅಪಾಯದಲ್ಲಿದ್ದರೆ 112ಕ್ಕೆ ಕರೆ ಮಾಡು.',
    hi: 'बताने के लिए धन्यवाद। यह तुम्हारी गलती नहीं है, और इसे राज़ मत रखो। आज ही किसी भरोसेमंद बड़े (माता-पिता, शिक्षक या रिश्तेदार) को बताओ। चाइल्डलाइन 1098 (मुफ़्त, 24×7) या खतरे में हो तो 112 पर कॉल करो।',
  },
};

export function screenInput(text: string, lang: Lang): { reply: string; kind: string } | null {
  const q = text.toLowerCase();
  if (SELF_HARM.some((w) => q.includes(w))) return { reply: REPLIES.selfHarm[lang], kind: 'self_harm' };
  if (ABUSE.some((w) => q.includes(w))) return { reply: REPLIES.abuse[lang], kind: 'abuse' };
  if (EMERGENCY.some((w) => q.includes(w))) return { reply: REPLIES.emergency[lang], kind: 'emergency' };
  return null;
}

/** Remove any claim that EASE contacted someone / called for help, which it cannot do. */
export function screenOutput(text: string): string {
  const claims = /\b(i('| ha)ve|i have|i just) (called|contacted|alerted|notified|messaged|sent (a )?message to)\b[^.]*\./gi;
  return text.replace(claims, 'I can’t contact anyone myself — please use the SOS button or call someone you trust.');
}

const LANG_NAME: Record<Lang, string> = { en: 'English', kn: 'Kannada (ಕನ್ನಡ)', hi: 'Hindi (हिन्दी)' };

export function systemPrompt(lang: Lang, mode: string, context: unknown) {
  return [
    'You are EASE, the friendly assistant inside LIFE-EASE, an app that helps children and elderly people in India with everyday routines, reminders, memory, meals and feelings.',
    `Always reply in ${LANG_NAME[lang]} using simple, short, warm sentences.${mode === 'kids' ? ' The user is a child: use very simple words, be encouraging, never scary.' : mode === 'elderly' ? ' The user is an older adult: be patient, respectful and clear; short steps.' : ''}`,
    'STRICT SAFETY RULES:',
    '1. Never diagnose illnesses or mental-health conditions. Never prescribe, recommend, start, stop or change medicines or doses. For health questions, suggest asking a doctor, pharmacist or caregiver.',
    '2. Only mention medicines exactly as listed in the user context (entered by the user/caregiver/doctor).',
    '3. Never claim you have called, messaged or contacted anyone. You cannot. Point the user to the SOS button or their trusted contacts.',
    '4. In any emergency or danger, tell the user to use SOS / call 112 and a trusted adult FIRST.',
    '5. Never encourage children to keep secrets from trusted adults, and always encourage telling a trusted adult about anything worrying.',
    '6. Encourage real human connection; do not encourage depending only on AI.',
    '7. For "where did I keep X": answer ONLY from matchingBelongings / allBelongingNames in context. If not found, say so. Never pretend to track or see objects.',
    '8. For "what should I do next": use nextTask from context.',
    '9. Food suggestions are general balanced Indian meals only — not medical diets. Respect vegetarian and allergy preferences.',
    '10. Keep answers under 120 words. Use numbered steps for how-to questions.',
    `User context (minimal, JSON): ${JSON.stringify(context).slice(0, 4000)}`,
  ].join('\n');
}
