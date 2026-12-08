import { useState, useCallback, useEffect, useRef } from 'react';
import { buildProfileMessage, buildKlaviyoIntake } from '@/utils/advisorProfile';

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

// Exported so that AdvisorHome can save the profile under the same guest ID
// that the chat sends as `user_id`.
export const getAdvisorGuestId = () => getOrCreateLocalUid() || generateFirebaseStyleUid();

// After the builder (autoStart), the backend answers at once, often with a
// question. So that greeting is short and asks nothing.
const greetingFor = (profile, autoStart) => {
  const name = profile?.first_name ? `, ${profile.first_name}` : '';
  if (profile && autoStart) {
    return `Thanks${name}! I have your curl profile. Let me look at it.`;
  }
  if (profile) {
    return `Hi${name}! I have your curl profile. Tell me what's going on with your curls, or ask me anything.`;
  }
  return "Hi! Tell me what's going on with your curls and I'll help you work through it.";
};

const initialMessagesFor = (profile, autoStart) => [
  { id: 'greeting', role: 'assistant', content: greetingFor(profile, autoStart) },
];

/**
 * Live NDJSON streaming chat against `/api/advisor/chat` (decision-state pipeline).
 *
 * `profile` is the result of buildAdvisorProfile (utils/advisorProfile.js), or null.
 * With `autoStart`, the hook sends the profile as the first message when it mounts,
 * and again after "Start over". The backend then answers with its first question.
 */
export const useAdvisorChat = (userId, { profile = null, autoStart = false } = {}) => {
  const sessionIdRef = useRef(null);
  const guestIdRef = useRef(null);
  const bufferRef = useRef('');
  const autoStartedRef = useRef(false);

  const [messages, setMessages] = useState(() => initialMessagesFor(profile, autoStart));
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

  // `intake` goes only with the first message after the profile builder. The
  // backend saves the main concern and the products as facts, and its first
  // reply then asks one question.
  const streamFromBackend = useCallback(
    async ({ message, appendUserBubble = true, intake = null }) => {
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

  // The first message after the profile builder: the profile in words, and the intake.
  const sendProfile = useCallback(() => {
    streamFromBackend({
      message: buildProfileMessage(profile),
      appendUserBubble: false,
      intake: buildKlaviyoIntake(profile),
    });
  }, [profile, streamFromBackend]);

  // Send the profile as the first message, one time per mount. The ref stops
  // the second run of this effect in React Strict Mode.
  useEffect(() => {
    if (!autoStart || !profile || autoStartedRef.current) return;
    autoStartedRef.current = true;
    sendProfile();
  }, [autoStart, profile, sendProfile]);

  const selectOption = useCallback(
    (optionOrLabel) => {
      if (isLoading) return;
      const label = typeof optionOrLabel === 'string' ? optionOrLabel : optionOrLabel?.label;
      if (!label) return;
      streamFromBackend({ message: label, appendUserBubble: true });
    },
    [isLoading, streamFromBackend]
  );

  const sendMessage = useCallback(
    (rawText) => {
      const text = (rawText || '').trim();
      if (!text || isLoading) return;
      streamFromBackend({ message: text, appendUserBubble: true });
    },
    [isLoading, streamFromBackend]
  );

  // A new session with the same profile. With autoStart, the profile goes again
  // as the first message, so the backend starts from the profile.
  const resetChat = useCallback(() => {
    sessionIdRef.current = generateUUID();
    bufferRef.current = '';
    setMessages(initialMessagesFor(profile, autoStart));
    setLatestProducts([]);
    setLatestRecommendationText('');
    setHasLiveReply(false);
    setPendingClarification(null);
    setStatusText('');
    setAwaitingReply(false);
    if (autoStart && profile) {
      sendProfile();
    }
  }, [autoStart, profile, sendProfile]);

  const activeOptions = !isLoading ? pendingClarification?.options || [] : [];

  const inputPlaceholder = pendingClarification
    ? 'Or type your own answer...'
    : 'Tell me about your curls...';

  return {
    messages,
    isLoading,
    pendingClarification,
    activeOptions,
    completedIntake: buildKlaviyoIntake(profile),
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
