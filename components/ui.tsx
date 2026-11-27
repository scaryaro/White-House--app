import React, { ReactNode, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Inbox,
  Minus,
  Plus,
  Search,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import { resolveImageUrl } from '@/services/api';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { animation, buttonSizes, colors, componentDimensions, fonts, inputSizes, radius, shadows, spacing, typography, zIndex } from '@/constants/theme';
import { naira } from '@/utils/format';

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

let reducedMotionValue = false;
let reducedMotionSubscription: { remove: () => void } | undefined;
const reducedMotionListeners = new Set<() => void>();
const notifyReducedMotion = (enabled: boolean) => {
  if (reducedMotionValue === enabled) return;
  reducedMotionValue = enabled;
  reducedMotionListeners.forEach((listener) => listener());
};
const subscribeToReducedMotion = (listener: () => void) => {
  reducedMotionListeners.add(listener);
  if (reducedMotionListeners.size === 1) {
    AccessibilityInfo.isReduceMotionEnabled().then(notifyReducedMotion).catch(() => undefined);
    reducedMotionSubscription = AccessibilityInfo.addEventListener('reduceMotionChanged', notifyReducedMotion);
  }
  return () => {
    reducedMotionListeners.delete(listener);
    if (reducedMotionListeners.size === 0) {
      reducedMotionSubscription?.remove();
      reducedMotionSubscription = undefined;
    }
  };
};
export const useReducedMotionPreference = () => useSyncExternalStore(subscribeToReducedMotion, () => reducedMotionValue, () => false);

function lightHaptic() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  padded = true,
  keyboard = false,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  padded?: boolean;
  keyboard?: boolean;
}) {
  const body = scroll
    ? <ScrollView contentContainerStyle={{ padding: padded ? spacing.screen : 0, paddingBottom: padded ? spacing.sectionLarge : 0, flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
    : <View style={{ flex: 1, padding: padded ? spacing.screen : 0 }}>{children}</View>;

  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.cream }}>
      {keyboard ? <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{body}</KeyboardAvoidingView> : body}
    </SafeAreaView>
  );
}

export const H1 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) =>
  <Text accessibilityRole="header" style={[typography.h1, { color: colors.deep }, style]}>{children}</Text>;

export const H2 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) =>
  <Text accessibilityRole="header" style={[typography.h2, { color: colors.deep }, style]}>{children}</Text>;

export const Body = ({ children, style, muted, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean; numberOfLines?: number }) =>
  <Text numberOfLines={numberOfLines} style={[typography.body, { color: muted ? colors.muted : colors.text }, style]}>{children}</Text>;

export function AnimatedPressable({
  children,
  style,
  onPress,
  onPressIn,
  onPressOut,
  scaleOnPress = true,
  haptic = false,
  disabled,
  ...rest
}: PressableProps & { scaleOnPress?: boolean; haptic?: boolean }) {
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <ReanimatedPressable
      {...rest}
      disabled={disabled}
      onPress={(event) => {
        if (!disabled && haptic) lightHaptic();
        onPress?.(event);
      }}
      onPressIn={(event) => {
        if (!disabled && scaleOnPress && !reducedMotion) scale.value = withSpring(animation.pressScale, animation.pressSpring);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reducedMotion) scale.value = withSpring(1, animation.pressSpring);
        onPressOut?.(event);
      }}
      style={[animatedStyle, style]}
    >
      {children}
    </ReanimatedPressable>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
const buttonVariantStyles: Record<ButtonVariant, { backgroundColor: string; foregroundColor: string; borderColor: string; borderWidth: number }> = {
  primary: { backgroundColor: colors.primary, foregroundColor: colors.charcoal, borderColor: colors.primary, borderWidth: 1 },
  secondary: { backgroundColor: colors.primaryTint, foregroundColor: colors.primary, borderColor: colors.primaryTint, borderWidth: 1 },
  outline: { backgroundColor: colors.surface, foregroundColor: colors.primary, borderColor: colors.border, borderWidth: 1 },
  ghost: { backgroundColor: 'transparent', foregroundColor: colors.primary, borderColor: 'transparent', borderWidth: 1 },
  danger: { backgroundColor: colors.error, foregroundColor: colors.charcoal, borderColor: colors.error, borderWidth: 1 },
};

