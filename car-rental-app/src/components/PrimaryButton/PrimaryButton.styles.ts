/* ___ PrimaryButton styles ___________________________
    Orange 58px high button. Gets a darker orange
    while it is being pressed.
   ____________________________________________________*/

import { StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';

export const styles = StyleSheet.create({
  button: {
    minHeight: 58,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pressed: { backgroundColor: colors.primaryPressed },
  text: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
  },
});
