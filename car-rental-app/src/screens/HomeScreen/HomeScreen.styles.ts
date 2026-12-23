/* ___ HomeScreen styles ______________________________
    Layout of the home (search) screen: page padding,
    the header with the big title, and the
    "Book without an account" box under the card.
   ____________________________________________________*/

import { StyleSheet } from 'react-native';
import { colors, radius, spacing, typography, TOUCH_SIZE } from '../../theme';

export const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: 120 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xs,
  },
  headerText: { flexShrink: 1 },
  greeting: { fontSize: 16, fontWeight: '500', color: colors.textSubtle },
  title: { ...typography.display, marginTop: spacing.xs },
  // "Book without an account" under the search card
  promise: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryTint,
  },
  promiseTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  promiseTitle: { flexShrink: 1, fontSize: 18, fontWeight: '700', color: colors.ink },
  promiseText: { ...typography.body, lineHeight: 22 },
  promiseAction: { minHeight: TOUCH_SIZE, justifyContent: 'center' },
  promiseLink: { fontSize: 16, fontWeight: '600', color: colors.primaryText, lineHeight: 22 },
});
