import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { COLORS, FONT, PALETTE, RADIUS, SPACING } from '../utils/theme';

const normalizeOptions = (options = []) =>
  options.map((option) => ({
    value: option.value ?? option,
    label: option.label ?? option,
  }));

export const Card = ({ children, style, brutal = false }) => (
  <View style={[styles.cardShell, brutal && styles.brutalShell, style]}>
    <View style={[styles.cardShadow, brutal && styles.cardShadowBrutal]} />
    <View style={[styles.card, brutal && styles.brutalCard]}>{children}</View>
  </View>
);

export const ScreenHeader = ({ title, subtitle, eyebrow }) => {
  const { width } = useWindowDimensions();
  const wide = width >= 860;

  return (
    <View style={[styles.headerBlock, wide && styles.headerBlockWide]}>
      <View style={styles.headerAccent} />
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={[styles.headerTitle, wide && styles.headerTitleWide]}>{title}</Text>
        {subtitle ? <Text style={[styles.headerSub, wide && styles.headerSubWide]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
};

export const HeroBanner = ({ role = 'default', title, subtitle, badge, rightText }) => {
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const col = COLORS[role] || COLORS.default;

  return (
    <View style={styles.heroShell}>
      <View style={[styles.hero, { borderColor: `${col.primary}40` }]}>
        <View style={[styles.heroGlow, { backgroundColor: `${col.primary}30` }]} />
        <View style={[styles.heroBand, { backgroundColor: col.primary }]} />
        <View style={styles.heroWire} />
        <View style={[styles.heroRow, !wide && styles.heroRowStack]}>
          <View style={{ flex: 1 }}>
            {badge ? <Text style={[styles.heroBadge, { color: col.primary }]}>{badge}</Text> : null}
            <Text style={[styles.heroTitle, wide && styles.heroTitleWide]}>{title}</Text>
            {subtitle ? <Text style={[styles.heroSub, wide && styles.heroSubWide]}>{subtitle}</Text> : null}
          </View>
          {rightText ? (
            <View style={[styles.heroMetric, { borderColor: `${col.primary}55` }, !wide && styles.heroMetricStack]}>
              <Text style={[styles.heroMetricValue, { color: col.primary }]}>{rightText}</Text>
              <Text style={styles.heroMetricLabel}>Active</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};

export const Input = ({
  label,
  value,
  onChangeText,
  placeholder = '',
  secureTextEntry = false,
  editable = true,
  multiline = false,
  keyboardType = 'default',
}) => {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.inputWrap}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#7D96B2"
        secureTextEntry={secureTextEntry}
        editable={editable}
        multiline={multiline}
        keyboardType={keyboardType}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          focused && editable && styles.inputFocused,
          multiline && { minHeight: 108, textAlignVertical: 'top' },
          !editable && styles.inputDisabled,
        ]}
      />
    </View>
  );
};

export const DropdownSelect = ({
  label,
  value,
  options = [],
  placeholder = 'Select an option',
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const normalized = normalizeOptions(options);
  const selected = normalized.find((item) => item.value === value);

  return (
    <View style={styles.inputWrap}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <Pressable style={styles.dropdownTrigger} onPress={() => setOpen((current) => !current)}>
        <Text style={[styles.dropdownValue, !selected && styles.dropdownPlaceholder]}>
          {selected?.label || placeholder}
        </Text>
        <Text style={styles.dropdownChevron}>{open ? '^^' : 'vv'}</Text>
      </Pressable>
      {open ? (
        <View style={styles.dropdownMenu}>
          {normalized.map((item) => {
            const active = item.value === value;
            return (
              <Pressable
                key={item.value}
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                style={[styles.dropdownItem, active && styles.dropdownItemActive]}
              >
                <Text style={[styles.dropdownItemText, active && styles.dropdownItemTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

export const Btn = ({
  label,
  onPress,
  color = PALETTE.teal,
  small = false,
  outline = false,
  loading = false,
  disabled = false,
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled || loading}
    style={({ pressed }) => [styles.btnWrap, small && styles.btnWrapSmall, pressed && !disabled && !loading && styles.btnWrapPressed]}
  >
    <View
      style={[
        styles.btn,
        small && styles.btnSmall,
        outline
          ? {
              backgroundColor: 'rgba(255,255,255,0.02)',
              borderColor: disabled ? PALETTE.line : color,
            }
          : {
              backgroundColor: disabled ? '#4D617D' : color,
              borderColor: 'transparent',
            },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={outline ? color : '#06111F'} size="small" />
      ) : (
        <Text style={[styles.btnText, outline && { color }, !outline && { color: '#06111F' }, small && { fontSize: 13 }]}>
          {label}
        </Text>
      )}
    </View>
  </Pressable>
);

export const Badge = ({ label, color = PALETTE.ink, bg = PALETTE.mist }) => (
  <View style={[styles.badge, { backgroundColor: bg, borderColor: `${color}33` }]}>
    <Text style={[styles.badgeText, { color }]}>{label}</Text>
  </View>
);

export const StatCard = ({ label, value, icon, role = 'default', helper }) => {
  const col = COLORS[role] || COLORS.default;
  return (
    <View style={[styles.statCard, { borderColor: `${col.primary}35` }]}>
      <View style={[styles.statLine, { backgroundColor: `${col.primary}25` }]} />
      <View style={[styles.statIconBox, { backgroundColor: `${col.primary}22` }]}>
        <Text style={[styles.statIcon, { color: col.primary }]}>{icon}</Text>
      </View>
      <Text style={[styles.statValue, { color: PALETTE.ink }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: PALETTE.inkSoft }]}>{label}</Text>
      {helper ? <Text style={styles.statHelper}>{helper}</Text> : null}
    </View>
  );
};

export const StarRating = ({ value = 0, onChange }) => (
  <View style={styles.starRow}>
    {[1, 2, 3, 4, 5].map((star) => (
      <Pressable key={star} onPress={() => onChange && onChange(star)} disabled={!onChange} style={styles.starWrap}>
        <View style={[styles.starDisk, star <= value && styles.starDiskActive]}>
          <Text style={[styles.star, star <= value && styles.starActive]}>*</Text>
        </View>
      </Pressable>
    ))}
  </View>
);

export const ProgressBar = ({ value, color = PALETTE.teal, label }) => (
  <View style={{ marginBottom: 10 }}>
    {label ? (
      <View style={styles.progressHeader}>
        <Text style={styles.progressLabel}>{label}</Text>
        <Text style={[styles.progressLabel, styles.progressStrong]}>{value}%</Text>
      </View>
    ) : null}
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${value}%`, backgroundColor: color }]} />
    </View>
  </View>
);

export const NotifItem = ({ title, subtitle, icon = '!' }) => (
  <View style={styles.notifItem}>
    <View style={styles.notifIcon}>
      <Text style={styles.notifIconText}>{icon}</Text>
    </View>
    <View style={styles.notifCopy}>
      <Text style={styles.notifTitle}>{title}</Text>
      <Text style={styles.notifSub}>{subtitle}</Text>
    </View>
  </View>
);

export const OptionChips = ({ options, value, onChange }) => {
  const normalized = normalizeOptions(options);

  return (
    <View style={styles.optionWrap}>
      {normalized.map((item) => {
        const active = item.value === value;
        return (
          <Pressable key={item.value} onPress={() => onChange(item.value)} style={styles.optionChipWrap}>
            <View style={[styles.optionChip, active && styles.optionChipActive]}>
              <Text style={[styles.optionText, active && styles.optionTextActive]}>{item.label}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  cardShell: {
    position: 'relative',
    marginBottom: 16,
  },
  brutalShell: {
    transform: [{ rotate: '-0.8deg' }],
  },
  cardShadow: {
    position: 'absolute',
    left: 6,
    right: -2,
    top: 10,
    bottom: -2,
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: RADIUS.lg,
  },
  cardShadowBrutal: {
    right: -8,
    left: 10,
  },
  card: {
    backgroundColor: PALETTE.panel,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1.2,
    borderColor: PALETTE.line,
    overflow: 'hidden',
  },
  brutalCard: {
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 14,
  },
  headerBlock: {
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerBlockWide: {
    alignItems: 'center',
  },
  headerAccent: {
    width: 6,
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: PALETTE.teal,
    marginTop: 4,
  },
  eyebrow: {
    fontSize: FONT.xs,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: PALETTE.aqua,
    fontWeight: '900',
    marginBottom: 6,
  },
  headerTitle: {
    fontSize: FONT.xl,
    fontWeight: '900',
    color: PALETTE.ink,
    lineHeight: 28,
  },
  headerTitleWide: {
    fontSize: 28,
    lineHeight: 32,
  },
  headerSub: {
    fontSize: FONT.sm,
    color: PALETTE.slate,
    marginTop: 5,
    lineHeight: 19,
    maxWidth: 720,
  },
  headerSubWide: {
    fontSize: 14,
    lineHeight: 21,
  },
  heroShell: {
    marginBottom: 20,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: 10,
  },
  hero: {
    borderRadius: RADIUS.xl,
    padding: 22,
    overflow: 'hidden',
    borderWidth: 1.2,
    minHeight: 186,
    backgroundColor: PALETTE.panel,
  },
  heroGlow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 999,
    right: -70,
    top: -80,
  },
  heroBand: {
    position: 'absolute',
    width: 190,
    height: 260,
    right: 28,
    top: -44,
    borderRadius: 40,
    opacity: 0.35,
    transform: [{ rotate: '18deg' }],
  },
  heroWire: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 66,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderTopWidth: 1,
    borderTopColor: PALETTE.line,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  heroRowStack: {
    flexDirection: 'column',
  },
  heroBadge: {
    fontWeight: '900',
    fontSize: FONT.xs,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  heroTitle: {
    color: PALETTE.ink,
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
    maxWidth: '96%',
  },
  heroTitleWide: {
    fontSize: 36,
    lineHeight: 40,
    maxWidth: '82%',
  },
  heroSub: {
    color: PALETTE.slate,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    maxWidth: '96%',
  },
  heroSubWide: {
    fontSize: 14,
    lineHeight: 22,
    maxWidth: '78%',
  },
  heroMetric: {
    minWidth: 94,
    paddingHorizontal: 14,
    paddingVertical: 18,
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 1.2,
    backgroundColor: 'rgba(7,20,39,0.66)',
    marginTop: 2,
  },
  heroMetricStack: {
    alignSelf: 'flex-start',
  },
  heroMetricValue: {
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 24,
  },
  heroMetricLabel: {
    marginTop: 4,
    fontSize: 11,
    color: PALETTE.slate,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  inputWrap: { marginBottom: 12 },
  inputLabel: {
    fontSize: FONT.xs,
    fontWeight: '900',
    color: PALETTE.aqua,
    letterSpacing: 0.8,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    borderBottomWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    borderRadius: 12,
    paddingHorizontal: 0,
    paddingVertical: 14,
    fontSize: FONT.base,
    color: PALETTE.ink,
    backgroundColor: 'transparent',
  },
  inputFocused: {
    borderColor: PALETTE.teal,
  },
  inputDisabled: {
    borderColor: PALETTE.line,
    color: PALETTE.slate,
  },
  dropdownTrigger: {
    minHeight: 52,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,255,255,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: 12,
  },
  dropdownValue: {
    flex: 1,
    color: PALETTE.ink,
    fontSize: FONT.base,
    lineHeight: 20,
  },
  dropdownPlaceholder: {
    color: '#7D96B2',
  },
  dropdownChevron: {
    color: PALETTE.aqua,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  dropdownMenu: {
    marginTop: 10,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: PALETTE.line,
    backgroundColor: PALETTE.panelSoft,
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.line,
  },
  dropdownItemActive: {
    backgroundColor: 'rgba(31,200,180,0.15)',
  },
  dropdownItemText: {
    color: PALETTE.inkSoft,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  dropdownItemTextActive: {
    color: PALETTE.ice,
  },
  btnWrap: {
    marginTop: 2,
    marginBottom: 2,
    alignSelf: 'stretch',
  },
  btnWrapSmall: {
    alignSelf: 'flex-start',
  },
  btnWrapPressed: {
    transform: [{ translateY: 1 }],
  },
  btn: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
  },
  btnSmall: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  btnText: { fontWeight: '900', fontSize: 15, letterSpacing: 0.3 },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  badgeText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.3 },
  statCard: {
    flex: 1,
    borderRadius: 24,
    padding: 16,
    minHeight: 142,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: PALETTE.panelSoft,
  },
  statLine: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 999,
    right: -40,
    top: -24,
  },
  statIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  statIcon: { fontSize: 14, fontWeight: '900' },
  statValue: { fontSize: FONT.xl, fontWeight: '900' },
  statLabel: { fontSize: 12, marginTop: 4, opacity: 0.9, fontWeight: '800' },
  statHelper: { fontSize: 11, marginTop: 8, color: PALETTE.slate, lineHeight: 16 },
  starRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  starWrap: { paddingVertical: 2 },
  starDisk: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.panelRaised,
  },
  starDiskActive: {
    backgroundColor: 'rgba(255,201,74,0.2)',
  },
  star: { fontSize: 20, fontWeight: '900', color: '#738AA4' },
  starActive: { color: PALETTE.amber },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  progressLabel: { fontSize: 13, color: PALETTE.slate, fontWeight: '800' },
  progressStrong: { fontWeight: '900' },
  progressTrack: {
    backgroundColor: PALETTE.panelRaised,
    height: 12,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 999 },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.line,
  },
  notifIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: PALETTE.panelRaised,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: PALETTE.line,
  },
  notifIconText: { fontWeight: '900', color: PALETTE.teal },
  notifCopy: { flex: 1, marginLeft: 12 },
  notifTitle: { fontSize: 13, fontWeight: '900', color: PALETTE.ink },
  notifSub: { fontSize: 12, color: PALETTE.slate, marginTop: 2, lineHeight: 18 },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  optionChipWrap: {
    borderRadius: 18,
  },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: PALETTE.line,
    borderRadius: 18,
    backgroundColor: PALETTE.panelSoft,
  },
  optionChipActive: {
    backgroundColor: 'rgba(31,200,180,0.16)',
    borderColor: 'rgba(31,200,180,0.5)',
  },
  optionText: {
    color: PALETTE.inkSoft,
    fontSize: 13,
    fontWeight: '800',
  },
  optionTextActive: {
    color: PALETTE.ice,
  },
});
