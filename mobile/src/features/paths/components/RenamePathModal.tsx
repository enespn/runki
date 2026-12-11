import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Text, View } from 'react-native';

import { Button, TextField } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './RenamePathModal.styles';

type RenamePathModalProps = {
  visible: boolean;
  initialName: string;
  onSubmit: (name: string) => Promise<void>;
  onClose: () => void;
};

export function RenamePathModal({ visible, initialName, onSubmit, onClose }: RenamePathModalProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = name.trim();

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rename route.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.dialog}>
          <Text style={styles.title}>Rename route</Text>
          <TextField value={name} onChangeText={setName} maxLength={80} autoFocus />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Button title="Cancel" variant="secondary" onPress={onClose} style={styles.action} />
            <Button
              title="Save"
              onPress={() => void handleSave()}
              loading={saving}
              disabled={trimmed.length === 0 || trimmed === initialName}
              style={styles.action}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
