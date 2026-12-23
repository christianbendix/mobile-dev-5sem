/* ___ SearchResultsScreen styles _____________________
    Grey page with a top bar (round back button and a
    white pill summing up the search), the filter
    chips under it, then the list of result cards.
   ____________________________________________________*/

import { StyleSheet } from 'react-native';
import { TAB_BAR_SPACE } from '../../navigation/TabBar/TabBar.styles';
import { colors, radius, shadows, spacing, typography, TOUCH_SIZE } from '../../theme';

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },

  top: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backButton: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  summary: {
    flex: 1,
    minWidth: 0,
    minHeight: TOUCH_SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xl,
    ...shadows.subtle,
  },
  summaryTitle: { fontSize: 16, fontWeight: '600', color: colors.ink },
  summarySubtitle: typography.caption,

  // room for the floating tab bar
  list: { paddingHorizontal: spacing.lg, paddingTop: 2, paddingBottom: TAB_BAR_SPACE },
  separator: { height: spacing.md },

  listHeader: { paddingHorizontal: spacing.xs, paddingBottom: spacing.md },
  // the sort button is tall to tap; the negative margin keeps the text rows close
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: -spacing.sm,
  },
  count: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: colors.ink },
  sortButton: { minHeight: TOUCH_SIZE, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sortText: { fontSize: 15, color: colors.textMuted },
  note: { ...typography.caption, marginTop: spacing.xs },
  error: { ...typography.caption, color: colors.primaryText, fontWeight: '600', marginTop: 6 },

  // Shown when the search came back empty
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    paddingVertical: 28,
    paddingHorizontal: spacing.xxl,
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.ink },
  clearButton: {
    minHeight: TOUCH_SIZE,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryTint,
    justifyContent: 'center',
  },
  clearText: { fontSize: 16, fontWeight: '600', color: colors.primaryText },
  footer: { alignItems: 'center', marginTop: spacing.lg },
  loading: { ...typography.body, paddingHorizontal: spacing.xs },
});
