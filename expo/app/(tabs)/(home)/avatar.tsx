import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Stack } from "expo-router";
import { Video, ResizeMode } from "expo-av";
import { Audio } from "expo-av";
import { Play, Volume2 } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";

const IDLE_VIDEO = "https://agentum.club/avatar/idle.mp4";
const ANSWER_VIDEOS: Record<string, string> = {
  q1: "https://agentum.club/avatar/answer-q1.mp4",
  q2: "https://agentum.club/avatar/answer-q2.mp4",
};

const ANSWER_TEXTS: Record<string, string> = {
  q1: "Это партнёрская платформа, где вы можете передавать клиентов, следить за их статусами и зарабатывать через партнёрскую программу",
  q2: "Вы передаёте клиентов в платформу, команда берёт их в работу, а вы получаете вознаграждение по результату",
};

const QUESTIONS = [
  { key: "q1", label: "Что это за платформа?" },
  { key: "q2", label: "Как здесь зарабатывать?" },
];

export default function AvatarScreen() {
  const { colors } = useTheme();
  const videoRef = useRef<Video>(null);
  const [currentVideo, setCurrentVideo] = useState(IDLE_VIDEO);
  const [isAnswering, setIsAnswering] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        void soundRef.current.unloadAsync();
      }
    };
  }, []);

  const handleQuestion = useCallback(async (questionKey: string) => {
    if (isAnswering) return;

    setIsAnswering(true);
    setActiveQuestion(questionKey);
    setCurrentVideo(ANSWER_VIDEOS[questionKey] ?? IDLE_VIDEO);

    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    } catch (err) {
      console.log("[Avatar] Error cleaning up sound:", err);
    }

    console.log("[Avatar] Playing answer for:", questionKey);
  }, [isAnswering]);

  const handleVideoEnd = useCallback(async () => {
    console.log("[Avatar] Video ended, returning to idle");
    setCurrentVideo(IDLE_VIDEO);
    setIsAnswering(false);
    setActiveQuestion(null);

    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    } catch (err) {
      console.log("[Avatar] Cleanup error:", err);
    }
  }, []);

  if (Platform.OS === "web") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Котофей Петрович" }} />
        <View style={styles.webFallback}>
          <View style={[styles.avatarPlaceholder, { backgroundColor: "#8b5cf620" }]}>
            <Play size={40} color="#8b5cf6" />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Котофей Петрович</Text>
          <Text style={[styles.desc, { color: colors.mutedForeground }]}>
            Видео-помощник доступен в мобильном приложении
          </Text>
          {QUESTIONS.map((q) => (
            <View key={q.key} style={[styles.answerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.questionLabel, { color: colors.primary }]}>{q.label}</Text>
              <Text style={[styles.answerText, { color: colors.foreground }]}>{ANSWER_TEXTS[q.key]}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Котофей Петрович" }} />
      <View style={styles.videoContainer}>
        <Video
          ref={videoRef}
          source={{ uri: currentVideo }}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay
          isLooping={currentVideo === IDLE_VIDEO}
          onPlaybackStatusUpdate={(status) => {
            if ("didJustFinish" in status && status.didJustFinish && currentVideo !== IDLE_VIDEO) {
              void handleVideoEnd();
            }
          }}
        />
        {isAnswering && activeQuestion && (
          <View style={[styles.subtitleBar, { backgroundColor: colors.card + "E0" }]}>
            <Volume2 size={14} color={colors.primary} />
            <Text style={[styles.subtitleText, { color: colors.foreground }]} numberOfLines={2}>
              {ANSWER_TEXTS[activeQuestion]}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.questionsSection}>
        <Text style={[styles.questionsTitle, { color: colors.foreground }]}>Задайте вопрос</Text>
        {QUESTIONS.map((q) => (
          <Pressable
            key={q.key}
            style={({ pressed }) => [
              styles.questionBtn,
              {
                backgroundColor: activeQuestion === q.key ? colors.primary + "20" : colors.card,
                borderColor: activeQuestion === q.key ? colors.primary + "50" : colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
            onPress={() => void handleQuestion(q.key)}
            disabled={isAnswering}
          >
            {isAnswering && activeQuestion === q.key ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Play size={16} color={colors.primary} />
            )}
            <Text style={[styles.questionBtnText, { color: colors.foreground }]}>{q.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  videoContainer: { flex: 1, maxHeight: 400, position: "relative" },
  video: { flex: 1 },
  subtitleBar: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    padding: 12,
  },
  subtitleText: { flex: 1, fontSize: 13, lineHeight: 18 },
  questionsSection: { padding: 20 },
  questionsTitle: { fontSize: 17, fontWeight: "700" as const, marginBottom: 14 },
  questionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  questionBtnText: { fontSize: 15, fontWeight: "600" as const },
  webFallback: { flex: 1, alignItems: "center", paddingTop: 40, paddingHorizontal: 20 },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "800" as const, marginBottom: 8 },
  desc: { fontSize: 14, marginBottom: 24 },
  answerCard: { width: "100%", borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12 },
  questionLabel: { fontSize: 14, fontWeight: "700" as const, marginBottom: 8 },
  answerText: { fontSize: 14, lineHeight: 20 },
});