export function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  icon,
  style,
  textStyle,
  accessibilityLabel,
  size = 'regular',
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: ButtonVariant;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  size?: 'compact' | 'regular' | 'large';
}) {
  const off = disabled || loading;
  const treatment = buttonVariantStyles[variant];
  const height = size === 'compact' ? buttonSizes.compact : size === 'large' ? buttonSizes.large : buttonSizes.regular;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      haptic={variant === 'primary'}
      onPress={onPress}
      style={[
        {
          minHeight: height,
          paddingHorizontal: spacing.lg,
          borderRadius: radius.button,
          backgroundColor: treatment.backgroundColor,
          borderColor: treatment.borderColor,
          borderWidth: treatment.borderWidth,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          opacity: off ? 0.58 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={treatment.foregroundColor} /> : <>{icon}<Text style={[typography.button, { color: treatment.foregroundColor }, textStyle]}>{title}</Text></>}
    </AnimatedPressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  disabled = false,
  size = componentDimensions.iconButton,
  tone = 'neutral',
  style,
  haptic = false,
}: {
  icon: ReactNode;
  onPress: () => void;
  label: string;
  disabled?: boolean;
  size?: number;
  tone?: 'neutral' | 'primary' | 'inverse';
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
}) {
  const tint = tone === 'inverse' ? colors.white : tone === 'primary' ? colors.primary : colors.text;
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      haptic={haptic}
      onPress={onPress}
      style={[{ width: Math.max(buttonSizes.compact, size), height: Math.max(buttonSizes.compact, size), alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, backgroundColor: tone === 'inverse' ? 'rgba(0, 0, 0, 0.42)' : tone === 'primary' ? colors.primaryTint : colors.surface }, style]}
    >
      {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<{ color?: string }>, { color: tint }) : icon}
    </AnimatedPressable>
  );
}

type InputProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightAccessory?: ReactNode;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Input({
  label,
  error,
  leftIcon,
  rightAccessory,
  style,
  inputStyle,
  containerStyle,
  editable = true,
  placeholderTextColor = colors.muted,
  ...rest
}: InputProps) {
  return (
    <View style={style}>
      {!!label && <Text style={[typography.label, { color: colors.deep, marginBottom: spacing.xs }]}>{label}</Text>}
      <View style={[styles.inputShell, { borderColor: error ? colors.error : colors.border, backgroundColor: editable ? colors.surface : colors.surfaceSubtle }, containerStyle]}>
        {leftIcon && <View style={{ marginRight: spacing.sm }}>{leftIcon}</View>}
        <TextInput
          {...rest}
          editable={editable}
          placeholderTextColor={placeholderTextColor}
          accessibilityLabel={rest.accessibilityLabel ?? label ?? rest.placeholder}
          style={[styles.input, inputStyle]}
        />
        {rightAccessory && <View style={{ marginLeft: spacing.sm }}>{rightAccessory}</View>}
      </View>
      {!!error && <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>}
    </View>
  );
}

export function SearchBar({
  value,
  onChangeText,
  onSubmitEditing,
  placeholder = 'Search dishes and more',
  onClear,
  style,
  accessibilityLabel = 'Search',
}: {
  value: string;
  onChangeText: (value: string) => void;
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  placeholder?: string;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const clear = onClear ?? (() => onChangeText(''));
  return (
    <Input
      value={value}
      onChangeText={onChangeText}
      onSubmitEditing={onSubmitEditing}
      placeholder={placeholder}
      returnKeyType="search"
      accessibilityLabel={accessibilityLabel}
      leftIcon={<Search size={19} color={colors.muted} />}
      rightAccessory={value.length > 0 ? <IconButton icon={<X size={17} />} label="Clear search" onPress={clear} size={buttonSizes.compact} style={{ width: 36, height: 36, backgroundColor: 'transparent' }} /> : undefined}
      style={style}
      containerStyle={{ minHeight: inputSizes.regular, borderRadius: radius.round, paddingHorizontal: spacing.md, backgroundColor: colors.surface, borderColor: colors.border }}
      inputStyle={{ fontSize: 14 }}
    />
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  disabled = false,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const content = <>{icon}<Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 13, color: selected ? colors.charcoal : colors.text }}>{label}</Text></>;
  const chipStyle: StyleProp<ViewStyle> = [{ minHeight: buttonSizes.compact, paddingHorizontal: spacing.lg, borderRadius: radius.pill, backgroundColor: selected ? colors.primary : colors.surface, borderWidth: 1, borderColor: selected ? colors.primary : colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, opacity: disabled ? 0.5 : 1 }, style];
  if (!onPress) return <View style={chipStyle}>{content}</View>;
  return <AnimatedPressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={chipStyle}>{content}</AnimatedPressable>;
}

