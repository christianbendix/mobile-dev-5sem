/* ___ LocationRow component __________________________
    One row in the LocationPicker: an icon, a title
    and maybe a subtitle. Used for the current
    location, addresses and rental locations, so all
    choices look the same. A check mark shows the
    currently selected one.
   ____________________________________________________*/

import {
  Check,
  LocateFixed,
  MapPin,
  Plane,
  TrainFront,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { colors } from '../../theme';
import { styles } from './LocationRow.styles';

type RowIcon = 'current' | 'pin' | 'airport' | 'station';

type Props = {
  title: string;
  subtitle?: string;
  icon: RowIcon;
  selected: boolean;
  onPress: () => void;
};

const ICONS: Record<RowIcon, LucideIcon> = {
  current: LocateFixed,
  pin: MapPin,
  airport: Plane,
  station: TrainFront,
};

/** Rental locations carry their type in the name, fx "Odense Station". */
export function iconForPlace(label: string): RowIcon {
  if (label.includes('Airport')) return 'airport';
  if (label.includes('Station')) return 'station';
  return 'pin';
}

export function LocationRow({ title, subtitle, icon, selected, onPress }: Props) {
  const Icon = ICONS[icon];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.iconBox}>
        <Icon size={18} color={colors.primary} />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {selected ? <Check size={18} color={colors.primaryText} /> : null}
    </Pressable>
  );
}
