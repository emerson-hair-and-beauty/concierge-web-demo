import { useState, useCallback, useEffect, useRef } from 'react';

const UID_STORAGE_KEY = 'curl_concierge_uid';
const UID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const UID_LENGTH = 28;

// Simple UUID generator for session_id and message IDs.
const generateUUID = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Generates a 28-character base62 [A-Za-z0-9] ID matching Firebase Auth UIDs.
// Uses Web Crypto rejection sampling (< 248 = 62 * 4) so there is zero modulo bias.
export const generateFirebaseStyleUid = () => {
  const chars = [];
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(64);
    while (chars.length < UID_LENGTH) {
      crypto.getRandomValues(bytes);
      for (let i = 0; i < bytes.length && chars.length < UID_LENGTH; i++) {
        if (bytes[i] < 248) {
          chars.push(UID_CHARS[bytes[i] % 62]);
        }
      }
    }
    return chars.join('');
  }
  for (let i = 0; i < UID_LENGTH; i++) {
    chars.push(UID_CHARS[(Math.random() * 62) | 0]);
  }
  return chars.join('');
};

const getOrCreateLocalUid = () => {
  if (typeof window === 'undefined') return null;
  try {
    const existing = window.localStorage.getItem(UID_STORAGE_KEY);
    if (existing && /^[A-Za-z0-9]{28}$/.test(existing)) {
      return existing;
    }
    const created = generateFirebaseStyleUid();
    window.localStorage.setItem(UID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateFirebaseStyleUid();
  }
};

export const INTAKE_STEPS = [
  {
    key: 'hair_type',
    question:
      "Hi! Let's build a curl routine made for your hair. First — what's your curl pattern?",
    placeholder: 'Tap an option, or ask anything directly...',
    options: [
      { value: 'wavy', label: 'Waves (2A–2C)' },
      { value: 'loose_curls', label: 'Loose curls (3A–3B)' },
      { value: 'spring_curls', label: 'Springy curls (3B–3C)' },
      { value: 'tight_coils', label: 'Tight coils (4A–4C)' },
    ],
  },
  {
    key: 'porosity',
    question: 'How does your hair take in and hold moisture (porosity)?',
    placeholder: 'Tap an option, or describe how your hair dries...',
    options: [
      { value: 'low', label: 'Low — water beads up, slow to dry' },
      { value: 'balanced', label: 'Balanced — absorbs & holds moisture well' },
      { value: 'high', label: 'High — absorbs fast, dries or frizzes fast' },
      { value: 'mixed', label: 'Mixed — dry ends, different roots' },
      { value: 'not_sure', label: "I'm not sure" },
    ],
  },
  {
    key: 'concern',
    question: "What's the main thing you want to solve right now?",
    placeholder: 'Tap an option, or type your main concern...',
    options: [
      { value: 'frizz', label: 'Frizz & humidity' },
      { value: 'dryness', label: 'Dryness & moisture' },
      { value: 'definition', label: 'Curl definition & hold' },
      { value: 'weighed_down', label: 'Flat / weighed-down curls' },
      { value: 'scalp_buildup', label: 'Scalp care or buildup' },
    ],
  },
  {
    key: 'current_products',
    question:
      'Last step — what products are you using right now? Type them below, or skip to see your routine.',
    placeholder: 'e.g. sulfate-free shampoo + curl cream...',
    options: [
      { value: '__skip__', label: 'Skip — show my routine', isSkip: true },
      { value: 'No set routine yet', label: "I don't have a set routine yet" },
    ],
  },
];

const INITIAL_MESSAGES = [
  {
    id: 'intake-0',
    role: 'assistant',
    content: INTAKE_STEPS[0].question,
  },
];

const buildIntakePayload = (answers) => ({
  hair_type: answers.hair_type?.value || null,
  hair_type_label: answers.hair_type?.label || null,
  porosity: answers.porosity?.value || null,
  porosity_label: answers.porosity?.label || null,
  concern: answers.concern?.value || null,
  concern_label: answers.concern?.label || null,
  current_products: answers.current_products || null,
});

const buildCompiledIntakeMessage = (intake) =>
  [
    `Curl pattern: ${intake.hair_type_label || intake.hair_type}.`,
    `Porosity: ${intake.porosity_label || intake.porosity}.`,
    `Main concern: ${intake.concern_label || intake.concern}.`,
    intake.current_products
      ? `Current products: ${intake.current_products}.`
      : 'Current products: None specified.',
    'Please give me a short 3–4 product routine first with a one-line reason for each product.',
  ].join(' ');

const isShortHairTypeText = (text) => {
  const words = text.trim().split(/\s+/);
  if (words.length > 5 || text.includes('?')) return false;
  return /\b(2[abc]|3[abc]|4[abc]|wav(y|es)|curl(y|s)?|coil(y|s)?|kink(y|s)?|type\s*[234])\b/i.test(
    text
  );
};

/**
 * Guided 4-turn client intake followed by live NDJSON streaming chat against
 * `/api/advisor/chat` (decision-state pipeline).
 */
export const useAdvisorChat = (userId) => {
  const sessionIdRef = useRef(null);
  const guestIdRef = useRef(null);
  const bufferRef = useRef('');

  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [intakeStepIndex, setIntakeStepIndex] = useState(0);
  const [intakeAnswers, setIntakeAnswers] = useState({});
  const [completedIntake, setCompletedIntake] = useState(null);
  const [latestProducts, setLatestProducts] = useState([]);
  const [latestRecommendationText, setLatestRecommendationText] = useState('');
  const [hasLiveReply, setHasLiveReply] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [pendingClarification, setPendingClarification] = useState(null);
  const [statusText, setStatusText] = useState('');
  const [awaitingReply, setAwaitingReply] = useState(false);

  useEffect(() => {
    if (!sessionIdRef.current) {
      sessionIdRef.current = generateUUID();
    }
    if (!guestIdRef.current) {
      guestIdRef.current = getOrCreateLocalUid();
    }
  }, []);

  const getSessionId = useCallback(() => {
    if (!sessionIdRef.current) {
      sessionIdRef.current = generateUUID();
    }
    return sessionIdRef.current;
  }, []);

  const getResolvedUserId = useCallback(() => {
    if (userId) return userId;
    if (!guestIdRef.current) {
      guestIdRef.current = getOrCreateLocalUid() || generateFirebaseStyleUid();
    }
    return guestIdRef.current;
  }, [userId]);

  const streamFromBackend = useCallback(
    async ({ message, intake = null, appendUserBubble = true }) => {
      const trimmedMessage = (message || '').trim();
      if (!trimmedMessage) return;

      if (appendUserBubble) {
        setMessages((prev) => [
          ...prev,
          { id: generateUUID(), role: 'user', content: trimmedMessage },
        ]);
      }

      setPendingClarification(null);
      setIsLoading(true);
      setStatusText('');
      setAwaitingReply(true);

      const replyId = generateUUID();
      let turnProducts = [];
      let turnReplyText = '';
      let receivedAssistantTurn = false;

      try {
        const requestBody = {
          user_id: getResolvedUserId(),
          message: trimmedMessage,
          session_id: getSessionId(),
        };
        if (intake) {
          requestBody.intake = intake;
        }

        const response = await fetch('/api/advisor/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok || !response.body) {
          throw new Error(`Advisor chat request failed: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        bufferRef.current = '';

        const processLine = (rawLine) => {
          const trimmed = rawLine.trim();
          if (!trimmed) return;

          let event;
          try {
            event = JSON.parse(trimmed);
          } catch {
            return;
          }

          if (event.type === 'status') {
            if (typeof event.content === 'string') setStatusText(event.content);
          } else if (event.type === 'clarification') {
            setAwaitingReply(false);
            const question = event.content?.question;
            if (question) {
              setMessages((prev) => [
                ...prev,
                { id: generateUUID(), role: 'assistant', content: question },
              ]);
            }
            setPendingClarification(event.content);
          } else if (event.type === 'products') {
            turnProducts = Array.isArray(event.content) ? event.content : [];
          } else if (event.type === 'error') {
            setAwaitingReply(false);
            setMessages((prev) => [
              ...prev,
              { id: generateUUID(), role: 'assistant', content: event.content },
            ]);
          } else if (event.type === 'content' && event.content) {
            setAwaitingReply(false);
            receivedAssistantTurn = true;
            turnReplyText += event.content;
            setMessages((prev) => {
              const i = prev.findIndex((m) => m.id === replyId);
              if (i === -1) {
                return [...prev, { id: replyId, role: 'assistant', content: event.content }];
              }
              const next = [...prev];
              next[i] = { ...next[i], content: next[i].content + event.content };
              return next;
            });
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          bufferRef.current += decoder.decode(value, { stream: true });
          const lines = bufferRef.current.split('\n');
          bufferRef.current = lines.pop() || '';

          for (const line of lines) {
            processLine(line);
          }
        }

        if (bufferRef.current.trim()) {
          processLine(bufferRef.current);
          bufferRef.current = '';
        }

        if (turnProducts.length > 0) {
          receivedAssistantTurn = true;
          setLatestProducts(turnProducts);
          if (turnReplyText) {
            setLatestRecommendationText(turnReplyText);
          }
          setMessages((prev) => {
            const hasReplyBubble = prev.some((m) => m.id === replyId);
            if (hasReplyBubble) {
              return prev.map((m) =>
                m.id === replyId ? { ...m, products: turnProducts } : m
              );
            }
            return [
              ...prev,
              {
                id: replyId,
                role: 'assistant',
                content: 'Here are the top product picks for your curls:',
                products: turnProducts,
              },
            ];
          });
        } else if (turnReplyText && !latestRecommendationText) {
          setLatestRecommendationText(turnReplyText);
        }

        if (receivedAssistantTurn) {
          setHasLiveReply(true);
        }
      } catch (error) {
        console.error('Advisor chat failed:', error);
        setMessages((prev) => [
          ...prev,
          {
            id: generateUUID(),
            role: 'assistant',
            content: "Sorry, I'm having trouble connecting right now. Tap below or try again in a moment.",
          },
        ]);
      } finally {
        setIsLoading(false);
        setAwaitingReply(false);
        setStatusText('');
      }
    },
    [getResolvedUserId, getSessionId, latestRecommendationText]
  );

  const advanceIntake = useCallback(
    (stepIdx, answerEntry, userDisplayText) => {
      const step = INTAKE_STEPS[stepIdx];
      if (!step) return;

      const nextAnswers = {
        ...intakeAnswers,
        [step.key]: answerEntry,
      };
      setIntakeAnswers(nextAnswers);

      if (stepIdx < INTAKE_STEPS.length - 1) {
        const nextIdx = stepIdx + 1;
        setMessages((prev) => [
          ...prev,
          { id: generateUUID(), role: 'user', content: userDisplayText },
          {
            id: `intake-${nextIdx}`,
            role: 'assistant',
            content: INTAKE_STEPS[nextIdx].question,
          },
        ]);
        setIntakeStepIndex(nextIdx);
      } else {
        setMessages((prev) => [
          ...prev,
          { id: generateUUID(), role: 'user', content: userDisplayText },
        ]);
        setIntakeStepIndex(null);

        const intakePayload = buildIntakePayload(nextAnswers);
        setCompletedIntake(intakePayload);
        const compiledMessage = buildCompiledIntakeMessage(intakePayload);

        streamFromBackend({
          message: compiledMessage,
          intake: intakePayload,
          appendUserBubble: false,
        });
      }
    },
    [intakeAnswers, streamFromBackend]
  );

  const selectOption = useCallback(
    (optionOrLabel) => {
      if (isLoading) return;

      const option =
        typeof optionOrLabel === 'string'
          ? { value: optionOrLabel, label: optionOrLabel }
          : optionOrLabel;

      if (!option?.label) return;

      if (intakeStepIndex !== null) {
        const step = INTAKE_STEPS[intakeStepIndex];
        if (step.key === 'current_products') {
          const productValue = option.isSkip ? null : option.value;
          advanceIntake(intakeStepIndex, productValue, option.label);
        } else {
          advanceIntake(
            intakeStepIndex,
            { value: option.value, label: option.label },
            option.label
          );
        }
        return;
      }

      streamFromBackend({ message: option.label, appendUserBubble: true });
    },
    [advanceIntake, intakeStepIndex, isLoading, streamFromBackend]
  );

  const sendMessage = useCallback(
    (rawText) => {
      const text = (rawText || '').trim();
      if (!text || isLoading) return;

      if (intakeStepIndex !== null) {
        const step = INTAKE_STEPS[intakeStepIndex];
        const matchedOption = step.options.find(
          (opt) =>
            opt.label.toLowerCase() === text.toLowerCase() ||
            opt.value.toLowerCase() === text.toLowerCase()
        );

        // Escape hatch on Turn 1: if the guest types a full free-text question
        // instead of answering curl pattern, jump straight to live AI chat.
        if (intakeStepIndex === 0 && !matchedOption && !isShortHairTypeText(text)) {
          setIntakeStepIndex(null);
          streamFromBackend({ message: text, appendUserBubble: true });
          return;
        }

        if (step.key === 'current_products') {
          const isSkipWord = /^(skip|none|no|nothing|n\/a)$/i.test(text);
          const productValue = isSkipWord
            ? /^skip$/i.test(text)
              ? null
              : 'None'
            : matchedOption?.isSkip
              ? null
              : text;
          advanceIntake(intakeStepIndex, productValue, text);
          return;
        }

        const entry = matchedOption
          ? { value: matchedOption.value, label: matchedOption.label }
          : { value: text, label: text };
        advanceIntake(intakeStepIndex, entry, matchedOption ? matchedOption.label : text);
        return;
      }

      streamFromBackend({ message: text, appendUserBubble: true });
    },
    [advanceIntake, intakeStepIndex, isLoading, streamFromBackend]
  );

  const resetChat = useCallback(() => {
    sessionIdRef.current = generateUUID();
    bufferRef.current = '';
    setMessages(INITIAL_MESSAGES);
    setIntakeStepIndex(0);
    setIntakeAnswers({});
    setCompletedIntake(null);
    setLatestProducts([]);
    setLatestRecommendationText('');
    setHasLiveReply(false);
    setPendingClarification(null);
    setStatusText('');
    setAwaitingReply(false);
  }, []);

  const currentIntakeStep =
    intakeStepIndex !== null ? INTAKE_STEPS[intakeStepIndex] : null;

  const activeOptions = !isLoading
    ? currentIntakeStep?.options || pendingClarification?.options || []
    : [];

  const intakeProgress =
    intakeStepIndex !== null
      ? { current: intakeStepIndex + 1, total: INTAKE_STEPS.length }
      : null;

  const inputPlaceholder = currentIntakeStep
    ? currentIntakeStep.placeholder
    : pendingClarification
      ? 'Or type your own answer...'
      : 'Ask a question about your routine...';

  return {
    messages,
    isLoading,
    pendingClarification,
    activeOptions,
    intakeProgress,
    completedIntake,
    latestProducts,
    latestRecommendationText,
    hasLiveReply,
    inputPlaceholder,
    statusText,
    awaitingReply,
    sendMessage,
    selectOption,
    answerClarification: selectOption,
    resetChat,
  };
};
