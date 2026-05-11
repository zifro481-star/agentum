import React, { useEffect, useRef, useCallback } from "react";
import { View, Text, StyleSheet, Animated, Dimensions } from "react-native";

const SCREEN_WIDTH = Dimensions.get("window").width;

interface MarqueeTickerProps {
  items: string[];
  backgroundColor: string;
  textColor: string;
  icon: string;
  speed?: number;
}

export default React.memo(function MarqueeTicker({
  items,
  backgroundColor,
  textColor,
  icon,
  speed = 50,
}: MarqueeTickerProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  const fullText = items.length > 0 ? items.join("   •   ") + "   •   " : "";
  const textWidth = fullText.length * 8;

  const startAnimation = useCallback(() => {
    translateX.setValue(SCREEN_WIDTH);
    const duration = ((SCREEN_WIDTH + textWidth) / speed) * 1000;
    animRef.current = Animated.loop(
      Animated.timing(translateX, {
        toValue: -textWidth,
        duration,
        useNativeDriver: true,
        isInteraction: false,
      })
    );
    animRef.current.start();
  }, [translateX, textWidth, speed]);

  useEffect(() => {
    if (items.length > 0) {
      startAnimation();
    }
    return () => {
      animRef.current?.stop();
    };
  }, [items.length, startAnimation]);

  if (items.length === 0) return null;

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Text style={[styles.icon, { color: textColor }]}>{icon}</Text>
      <View style={styles.textContainer}>
        <Animated.Text
          style={[
            styles.text,
            { color: textColor, transform: [{ translateX }] },
          ]}
          numberOfLines={1}
        >
          {fullText + fullText}
        </Animated.Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    overflow: "hidden",
  },
  icon: {
    fontSize: 14,
    marginRight: 8,
    fontWeight: "700" as const,
  },
  textContainer: {
    flex: 1,
    overflow: "hidden",
  },
  text: {
    fontSize: 12,
    fontWeight: "600" as const,
    width: 10000,
  },
});
