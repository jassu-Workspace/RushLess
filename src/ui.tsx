import React, { useEffect, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native'
import { ConciergeBell, Minus, Plus } from 'lucide-react-native'
export const green = '#005642',
  ink = '#112E26',
  paper = '#FAF8F0',
  gold = '#FFC644',
  muted = '#52665D',
  mint = '#DDF1E4',
  border = '#DCE2D8',
  red = '#A53719'
export const row: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 10 }
export const between: ViewStyle = { ...row, justifyContent: 'space-between' }
export const card: ViewStyle = {
  borderWidth: 1,
  borderColor: border,
  borderRadius: 22,
  backgroundColor: 'white',
  padding: 18,
  gap: 14,
}
export const rule: ViewStyle = { height: 1, backgroundColor: border }
export function T({
  size = 16,
  c = ink,
  b = false,
  h = false,
  style,
  ...props
}: TextProps & { size?: number; c?: string; b?: boolean; h?: boolean }) {
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: h ? 'Space' : b ? 'Strong' : 'Lato',
          color: c,
          fontSize: size,
          lineHeight: Math.round(size * (h ? 1.12 : 1.32)),
          letterSpacing: h ? -0.035 * size : 0,
        },
        style,
      ]}
    />
  )
}
export function Label({ children, c = muted }: { children: React.ReactNode; c?: string }) {
  return (
    <T c={c} b size={12} style={{ letterSpacing: 1.4, textTransform: 'uppercase' }}>
      {children}
    </T>
  )
}
export function Brand({
  light = false,
  compactMark = false,
}: {
  light?: boolean
  compactMark?: boolean
}) {
  const width = useWindowDimensions().width,
    compact = width < 375
  return (
    <View style={{ ...row, gap: 8 }}>
      <View style={{ backgroundColor: gold, borderRadius: 12, padding: 7 }}>
        <ConciergeBell size={24} color={ink} strokeWidth={2.6} />
      </View>
      {(!compactMark || width >= 354) && (
        <T h size={compact ? 18 : 26} c={light ? paper : ink}>
          RushLess
        </T>
      )}
    </View>
  )
}
type ButtonProps = {
  title?: string
  label?: string
  onPress: () => void
  kind?: 'solid' | 'gold' | 'outline' | 'soft' | 'plain' | 'danger'
  style?: ViewStyle
  children?: React.ReactNode
  disabled?: boolean
}
export function Btn({ title, label, onPress, kind = 'solid', style, children, disabled }: ButtonProps) {
  const fg = kind === 'solid' ? 'white' : kind === 'gold' ? ink : kind === 'danger' ? red : green
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          ...row,
          justifyContent: 'center',
          minHeight: 46,
          minWidth: 44,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 14,
          backgroundColor: {
            solid: green,
            gold,
            outline: 'white',
            soft: mint,
            plain: 'transparent',
            danger: '#FCEAE5',
          }[kind],
          borderWidth: kind === 'outline' ? 1 : 0,
          borderColor: green,
          opacity: disabled ? 0.48 : pressed ? 0.73 : 1,
        },
        style,
      ]}
    >
      {children}
      {title && (
        <T b size={16} style={{ flexShrink: 1 }} c={fg}>
          {title}
        </T>
      )}
    </Pressable>
  )
}
export function Input({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6, flexShrink: 1 }}>
      <T b size={14} c={muted}>
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={muted}
        {...props}
        style={[
          {
            fontSize: 17,
            fontFamily: 'Lato',
            backgroundColor: 'white',
            color: ink,
            borderColor: '#8DA499',
            borderWidth: 1,
            borderRadius: 14,
            padding: 13,
            minHeight: 50,
          },
          style,
        ]}
      />
    </View>
  )
}
export function Photo({ id, size = 94, r = 17 }: { id: number; size?: number; r?: number }) {
  const [error, set] = useState(false)
  return (
    <View
      style={{
        overflow: 'hidden',
        backgroundColor: gold,
        borderRadius: r,
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {error ? (
        <ConciergeBell color={green} />
      ) : (
        <Image
          accessible={false}
          source={require('../assets/menu.png')}
          onError={() => set(true)}
          style={{
            position: 'absolute',
            width: size * 5,
            height: size * 5,
            left: -(id % 5) * size,
            top: -Math.floor(id / 5) * size,
          }}
        />
      )}
    </View>
  )
}
export function Step({
  qty,
  change,
  name,
  limit = 20,
}: {
  qty: number
  change: (n: number) => void
  name: string
  limit?: number
}) {
  if (!qty)
    return (
      <Btn
        kind="outline"
        label={'Add ' + name}
        title="Add +"
        disabled={limit <= 0}
        onPress={() => change(1)}
      />
    )
  return (
    <View style={{ ...row, gap: 0, backgroundColor: green, borderRadius: 15 }}>
      <Btn label={'Remove one ' + name} style={{ paddingHorizontal: 0 }} onPress={() => change(qty - 1)}>
        <Minus color="white" size={17} />
      </Btn>
      <T c="white" b accessibilityLiveRegion="polite" style={{ minWidth: 18, textAlign: 'center' }}>
        {qty}
      </T>
      <Btn
        label={'Add one ' + name}
        disabled={qty >= limit}
        style={{ paddingHorizontal: 0 }}
        onPress={() => change(qty + 1)}
      >
        <Plus color="white" size={17} />
      </Btn>
    </View>
  )
}
export function Reveal({
  children,
  style,
  delay = 0,
  duration = 320,
}: {
  children: React.ReactNode
  style?: ViewStyle
  delay?: number
  duration?: number
}) {
  const [v] = useState(() => new Animated.Value(0))
  useEffect(() => {
    let live = true
    const start = (skip: boolean) => {
      if (!live) return
      if (skip) v.setValue(1)
      else
        Animated.timing(v, {
          toValue: 1,
          duration,
          delay,
          useNativeDriver: Platform.OS !== 'web',
        }).start()
    }
    AccessibilityInfo.isReduceMotionEnabled()
      .then(start)
      .catch(() => start(true))
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', start)
    return () => {
      live = false
      sub.remove()
      v.stopAnimation()
    }
  }, [delay, duration, v])
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  )
}
export const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 1130, alignSelf: 'center', paddingHorizontal: 20 },
  bar: { ...between, flexWrap: 'wrap', paddingVertical: 16 },
  panel: { ...card, padding: 22 },
  page: { gap: 20, paddingVertical: 20 },
})