export const Card = ({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) => {
  const cardStyle: StyleProp<ViewStyle> = [{ backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.md, ...shadows.card }, style];
  return onPress
    ? <AnimatedPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={cardStyle}>{children}</AnimatedPressable>
    : <View style={cardStyle}>{children}</View>;
};

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  style,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginBottom: spacing.md }, style]}>
      <View style={{ flex: 1, gap: spacing.xxs }}><H2>{title}</H2>{subtitle && <Body muted>{subtitle}</Body>}</View>
      {actionLabel && onActionPress && <AnimatedPressable accessibilityRole="button" onPress={onActionPress} style={{ minHeight: buttonSizes.compact, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs }}><Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primary }}>{actionLabel}</Text><ChevronRight size={16} color={colors.primary} /></AnimatedPressable>}
    </View>
  );
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = Number.POSITIVE_INFINITY,
  size = 'regular',
  accessibilityLabel = 'Quantity',
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'compact' | 'regular';
  accessibilityLabel?: string;
}) {
  const dimension = size === 'compact' ? buttonSizes.compact : 48;
  const step = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  return (
    <View style={{ minHeight: buttonSizes.compact, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <IconButton icon={<Minus size={17} />} label={`Decrease ${accessibilityLabel}`} disabled={value <= min} onPress={() => step(value - 1)} size={dimension} style={{ width: dimension, height: dimension, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, opacity: value <= min ? 0.5 : 1 }} />
      <Text accessibilityLabel={`${accessibilityLabel}: ${value}`} style={{ minWidth: 22, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 15, color: colors.text }}>{value}</Text>
      <IconButton icon={<Plus size={17} />} label={`Increase ${accessibilityLabel}`} disabled={value >= max} onPress={() => step(value + 1)} size={dimension} style={{ width: dimension, height: dimension, backgroundColor: colors.primaryTint }} />
    </View>
  );
}

export function PriceText({
  amount,
  currency = '₦',
  style,
  size = 'regular',
  muted = false,
}: {
  amount: string | number;
  currency?: string;
  style?: StyleProp<TextStyle>;
  size?: 'small' | 'regular' | 'large';
  muted?: boolean;
}) {
  const formatted = currency === '₦' ? naira(amount).replace(/^₦/, currency) : `${currency}${Number(amount).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;
  return <Text accessibilityLabel={formatted} style={[{ fontFamily: fonts.bold, fontSize: size === 'small' ? 13 : size === 'large' ? 20 : 16, color: muted ? colors.muted : colors.primary }, style]}>{formatted}</Text>;
}

export const Divider = ({ style, inset = 0 }: { style?: StyleProp<ViewStyle>; inset?: number }) =>
  <View accessibilityRole="none" style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.divider, marginLeft: inset, marginRight: inset }, style]} />;

export function Avatar({
  uri,
  name,
  size = componentDimensions.avatarRegular,
  style,
}: {
  uri?: string | null;
  name?: string | null;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  const imageUri = resolveImageUrl(uri);
  const initials = (name ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'W';
  return (
    <View accessibilityRole="image" accessibilityLabel={name ? `${name} profile photo` : 'Profile photo'} style={[{ width: size, height: size, borderRadius: radius.round, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryTint }, style]}>
      {uri && !failed
        ? <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={animation.normal} onError={() => setFailed(true)} cachePolicy="memory-disk" />
        : <Text style={{ fontFamily: fonts.semibold, fontSize: size * 0.34, color: colors.primary }}>{initials}</Text>}
    </View>
  );
}

export function Skeleton({
  width,
  height = 16,
  radius: cornerRadius = radius.sm,
  style,
  animated = true,
}: {
  width?: number | `${number}%`;
  height?: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  animated?: boolean;
}) {
  const reducedMotion = useReducedMotionPreference();
  const measuredWidth = useSharedValue(0);
  const translateX = useSharedValue(0);
  const shimmerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value - measuredWidth.value * 0.45 }] }));
  const handleLayout = useCallback((event: { nativeEvent: { layout: { width: number } } }) => {
    const widthValue = event.nativeEvent.layout.width;
    measuredWidth.value = widthValue;
    if (animated && !reducedMotion && widthValue > 0) {
      translateX.value = withRepeat(withTiming(widthValue, { duration: animation.shimmer, easing: Easing.linear }), -1, true);
    }
  }, [animated, measuredWidth, reducedMotion, translateX]);

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={handleLayout}
      style={[{ width: width ?? '100%', height, overflow: 'hidden', borderRadius: cornerRadius, backgroundColor: colors.skeleton }, style]}
    >
      {animated && !reducedMotion && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, width: '42%', backgroundColor: colors.skeletonHighlight, opacity: 0.72, borderRadius: cornerRadius }, shimmerStyle]} />}
    </View>
  );
}

export function ProductCardSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flex: 1, padding: 0, overflow: 'hidden', borderRadius: radius.card, backgroundColor: colors.surface, ...shadows.card }, style]}>
      <Skeleton height={132} radius={0} />
      <View style={{ padding: spacing.md, gap: spacing.sm }}>
        <Skeleton width="72%" height={17} />
        <Skeleton width="94%" height={12} />
        <Skeleton width="58%" height={12} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs }}><Skeleton width={72} height={18} /><Skeleton width={40} height={40} radius={radius.input} /></View>
      </View>
    </View>
  );
}

export function ListRowSkeleton({
  withAvatar = true,
  style,
}: {
  withAvatar?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }, style]}>
      {withAvatar && <Skeleton width={componentDimensions.avatarRegular} height={componentDimensions.avatarRegular} radius={radius.round} />}
      <View style={{ flex: 1, gap: spacing.sm }}><Skeleton width="65%" height={15} /><Skeleton width="88%" height={12} /></View>
      <ChevronRight size={17} color={colors.skeleton} />
    </View>
  );
}

export function ImagePlaceholder({
  style,
  icon,
  label,
  iconSize = 28,
}: {
  style?: StyleProp<ViewStyle>;
  icon?: ReactNode;
  label?: string;
  iconSize?: number;
}) {
  return (
    <View accessibilityRole="image" accessibilityLabel={label ?? 'Food image placeholder'} style={[{ alignItems: 'center', justifyContent: 'center', backgroundColor: colors.imagePlaceholder }, style]}>
      {icon ?? <UtensilsCrossed size={iconSize} color={colors.gold} strokeWidth={1.7} />}
    </View>
  );
}

export function Img({ uri, style }: { uri?: string | null; style?: StyleProp<ViewStyle> }) {
  const imageUri = resolveImageUrl(uri);
  const [loading, setLoading] = useState(Boolean(imageUri));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setLoading(Boolean(imageUri));
    setFailed(false);
  }, [imageUri]);

  return (
    <View style={[{ backgroundColor: colors.imagePlaceholder, overflow: 'hidden' }, style]}>
      {(!imageUri || loading || failed) && <ImagePlaceholder style={StyleSheet.absoluteFill} />}
      {imageUri && !failed && <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={animation.normal} cachePolicy="memory-disk" onLoadStart={() => setLoading(true)} onLoadEnd={() => setLoading(false)} onError={() => { setLoading(false); setFailed(true); }} />}
    </View>
  );
}

export const Loading = () => <View accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.primary} /></View>;

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return <View style={{ alignItems: 'center', padding: spacing.sectionLarge, gap: spacing.md }}><AlertCircle size={34} color={colors.error} strokeWidth={1.7} /><Body style={{ textAlign: 'center' }}>{message || 'Something went wrong. Please try again.'}</Body>{onRetry && <Button title="Try again" variant="outline" onPress={onRetry} style={{ paddingHorizontal: spacing.xl }} />}</View>;
}

export function EmptyState({
  title,
  description,
  icon,
  actionTitle,
  onAction,
  style,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  actionTitle?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sectionLarge, paddingVertical: spacing.sectionLarge, gap: spacing.md }, style]}>
      <View style={{ width: 72, height: 72, borderRadius: radius.round, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs }}>{icon ?? <Inbox size={32} color={colors.primary} strokeWidth={1.7} />}</View>
      <H2 style={{ textAlign: 'center' }}>{title}</H2>
      {description && <Body muted style={{ textAlign: 'center' }}>{description}</Body>}
      {actionTitle && onAction && <Button title={actionTitle} onPress={onAction} style={{ alignSelf: 'stretch', marginTop: spacing.xs }} />}
    </View>
  );
}

export const Empty = ({ title, hint, onAction, actionTitle }: { title: string; hint?: string; onAction?: () => void; actionTitle?: string }) =>
  <EmptyState title={title} description={hint} onAction={onAction} actionTitle={actionTitle} />;

export function Badge({ text, tone = 'primary' }: { text: string; tone?: 'primary' | 'success' | 'error' | 'muted' | 'gold' | 'warning' }) {
  const treatment = {
    primary: { foreground: colors.primary, background: colors.primaryTint },
    success: { foreground: colors.success, background: colors.successTint },
    error: { foreground: colors.error, background: colors.errorTint },
    muted: { foreground: colors.muted, background: colors.creamTint },
    gold: { foreground: colors.deep, background: colors.goldTint },
    warning: { foreground: colors.warning, background: colors.warningTint },
  }[tone];
  return <View style={{ backgroundColor: treatment.background, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, alignSelf: 'flex-start' }}><Text style={{ color: treatment.foreground, fontFamily: fonts.semibold, fontSize: 11 }}>{text}</Text></View>;
}

export function Field({
  control,
  name,
  label,
  error,
  secure,
  leftIcon,
  ...rest
}: { control: any; name: string; label: string; error?: string; secure?: boolean; leftIcon?: ReactNode } & Omit<InputProps, 'label' | 'error' | 'leftIcon' | 'value' | 'onChangeText' | 'onBlur'>) {
  const [hidden, setHidden] = useState(Boolean(secure));
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Controller
        control={control}
        name={name}
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            {...rest}
            label={label}
            value={value == null ? '' : String(value)}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry={secure ? hidden : rest.secureTextEntry}
            leftIcon={leftIcon}
            rightAccessory={secure ? <IconButton icon={hidden ? <EyeOff size={19} /> : <Eye size={19} />} label={hidden ? 'Show password' : 'Hide password'} onPress={() => setHidden((valueHidden) => !valueHidden)} size={buttonSizes.compact} style={{ width: 36, height: 36, backgroundColor: 'transparent' }} /> : rest.rightAccessory}
            error={error}
          />
        )}
      />
    </View>
  );
}

export function Toast({
  visible,
  message,
  tone = 'success',
  actionTitle,
  onAction,
  onDismiss,
  duration = 3200,
  style,
}: {
  visible: boolean;
  message: string;
  tone?: 'success' | 'error' | 'neutral';
  actionTitle?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotionPreference();
  useEffect(() => {
    if (!visible || !duration || !onDismiss) return undefined;
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [duration, onDismiss, visible]);
  if (!visible) return null;

  const accent = tone === 'error' ? colors.error : tone === 'success' ? colors.success : colors.deep;
  return (
    <Animated.View entering={reducedMotion ? FadeIn.duration(0) : FadeInDown.duration(animation.normal)} accessibilityRole="alert" style={[{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: Math.max(spacing.lg, insets.bottom + spacing.sm), zIndex: zIndex.toast, minHeight: buttonSizes.regular, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.card, backgroundColor: colors.charcoal, borderWidth: 1, borderColor: colors.border, ...shadows.raised }, style]}>
      <View style={{ width: 28, height: 28, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'neutral' ? colors.goldTint : tone === 'error' ? colors.errorTint : colors.successTint }}>{tone === 'error' ? <AlertCircle size={16} color={accent} strokeWidth={2.3} /> : <Check size={16} color={tone === 'neutral' ? colors.gold : accent} strokeWidth={2.5} />}</View>
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.white }}>{message}</Text>
      {actionTitle && onAction && <Pressable accessibilityRole="button" onPress={onAction} style={{ minHeight: buttonSizes.compact, justifyContent: 'center', paddingHorizontal: spacing.xs }}><Text style={{ color: colors.gold, fontFamily: fonts.semibold, fontSize: 13 }}>{actionTitle}</Text></Pressable>}
      {onDismiss && <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={onDismiss} hitSlop={8} style={{ width: buttonSizes.compact, height: buttonSizes.compact, alignItems: 'center', justifyContent: 'center' }}><X size={18} color={colors.white} /></Pressable>}
    </Animated.View>
  );
}

export const Snackbar = Toast;

export function BottomSheet({
  visible,
  onClose,
  children,
  title,
  accessibilityLabel,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  accessibilityLabel?: string;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close sheet" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={{ maxHeight: '90%', borderTopLeftRadius: radius.panel, borderTopRightRadius: radius.panel, backgroundColor: colors.cream, paddingBottom: Math.max(insets.bottom, spacing.md) }}>
          <View style={{ alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.sm }}><View style={{ width: componentDimensions.bottomSheetHandleWidth, height: componentDimensions.bottomSheetHandleHeight, borderRadius: radius.pill, backgroundColor: colors.border }} /></View>
          {(title || accessibilityLabel) && <View accessibilityLabel={accessibilityLabel} style={{ minHeight: buttonSizes.regular, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.screen, paddingBottom: spacing.sm }}><H2>{title ?? ''}</H2><IconButton icon={<X size={19} />} label="Close sheet" onPress={onClose} /></View>}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.screen, paddingBottom: spacing.xl }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function StickyFooterBar({
  children,
  style,
  contentStyle,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingHorizontal: spacing.screen, paddingTop: spacing.md, paddingBottom: Math.max(spacing.md, insets.bottom) }, style]}>
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

export function LoadingOverlay({ visible = true, message = 'Please wait', transparent = false }: { visible?: boolean; message?: string; transparent?: boolean }) {
  if (!visible) return null;
  return (
      <View accessibilityRole="progressbar" accessibilityLabel={message} style={[StyleSheet.absoluteFill, { zIndex: zIndex.sheet, alignItems: 'center', justifyContent: 'center', backgroundColor: transparent ? 'rgba(0, 0, 0, 0.55)' : colors.cream }]}>
      <View style={{ minWidth: 132, alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...shadows.raised }}><ActivityIndicator size="large" color={colors.primary} /><Body muted>{message}</Body></View>
    </View>
  );
}

export function ScreenTransition({
  children,
  style,
  mode = 'fade',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  mode?: 'fade' | 'slide-up' | 'slide-right';
}) {
  const reducedMotion = useReducedMotionPreference();
  const entering = reducedMotion ? FadeIn.duration(0) : mode === 'slide-up' ? FadeInDown.duration(animation.smooth) : mode === 'slide-right' ? FadeInRight.duration(animation.smooth) : FadeIn.duration(animation.normal);
  return <Animated.View entering={entering} style={style}>{children}</Animated.View>;
}

export const styles = StyleSheet.create({
  inputShell: {
    minHeight: inputSizes.regular,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.input,
  },
  input: {
    flex: 1,
    minHeight: inputSizes.regular - 2,
    paddingVertical: spacing.sm,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
  },
  errorText: {
    marginTop: spacing.xs,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: colors.error,
  },
});
