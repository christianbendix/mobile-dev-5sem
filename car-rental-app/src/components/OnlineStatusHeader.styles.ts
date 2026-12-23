/* ___ OnlineStatusHeader styles ______________________
    A small centred label. Quiet when online, a soft
    orange pill when offline so it gets noticed.
   ____________________________________________________*/

import { StyleSheet } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';

export const styles = StyleSheet.create({
  header: { alignItems: 'center', paddingVertical: spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  pillOffline: { backgroundColor: colors.primarySoft },
  dot: {
    width: spacing.sm,
    height: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.iconMuted,
  },
  dotOffline: { backgroundColor: colors.primary },
  label: typography.caption,
  labelOffline: { fontWeight: '600', color: colors.primaryText },
});
