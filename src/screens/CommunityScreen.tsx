import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, F } from '../theme';
import {
  CommunityPost,
  createCommunityComment,
  createCommunityPost,
  fetchCommunityComments,
  fetchCommunityFeed,
  toggleCommunityLike,
} from '../api';
import { describeApiError } from '../api';

export function CommunityScreen({ topInset, token }: { topInset: number; token: string }) {
  const theme = useTheme();
  const styles = makeStyles(theme);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [openComments, setOpenComments] = useState<number | null>(null);
  const [comments, setComments] = useState<Record<number, { id: number; author_name: string; text: string; created_at: string }[]>>({});
  const [commentText, setCommentText] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCommunityFeed(token);
      setPosts(res.posts || []);
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    if (busy || !text.trim()) return;
    setBusy(true);
    try {
      await createCommunityPost(token, text.trim());
      setText('');
      await load();
    } catch (err) {
      setError(describeApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const like = async (postId: number) => {
    try {
      const res = await toggleCommunityLike(token, postId);
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, liked: res.liked, like_count: res.like_count } : p)));
    } catch (err) {
      setError(describeApiError(err));
    }
  };

  const toggleComments = async (postId: number) => {
    if (openComments === postId) {
      setOpenComments(null);
      return;
    }
    setOpenComments(postId);
    if (!comments[postId]) {
      try {
        const res = await fetchCommunityComments(token, postId);
        setComments((prev) => ({ ...prev, [postId]: res.comments || [] }));
      } catch (err) {
        setError(describeApiError(err));
      }
    }
  };

  const sendComment = async (postId: number) => {
    if (!commentText.trim()) return;
    try {
      await createCommunityComment(token, postId, commentText.trim());
      setCommentText('');
      const res = await fetchCommunityComments(token, postId);
      setComments((prev) => ({ ...prev, [postId]: res.comments || [] }));
      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, comment_count: (p.comment_count || 0) + 1 } : p)));
    } catch (err) {
      setError(describeApiError(err));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.head, { paddingTop: topInset + 6 }]}>
        <Text style={styles.title}>Discover</Text>
        <Text style={styles.sub}>Community posts, people, and updates.</Text>
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.composer}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Share something with the community..."
            placeholderTextColor={theme.textMute}
            style={styles.input}
            multiline
          />
          <Pressable onPress={submit} disabled={busy || !text.trim()} style={[styles.btn, (busy || !text.trim()) && styles.btnOff]}>
            <Text style={styles.btnText}>{busy ? 'Posting…' : 'Post'}</Text>
          </Pressable>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? <ActivityIndicator color={theme.white} style={{ marginTop: 24 }} /> : null}
        {!loading && posts.length === 0 ? <Text style={styles.empty}>No posts yet. Be the first.</Text> : null}
        {posts.map((p) => (
          <View key={p.id} style={styles.card}>
            <Text style={styles.author}>{p.author_name}</Text>
            <Text style={styles.time}>{p.created_at}</Text>
            <Text style={styles.body}>{p.text}</Text>
            <View style={styles.actions}>
              <Pressable onPress={() => like(p.id)} style={styles.action}>
                <Text style={[styles.actionText, p.liked && styles.liked]}>{p.liked ? '♥' : '♡'} {p.like_count}</Text>
              </Pressable>
              <Pressable onPress={() => toggleComments(p.id)} style={styles.action}>
                <Text style={styles.actionText}>💬 {p.comment_count}</Text>
              </Pressable>
            </View>
            {openComments === p.id ? (
              <View style={styles.comments}>
                {(comments[p.id] || []).map((c) => (
                  <View key={c.id} style={styles.comment}>
                    <Text style={styles.commentAuthor}>{c.author_name}</Text>
                    <Text style={styles.commentText}>{c.text}</Text>
                  </View>
                ))}
                <View style={styles.commentRow}>
                  <TextInput
                    value={commentText}
                    onChangeText={setCommentText}
                    placeholder="Write a comment..."
                    placeholderTextColor={theme.textMute}
                    style={styles.commentInput}
                  />
                  <Pressable onPress={() => sendComment(p.id)} style={styles.commentBtn}>
                    <Text style={styles.btnText}>Send</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function makeStyles(theme: ReturnType<typeof useTheme>) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bgDeep },
  head: { paddingHorizontal: 16, paddingBottom: 8 },
  title: { fontFamily: F.b, fontSize: 22, color: theme.white },
  sub: { fontFamily: F.r, fontSize: 12, color: theme.textDim, marginTop: 2 },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 120 },
  composer: { backgroundColor: theme.bgSurface, borderRadius: 16, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: theme.cardBorder[1] },
  input: { color: theme.white, fontFamily: F.r, fontSize: 14, minHeight: 60, textAlignVertical: 'top' },
  btn: { alignSelf: 'flex-end', marginTop: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, backgroundColor: theme.primary },
  btnOff: { opacity: 0.5 },
  btnText: { color: theme.white, fontFamily: F.s, fontSize: 13 },
  error: { color: theme.red, fontFamily: F.r, fontSize: 13, marginBottom: 12 },
  empty: { color: theme.textDim, fontFamily: F.r, fontSize: 14, textAlign: 'center', marginTop: 24 },
  card: { backgroundColor: theme.bgSurface, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: theme.cardBorder[1] },
  author: { fontFamily: F.s, fontSize: 14, color: theme.white },
  time: { fontFamily: F.r, fontSize: 11, color: theme.textMute, marginTop: 2 },
  body: { fontFamily: F.r, fontSize: 14, color: theme.textDim, marginTop: 8, lineHeight: 20 },
  actions: { flexDirection: 'row', marginTop: 10, gap: 16 },
  action: { paddingVertical: 4 },
  actionText: { fontFamily: F.m, fontSize: 13, color: theme.textDim },
  liked: { color: theme.red },
  comments: { marginTop: 10, borderTopWidth: 1, borderTopColor: theme.cardBorder[1], paddingTop: 10 },
  comment: { marginBottom: 8 },
  commentAuthor: { fontFamily: F.s, fontSize: 12, color: theme.white },
  commentText: { fontFamily: F.r, fontSize: 13, color: theme.textDim, marginTop: 2 },
  commentRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  commentInput: { flex: 1, color: theme.white, fontFamily: F.r, fontSize: 13, backgroundColor: theme.bgElevated, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  commentBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: theme.primary },
  });
}
