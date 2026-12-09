"use client";
import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  IconButton,
  Typography,
  TextField,
  Button,
  Fade,
  CircularProgress,
  Avatar,
  Backdrop,
} from '@mui/material';
import SpaIcon from '@mui/icons-material/Spa';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import CardGiftcardRoundedIcon from '@mui/icons-material/CardGiftcardRounded';
import { styled } from '@mui/material/styles';
import { useAdvisorChat } from '@/hooks/useAdvisorChat';
import { syncAdvisorRoutineToKlaviyo } from '@/app/actions/klaviyo';
import { DISCOVERY_BOX_URL } from '@/config/features';
import {
  BLUSH,
  SURFACE,
  SURFACE_SOFT,
  INK,
  MUTED_TEXT,
  SLATE,
  SLATE_DARK,
  BORDER,
  SERIF,
} from '@/styles/curlConcierge';

const COLLAPSE_CHAR_THRESHOLD = 420;
const COLLAPSE_PREVIEW_CHARS = 300;

const FOLLOW_UP_SUGGESTIONS = [
  'How do I apply & layer these?',
  'Why do these suit my hair?',
  'Give me a simpler 2-step option',
];

// Lightweight inline **bold** renderer without external markdown dependencies.
const renderFormattedText = (text) => {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Box component="strong" key={idx} sx={{ fontWeight: 600 }}>
          {part.slice(2, -2)}
        </Box>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const getPreviewText = (text) => {
  if (!text || text.length <= COLLAPSE_CHAR_THRESHOLD) return text;
  const slice = text.slice(0, COLLAPSE_PREVIEW_CHARS);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 180 ? slice.slice(0, lastSpace) : slice).trim()}…`;
};

const ChatProvider = styled(Paper)(({ theme }) => ({
  position: 'fixed',
  bottom: '32px',
  left: '32px',
  width: '460px',
  height: '650px',
  display: 'flex',
  flexDirection: 'column',
  background: BLUSH,
  border: `1px solid ${BORDER}`,
  borderRadius: '24px',
  boxShadow: '0 16px 48px rgba(43, 39, 37, 0.16)',
  zIndex: 2100,
  overflow: 'hidden',
  [theme.breakpoints.down('sm')]: {
    bottom: '0',
    left: '0',
    width: '100%',
    height: '100dvh',
    borderRadius: '0',
  },
}));

const PageShell = styled(Box)({
  height: '100dvh',
  width: '100%',
  maxWidth: '720px',
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  background: BLUSH,
  overflow: 'hidden',
});

const ChatHeader = styled(Box)({
  padding: '12px 16px',
  background: BLUSH,
  borderBottom: `1px solid ${BORDER}`,
  color: INK,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
});

const MessageList = styled(Box)({
  flex: 1,
  overflowY: 'auto',
  padding: '16px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  WebkitOverflowScrolling: 'touch',
});

const MessageBubble = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'isUser',
})(({ isUser }) => ({
  alignSelf: isUser ? 'flex-end' : 'flex-start',
  maxWidth: '88%',
  padding: '12px 15px',
  borderRadius: isUser ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
  background: isUser ? SLATE : SURFACE,
  color: isUser ? '#FFFFFF' : INK,
  border: isUser ? 'none' : `1px solid ${BORDER}`,
  boxShadow: isUser ? 'none' : '0 2px 8px rgba(43, 39, 37, 0.04)',
  fontSize: '0.9375rem',
  lineHeight: 1.5,
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
}));

const InputArea = styled(Box)({
  padding: '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
  background: BLUSH,
  borderTop: `1px solid ${BORDER}`,
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  flexShrink: 0,
});

const ProductRow = styled(Box)({
  display: 'flex',
  gap: '12px',
  overflowX: 'auto',
  paddingBottom: '6px',
  alignSelf: 'stretch',
  flexShrink: 0,
  scrollSnapType: 'x proximity',
  WebkitOverflowScrolling: 'touch',
});

const ProductCard = styled(Paper)({
  flex: '0 0 212px',
  scrollSnapAlign: 'start',
  borderRadius: '10px',
  border: `1px solid ${BORDER}`,
  background: SURFACE,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  boxShadow: '0 4px 14px rgba(43, 39, 37, 0.05)',
});

const ProductImage = styled(Box)({
  height: '132px',
  background: SURFACE_SOFT,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'rgba(43, 39, 37, 0.3)',
  padding: '8px',
  '& img': { width: '100%', height: '100%', objectFit: 'contain' },
});

const OptionRow = styled(Box)({
  display: 'flex',
  flexWrap: 'wrap',
  gap: '8px',
  alignSelf: 'flex-start',
  maxWidth: '94%',
});

// variant="floating" (default): a button in the corner opens a panel.
// variant="page": the chat fills the page.
// profile: the curl profile from the profile builder (utils/advisorProfile.js), or null.
// autoStart: send the profile as the first message when the chat opens.
// onEditProfile: adds an "Edit profile" button that opens the profile builder again.
export default function AdvisorChat({
  isOpenExternal,
  onCloseExternal,
  onOpenExternal,
  variant = 'floating',
  onSignOut,
  userId,
  profile = null,
  autoStart = false,
  persistChat = false,
  onEditProfile,
}) {
  const isPage = variant === 'page';
  const [internalOpen, setInternalOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [expandedMessages, setExpandedMessages] = useState({});

  // Klaviyo post-recommendation email save state.
  const [emailInput, setEmailInput] = useState('');
  const [emailStatus, setEmailStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [savedEmail, setSavedEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  const isOpen = isOpenExternal !== undefined ? isOpenExternal : internalOpen;
  const setIsOpen = (val) => {
    if (val === false && onCloseExternal) onCloseExternal();
    if (val === true && onOpenExternal) onOpenExternal();
    setInternalOpen(val);
  };

  const {
    messages,
    isLoading,
    activeOptions,
    completedIntake,
    latestProducts,
    latestRecommendationText,
    hasLiveReply,
    inputPlaceholder,
    statusText,
    awaitingReply,
    sendMessage,
    selectOption,
    resetChat,
  } = useAdvisorChat(userId, { profile, autoStart, persist: persistChat });

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, activeOptions, statusText]);

  const handleSend = () => {
    if (!inputText.trim() || isLoading) return;
    sendMessage(inputText);
    setInputText('');
  };

  const handleReset = () => {
    resetChat();
    setExpandedMessages({});
    setEmailStatus('idle');
    setEmailError('');
  };

  const toggleExpandMessage = (msgKey) => {
    setExpandedMessages((prev) => ({ ...prev, [msgKey]: !prev[msgKey] }));
  };

  const handleEmailSave = async (e) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailStatus('error');
      setEmailError('Please enter a valid email address.');
      return;
    }

    setEmailStatus('saving');
    setEmailError('');

    const result = await syncAdvisorRoutineToKlaviyo({
      email: trimmed,
      intake: completedIntake || {},
      products: latestProducts,
      routineSummary: latestRecommendationText,
    });

    if (result?.success) {
      setSavedEmail(trimmed);
      setEmailStatus('saved');
    } else {
      setEmailStatus('error');
      setEmailError(result?.error || 'Could not save right now. Please try again.');
    }
  };

  const askedMessagesSet = new Set(
    messages
      .filter((m) => m.role === 'user')
      .map((m) => m.content.trim().toLowerCase())
  );

  const availableFollowUps =
    hasLiveReply && !isLoading && activeOptions.length === 0
      ? FOLLOW_UP_SUGGESTIONS.filter((s) => !askedMessagesSet.has(s.toLowerCase()))
      : [];

  const chatContent = (
    <>
      <ChatHeader>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Avatar
            sx={{
              bgcolor: SURFACE,
              color: SLATE,
              width: 34,
              height: 34,
              border: `1px solid ${BORDER}`,
            }}
          >
            <SpaIcon sx={{ fontSize: 18 }} />
          </Avatar>
          <Box>
            <Typography
              variant="subtitle2"
              sx={{ fontFamily: SERIF, fontWeight: 500, fontSize: '1.125rem', lineHeight: 1.15, color: INK }}
            >
              Curl Concierge
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: MUTED_TEXT, display: 'block', lineHeight: 1.2, fontSize: '0.72rem' }}
            >
              by Emerson
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          {onEditProfile && (
            <IconButton
              size="small"
              onClick={onEditProfile}
              disabled={isLoading}
              sx={{ color: MUTED_TEXT, '&:hover': { color: INK } }}
              title="Edit profile"
            >
              <ManageAccountsOutlinedIcon fontSize="small" />
            </IconButton>
          )}
          {messages.length > 1 && (
            <IconButton
              size="small"
              onClick={handleReset}
              disabled={isLoading}
              sx={{ color: MUTED_TEXT, '&:hover': { color: INK } }}
              title="Start over"
            >
              <RestartAltRoundedIcon fontSize="small" />
            </IconButton>
          )}
          {isPage ? (
            onSignOut && (
              <IconButton
                size="small"
                onClick={onSignOut}
                sx={{ color: MUTED_TEXT }}
                title="Sign out"
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            )
          ) : (
            <IconButton
              size="small"
              onClick={() => setIsOpen(false)}
              sx={{ color: MUTED_TEXT }}
              title="Close"
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      </ChatHeader>

      <MessageList ref={scrollRef}>
        {messages.map((msg, i) => {
          const msgKey = msg.id || `msg-${i}`;
          const hasProducts = msg.products?.length > 0;
          const isCollapsible =
            msg.role === 'assistant' &&
            hasProducts &&
            !isLoading &&
            (msg.content || '').length > COLLAPSE_CHAR_THRESHOLD;
          const isExpanded = !!expandedMessages[msgKey];
          const displayedContent =
            isCollapsible && !isExpanded ? getPreviewText(msg.content) : msg.content;

          return (
            <React.Fragment key={msgKey}>
              <MessageBubble isUser={msg.role === 'user'}>
                {msg.role === 'user' ? msg.content : renderFormattedText(displayedContent)}
                {isCollapsible && (
                  <Box sx={{ mt: 1 }}>
                    <Button
                      size="small"
                      variant="text"
                      onClick={() => toggleExpandMessage(msgKey)}
                      sx={{
                        p: 0,
                        minWidth: 0,
                        textTransform: 'none',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        color: MUTED_TEXT,
                        '&:hover': { background: 'transparent', textDecoration: 'underline' },
                      }}
                    >
                      {isExpanded ? 'Show less' : 'Read full details'}
                    </Button>
                  </Box>
                )}
              </MessageBubble>

              {hasProducts && (
                <>
                  <ProductRow>
                    {msg.products.map((p, prodIdx) => {
                      const reasonText =
                        p.reason ||
                        [p.category, p.primary_focus].filter(Boolean).join(' · ');

                      return (
                        <ProductCard key={p.id || `${msgKey}-prod-${prodIdx}`} elevation={0}>
                          <ProductImage>
                            {p.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.image} alt={p.name} loading="lazy" />
                            ) : (
                              <ImageOutlinedIcon fontSize="large" />
                            )}
                          </ProductImage>

                          <Box
                            sx={{
                              p: '12px 14px 14px',
                              display: 'flex',
                              flexDirection: 'column',
                              flex: 1,
                              gap: '4px',
                            }}
                          >
                            {(p.step || p.category) && (
                              <Typography
                                variant="overline"
                                sx={{
                                  fontSize: '0.64rem',
                                  fontWeight: 700,
                                  letterSpacing: '0.08em',
                                  lineHeight: 1.2,
                                  color: MUTED_TEXT,
                                }}
                              >
                                {p.step || p.category}
                              </Typography>
                            )}

                            <Typography
                              variant="subtitle2"
                              sx={{
                                fontWeight: 700,
                                color: INK,
                                lineHeight: 1.3,
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {p.name}
                            </Typography>

                            {p.brand && (
                              <Typography variant="caption" sx={{ color: MUTED_TEXT, fontWeight: 500 }}>
                                {p.brand}
                              </Typography>
                            )}

                            {reasonText && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: 'text.secondary',
                                  lineHeight: 1.35,
                                  mt: 0.25,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {reasonText}
                              </Typography>
                            )}

                            {(p.url || p.mini_url) && (
                              <Box sx={{ display: 'flex', gap: 0.75, mt: 'auto', pt: 1.25 }}>
                                {p.url && (
                                  <Button
                                    component="a"
                                    href={p.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    size="small"
                                    variant="contained"
                                    disableElevation
                                    endIcon={<OpenInNewRoundedIcon sx={{ fontSize: '14px !important' }} />}
                                    sx={{
                                      flex: 1,
                                      bgcolor: SLATE,
                                      color: '#FFFFFF',
                                      borderRadius: '6px',
                                      textTransform: 'none',
                                      fontWeight: 600,
                                      fontSize: '0.78rem',
                                      py: 0.6,
                                      '&:hover': { bgcolor: INK },
                                    }}
                                  >
                                    Shop
                                  </Button>
                                )}
                                {p.mini_url && (
                                  <Button
                                    component="a"
                                    href={p.mini_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    size="small"
                                    variant="outlined"
                                    sx={{
                                      borderColor: 'rgba(43, 39, 37, 0.3)',
                                      color: SLATE,
                                      borderRadius: '6px',
                                      textTransform: 'none',
                                      fontWeight: 600,
                                      fontSize: '0.76rem',
                                      py: 0.6,
                                      px: 1.25,
                                      '&:hover': {
                                        borderColor: SLATE,
                                        bgcolor: 'rgba(43, 39, 37, 0.05)',
                                      },
                                    }}
                                  >
                                    Mini
                                  </Button>
                                )}
                              </Box>
                            )}
                          </Box>
                        </ProductCard>
                      );
                    })}
                  </ProductRow>

                  {DISCOVERY_BOX_URL && (
                    <Box
                      component="a"
                      href={DISCOVERY_BOX_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        px: 2,
                        py: 1.25,
                        borderRadius: '10px',
                        bgcolor: SURFACE_SOFT,
                        border: `1px solid ${BORDER}`,
                        color: INK,
                        textDecoration: 'none',
                        '&:hover': { borderColor: SLATE },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                        <CardGiftcardRoundedIcon sx={{ fontSize: 20, color: MUTED_TEXT }} />
                        <Box>
                          <Typography sx={{ fontSize: '0.84rem', fontWeight: 600, lineHeight: 1.25 }}>
                            Want to sample minis first?
                          </Typography>
                          <Typography variant="caption" sx={{ color: MUTED_TEXT }}>
                            Try the Curl Discovery Box
                          </Typography>
                        </Box>
                      </Box>
                      <OpenInNewRoundedIcon sx={{ fontSize: 16, color: MUTED_TEXT }} />
                    </Box>
                  )}
                </>
              )}
            </React.Fragment>
          );
        })}

        {activeOptions.length > 0 && !isLoading && (
          <OptionRow>
            {activeOptions.map((opt, i) => (
              <Button
                key={`${opt.value || opt.label}-${i}`}
                variant={opt.isSkip ? 'text' : 'outlined'}
                size="small"
                onClick={() => selectOption(opt)}
                sx={{
                  minHeight: 40,
                  px: 2,
                  py: 0.85,
                  textTransform: 'none',
                  textAlign: 'left',
                  fontWeight: 500,
                  fontSize: '0.875rem',
                  borderRadius: '6px',
                  borderColor: opt.isSkip ? 'transparent' : 'rgba(43, 39, 37, 0.28)',
                  color: opt.isSkip ? MUTED_TEXT : INK,
                  background: opt.isSkip ? 'rgba(43, 39, 37, 0.05)' : SURFACE,
                  '&:hover': {
                    borderColor: opt.isSkip ? 'transparent' : SLATE,
                    background: 'rgba(43, 39, 37, 0.08)',
                  },
                }}
              >
                {opt.label}
              </Button>
            ))}
          </OptionRow>
        )}

        {availableFollowUps.length > 0 && (
          <OptionRow sx={{ mt: 0.25 }}>
            {availableFollowUps.map((prompt) => (
              <Button
                key={prompt}
                variant="outlined"
                size="small"
                onClick={() => sendMessage(prompt)}
                sx={{
                  minHeight: 36,
                  px: 1.75,
                  py: 0.6,
                  textTransform: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 500,
                  borderRadius: '6px',
                  borderColor: 'rgba(43, 39, 37, 0.22)',
                  color: SLATE,
                  background: SURFACE,
                  '&:hover': {
                    borderColor: SLATE,
                    background: 'rgba(43, 39, 37, 0.05)',
                  },
                }}
              >
                {prompt}
              </Button>
            ))}
          </OptionRow>
        )}

        {hasLiveReply && !isLoading && (
          <Box
            sx={{
              mt: 0.5,
              p: 2,
              borderRadius: '10px',
              bgcolor: SURFACE_SOFT,
              border: `1px solid ${BORDER}`,
              alignSelf: 'stretch',
            }}
          >
            {emailStatus === 'saved' ? (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleOutlineRoundedIcon sx={{ fontSize: 20, color: SLATE }} />
                  <Typography sx={{ fontSize: '0.85rem', fontWeight: 600, color: INK }}>
                    Routine saved to {savedEmail}
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="text"
                  onClick={() => setEmailStatus('idle')}
                  sx={{
                    minWidth: 0,
                    textTransform: 'none',
                    fontSize: '0.78rem',
                    color: MUTED_TEXT,
                  }}
                >
                  Edit
                </Button>
              </Box>
            ) : (
              <Box component="form" onSubmit={handleEmailSave}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <MailOutlineRoundedIcon sx={{ fontSize: 18, color: SLATE }} />
                  <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: INK }}>
                    Save your routine
                  </Typography>
                </Box>
                <Typography
                  variant="caption"
                  sx={{ display: 'block', color: MUTED_TEXT, mb: 1.5, lineHeight: 1.4 }}
                >
                  Enter your email to keep your curl profile and product picks saved.
                </Typography>

                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <TextField
                    type="email"
                    size="small"
                    fullWidth
                    placeholder="your@email.com"
                    value={emailInput}
                    disabled={emailStatus === 'saving'}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (emailError) setEmailError('');
                    }}
                    error={!!emailError}
                    helperText={emailError}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '6px',
                        background: SURFACE,
                        fontSize: '1rem',
                      },
                    }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    disableElevation
                    disabled={emailStatus === 'saving' || !emailInput.trim()}
                    sx={{
                      minHeight: 40,
                      px: 2.5,
                      borderRadius: '6px',
                      bgcolor: SLATE,
                      color: '#FFFFFF',
                      textTransform: 'none',
                      fontWeight: 600,
                      flexShrink: 0,
                      '&:hover': { bgcolor: INK },
                    }}
                  >
                    {emailStatus === 'saving' ? (
                      <CircularProgress size={18} sx={{ color: '#FFFFFF' }} />
                    ) : (
                      'Save'
                    )}
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
        )}

        {isLoading && awaitingReply && (
          <Box
            sx={{
              alignSelf: 'flex-start',
              ml: 0.5,
              py: 0.75,
              px: 1.5,
              borderRadius: '6px',
              bgcolor: SURFACE_SOFT,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <CircularProgress size={15} sx={{ color: SLATE }} />
            <Typography variant="caption" sx={{ color: MUTED_TEXT, fontWeight: 500 }}>
              {/* The same text as the backend's first status (see STATUS_TEXT in useAdvisorChat). */}
              {statusText || 'Thinking about your curls…'}
            </Typography>
          </Box>
        )}
      </MessageList>

      <InputArea>
        <TextField
          id="advisor-chat-input"
          fullWidth
          size="small"
          placeholder={inputPlaceholder}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          variant="outlined"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '8px',
              background: SURFACE,
              fontSize: '1rem',
              '& fieldset': { borderColor: BORDER },
              '&:hover fieldset': { borderColor: 'rgba(43, 39, 37, 0.28)' },
              '&.Mui-focused fieldset': { borderColor: SLATE },
            },
          }}
        />
        <IconButton
          onClick={handleSend}
          disabled={!inputText.trim() || isLoading}
          aria-label="Send message"
          sx={{
            width: 42,
            height: 42,
            bgcolor: SLATE,
            color: '#FFFFFF',
            borderRadius: '8px',
            flexShrink: 0,
            '&:hover': { bgcolor: INK },
            '&.Mui-disabled': { bgcolor: 'rgba(52, 64, 62, 0.16)', color: 'rgba(43, 39, 37, 0.4)' },
          }}
        >
          <SendIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </InputArea>
    </>
  );

  if (isPage) {
    return <PageShell>{chatContent}</PageShell>;
  }

  return (
    <>
      <IconButton
        onClick={() => setIsOpen(true)}
        sx={{
          position: 'fixed',
          bottom: '32px',
          left: '32px',
          width: '64px',
          height: '64px',
          background: SLATE,
          color: 'white',
          boxShadow: '0 8px 24px rgba(43, 39, 37, 0.3)',
          transition: 'all 0.3s ease',
          zIndex: 2000,
          '&:hover': {
            background: SLATE_DARK,
            transform: 'scale(1.08)',
          },
          display: isOpen ? 'none' : 'flex',
        }}
      >
        <SpaIcon />
      </IconButton>

      <Backdrop
        open={isOpen}
        onClick={() => setIsOpen(false)}
        sx={{
          zIndex: 2050,
          background: 'rgba(43, 39, 37, 0.22)',
          backdropFilter: 'blur(4px)',
        }}
      />

      <Fade in={isOpen}>
        <ChatProvider elevation={0}>{chatContent}</ChatProvider>
      </Fade>
    </>
  );
}
