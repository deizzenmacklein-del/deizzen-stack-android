import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, ErrorLine, confirm } from '../components/Kit';
import { useToast } from '../components/Toast';
import { apiGet, apiPost, describeApiError } from '../api';
import { C, F } from '../theme';

type ChatMessage = {
  id: number;
  sender_id: number | null;
  sender_name: string;
  text: string;
  deleted: boolean;
  mine: boolean;
  can_delete: boolean;
  created_at: string;
};

type ChatData = {
  room: string;
  room_name: string;
  messages: ChatMessage[];
  latest_id: number;
  unread: number;
  can_moderate: boolean;
  me: { id: number | null; name: string };
};

function clock(ts: string): string {
  const t = String(ts || '');
  const d = t.slice(0, 10);
  const time = t.slice(11, 16);
  const today = new Date().toISOString().slice(0, 10);
  return d === today ? time : `${d.slice(5)} ${time}`;
}

export function ChatScreen({
  topInset,
  token,
  onReadChange,
}: {
  topInset: number;
  token: string;
  onReadChange?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [latestId, setLatestId] = useState(0);
  const [canModerate, setCanModerate] = useState(false);
  const [meId, setMeId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const scrollRef = useRef<any>(null);
  const latestRef = useRef(0);

  const markRead = useCallback(
    async (last: number) => {
      if (!last) return;
      try {
        await apiPost('/app/chat/read', { last_id: last }, token);
        onReadChange?.();
      } catch {
        // reading marks are not critical
      }
    },
    [token, onReadChange],
  );

  const loadAll = useCallback(async () => {
    try {
      const res = await apiGet<ChatData>('/app/chat', token);
      setMessages(res.messages || []);
      setLatestId(res.latest_id || 0);
      latestRef.current = res.latest_id || 0;
      setCanModerate(!!res.can_moderate);
      setMeId(res.me?.id ?? null);
      setError(null);
      if (res.latest_id) markRead(res.latest_id);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setLoading(false);
    }
  }, [token, markRead]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Poll for new messages while this screen is open.
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const after = latestRef.current;
        const res = await apiGet<ChatData>(`/app/chat?after=${after}`, token);
        const fresh = res.messages || [];
        if (fresh.length) {
          setMessages((prev) => {
            const known = new Set(prev.map((m) => m.id));
            return [...prev, ...fresh.filter((m) => !known.has(m.id))].slice(-200);
          });
          latestRef.current = res.latest_id || after;
          setLatestId(res.latest_id || after);
          markRead(res.latest_id || after);
        }
      } catch {
        // silent poll failure; the user can tap Refresh
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [token, markRead]);

  const send = async () => {
    const clean = text.trim();
    if (!clean || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await apiPost<{ ok: boolean; message: ChatMessage }>('/app/chat', { text: clean }, token);
      if (res.message) {
        setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message].slice(-200)));
        latestRef.current = Math.max(latestRef.current, res.message.id);
        setLatestId((v) => Math.max(v, res.message.id));
      }
      setText('');
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setSending(false);
    }
  };

  const remove = (m: ChatMessage) => {
    if (!m.can_delete) return;
    confirm('Remove this message?', 'Everyone will see "Message removed" instead of the text.', async () => {
      try {
        await apiPost(`/app/chat/${m.id}/delete`, {}, token);
        setMessages((prev) =>
          prev.map((x) => (x.id === m.id ? { ...x, deleted: true, text: 'Message removed', can_delete: false } : x)),
        );
        show('Message removed');
      } catch (err) {
        setError(describeApiError(err));
      }
    });
  };

  const bottomPad = Math.max(insets.bottom, 8) + 78;

  return (
    <View style={[styles.wrap, { paddingTop: topInset + 8 }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Members Chat</Text>
          <Text style={styles.sub}>
            {canModerate ? 'Admin: tap any message to remove it.' : 'Everyone can see this chat. Tap your message to remove it.'}
          </Text>
        </View>
        <Btn kind="small" label="Refresh" icon="refresh" onPress={() => loadAll()} />
      </View>
      {error ? (
        <View style={{ paddingHorizontal: 16 }}>
          <ErrorLine message={error} />
        </View>
      ) : null}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled"
      >
        {loading ? (
          <Text style={styles.empty}>Loading chat…</Text>
        ) : messages.length === 0 ? (
          <Text style={styles.empty}>No messages yet. Say hello to the members.</Text>
        ) : (
          messages.map((m) => {
            const mine = m.mine || (meId !== null && m.sender_id === meId);
            return (
              <Pressable
                key={m.id}
                onPress={() => remove(m)}
                disabled={!m.can_delete}
                style={[styles.bubble, mine ? styles.mine : styles.theirs, m.deleted && styles.deletedBubble]}
                accessibilityRole="button"
                accessibilityLabel={m.can_delete ? `Remove message from ${m.sender_name}` : 'Chat message'}
              >
                {!mine && !m.deleted ? <Text style={styles.name}>{m.sender_name}</Text> : null}
                <Text style={[styles.msg, m.deleted && styles.deletedMsg]}>{m.text}</Text>
                <Text style={styles.time}>
                  {clock(m.created_at)}
                  {m.deleted ? ' · removed' : m.can_delete ? ' · tap to remove' : ''}
                </Text>
              </Pressable>
            );
          })
        )}
      </ScrollView>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? topInset + 44 : 0}>
        <View style={[styles.inputRow, { paddingBottom: bottomPad }]}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Write a message…"
            placeholderTextColor="#7C90B5"
            multiline
            maxLength={1000}
            editable={!sending}
            returnKeyType="default"
          />
          <Pressable
            style={[styles.sendBtn, (!text.trim() || sending) && styles.sendOff]}
            onPress={send}
            disabled={!text.trim() || sending}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            <MaterialCommunityIcons name="send" size={20} color={C.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  title: { fontFamily: F.b, fontSize: 20, color: C.white },
  sub: { fontFamily: F.r, fontSize: 11.5, color: C.textDim, marginTop: 2, lineHeight: 16 },
  list: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16 },
  empty: { fontFamily: F.r, fontSize: 13, color: C.textDim, textAlign: 'center', marginTop: 40 },
  bubble: {
    maxWidth: '84%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: '#1F5FE0',
    borderColor: 'rgba(160,215,255,0.5)',
    borderBottomRightRadius: 5,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(17,34,74,0.92)',
    borderColor: 'rgba(74,150,255,0.35)',
    borderBottomLeftRadius: 5,
  },
  deletedBubble: { backgroundColor: 'rgba(17,34,74,0.55)', borderStyle: 'dashed' },
  name: { fontFamily: F.s, fontSize: 11.5, color: '#7FC4FF', marginBottom: 3 },
  msg: { fontFamily: F.r, fontSize: 14, color: C.white, lineHeight: 20 },
  deletedMsg: { fontStyle: 'italic', color: C.textDim },
  time: { fontFamily: F.r, fontSize: 10, color: 'rgba(226,238,255,0.65)', marginTop: 4, textAlign: 'right' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(90,160,255,0.45)',
    backgroundColor: 'rgba(6,18,44,0.95)',
    color: C.white,
    fontFamily: F.r,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 11,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F6BFF',
    borderWidth: 1.4,
    borderColor: '#A9E1FF',
  },
  sendOff: { opacity: 0.45 },
});
