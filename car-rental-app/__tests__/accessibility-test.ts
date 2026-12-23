import { StyleSheet } from 'react-native';

import { styles as picker } from '../src/components/LocationPicker/LocationPicker.styles';
import { styles as dates } from '../src/components/DateRangePicker/DateRangePicker.styles';
import { styles as button } from '../src/components/PrimaryButton/PrimaryButton.styles';
import { styles as booking } from '../src/screens/ActualBookingScreen.styles';
import { styles as filters } from '../src/screens/SearchResultsScreen/components/FilterBar/FilterBar.styles';
import { colors } from '../src/theme';

/** WCAG 2.2 relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('text contrast (WCAG AA, 4.5:1)', () => {
  it.each([
    ['button text', colors.onPrimary, colors.primary],
    ['pressed button text', colors.onPrimary, colors.primaryPressed],
    ['body text', colors.textBody, colors.background],
    ['tab labels', colors.textMuted, colors.surface],
    ['captions and placeholders on grey', colors.textSubtle, colors.background],
    ['captions on white', colors.textSubtle, colors.surface],
    ['orange text on white', colors.primaryText, colors.surface],
    ['orange text on soft orange', colors.primaryText, colors.primarySoft],
  ])('%s', (_name, text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('touch targets (48 dp)', () => {
  it.each([
    ['main button', button.button],
    ['filter chip', filters.chip],
    ['calendar day', dates.dayCell],
    ['close button', picker.closeButton],
    ['back button', booking.backButton],
  ])('%s', (_name, style) => {
    const { height, minHeight } = StyleSheet.flatten(style) as {
      height?: number;
      minHeight?: number;
    };
    expect(height ?? minHeight).toBeGreaterThanOrEqual(48);
  });
});
