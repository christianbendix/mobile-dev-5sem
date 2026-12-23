/* ___ LocationPicker component _______________________
    Full-screen sheet for choosing where to search
    from: the user's current location, a Danish
    address (looked up by the phone as you type), or
    one of our rental locations. Typing also filters the rental
    locations locally, fx "arhus", "kbh" or "odense st".
    The parent decides what happens with the choice.
   ____________________________________________________*/

import { Search, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { useAddressSuggestions } from '../../hooks/useAddressSuggestions';
import { useRentalLocations } from '../../hooks/useRentalLocations';
import { colors } from '../../theme';
import type { SearchOrigin } from '../../types/search';
import { matchesRentalLocation, rentalLocationToPlace } from '../../utils/places';
import { styles } from './LocationPicker.styles';
import { iconForPlace, LocationRow } from './LocationRow';

type Props = {
  visible: boolean;
  title: string;
  selected: SearchOrigin | null;
  onSelect: (origin: SearchOrigin) => void;
  onClose: () => void;
};

export function LocationPicker({ visible, title, selected, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');
  const { locations, error, isLoading } = useRentalLocations();
  const addresses = useAddressSuggestions(query);

  const places = useMemo(
    () =>
      locations
        .filter((location) => matchesRentalLocation(location, query))
        .map(rentalLocationToPlace)
        .sort((a, b) => a.label.localeCompare(b.label)),
    [locations, query],
  );

  function close() {
    setQuery('');
    onClose();
  }

  function choose(origin: SearchOrigin) {
    setQuery('');
    onSelect(origin);
  }

  const selectedPlaceId = selected?.kind === 'place' ? selected.place.id : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      {/* a Modal is outside the app's SafeAreaProvider, so it needs its own */}
      <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable
              onPress={close}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={20} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color={colors.textSubtle} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Address, city, station or airport"
              placeholderTextColor={colors.textSubtle}
              autoFocus
              autoCorrect={false}
              returnKeyType="search"
              style={styles.input}
            />
            {query ? (
              <Pressable
                onPress={() => setQuery('')}
                style={styles.clearButton}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <X size={16} color={colors.textSubtle} />
              </Pressable>
            ) : null}
          </View>

          <FlatList
            data={places}
            keyExtractor={(place) => place.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            ListHeaderComponent={
              <View>
                <LocationRow
                  title="Use my current location"
                  icon="current"
                  selected={selected?.kind === 'current'}
                  onPress={() => choose({ kind: 'current' })}
                />
                {addresses.suggestions.length > 0 ? (
                  <Text style={styles.sectionTitle}>Addresses</Text>
                ) : null}
                {addresses.suggestions.map(({ id, label, coordinates }) => (
                  <LocationRow
                    key={id}
                    title={label}
                    icon="pin"
                    selected={selected?.kind === 'address' && selected.label === label}
                    onPress={() => choose({ kind: 'address', label, coordinates })}
                  />
                ))}
                {addresses.error ? (
                  <Text style={[styles.status, styles.addressError]}>{addresses.error}</Text>
                ) : null}
                {places.length > 0 ? (
                  <Text style={styles.sectionTitle}>Our rental locations</Text>
                ) : null}
              </View>
            }
            renderItem={({ item }) => (
              <LocationRow
                title={item.label}
                subtitle={item.subtitle}
                icon={iconForPlace(item.label)}
                selected={selectedPlaceId === item.id}
                onPress={() => choose({ kind: 'place', place: item })}
              />
            )}
            ListFooterComponent={
              <View style={styles.footer}>
                {isLoading ? <Text style={styles.status}>Loading rental locations…</Text> : null}
                {error ? <Text style={styles.status}>{error}</Text> : null}
              </View>
            }
          />
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
