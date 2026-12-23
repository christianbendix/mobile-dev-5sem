/* ___ BookingNotice styles ___________________________
    A dark card floating at the top of the screen, over
    everything else, with a round close button.
   ____________________________________________________*/

import { StyleSheet } from 'react-native';
import { colors, radius, shadows, spacing, typography, TOUCH_SIZE } from '../../theme';

export const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    ...shadows.card,
  },
  text: { flex: 1 },
  title: { ...typography.value, color: colors.surface },
  message: { ...typography.caption, color: colors.inkMuted, marginTop: 2 },
  close: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
