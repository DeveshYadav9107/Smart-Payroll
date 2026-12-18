import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { CheckCircle, XCircle } from 'phosphor-react-native';
import { extractApiError } from '../../api/authApi';
import { staffApi } from '../../api/staffApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/Input';
import { LoadingView } from '../../components/LoadingView';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS, FONTS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { formatUtcDate } from '../../utils/formatters';
import { triggerLight, triggerSuccess, triggerWarning } from '../../utils/haptics';

const DOC_TYPES = ['ID_PROOF', 'DEGREE', 'EXPERIENCE', 'PAN_CARD', 'BANK_PROOF', 'OTHER'];
const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']);
const MAX_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function StaffDocumentsScreen() {
  const [documents, setDocuments] = useState([]);
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState('ID_PROOF');
  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [openingId, setOpeningId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDocuments = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await staffApi.listDocuments();
      setDocuments(res.data?.documents || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch staff documents.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments(false);
  }, [loadDocuments]);

  const pickPdfOrDoc = async () => {
    setError('');
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/jpeg', 'image/png'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const mime = asset.mimeType || 'application/pdf';
    if (!ALLOWED_TYPES.has(mime)) {
      triggerWarning();
      setError('Unsupported file type. Allowed: PDF, JPG, PNG.');
      return;
    }
    if (asset.size && asset.size > MAX_BYTES) {
      triggerWarning();
      setError('File size must not exceed 5 MB.');
      return;
    }
    setFile({
      uri: asset.uri,
      name: asset.name || 'document.pdf',
      mimeType: mime,
    });
  };

  const pickImage = async () => {
    setError('');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Media library permission is required to pick an image.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      triggerWarning();
      setError('Image size must not exceed 5 MB.');
      return;
    }
    setFile({
      uri: asset.uri,
      name: asset.fileName || 'document.jpg',
      mimeType: asset.mimeType || 'image/jpeg',
    });
  };

  const handleUpload = async () => {
    setError('');
    setNotice('');
    if (title.trim().length < 2) {
      triggerWarning();
      setError('Document title must be at least 2 characters.');
      return;
    }
    if (!file) {
      triggerWarning();
      setError('Please select a PDF, JPG, or PNG file.');
      return;
    }

    setUploading(true);
    try {
      await staffApi.uploadDocument({
        title: title.trim(),
        documentType,
        file,
      });
      triggerSuccess();
      setTitle('');
      setFile(null);
      setNotice('Document uploaded securely to cloud storage.');
      await loadDocuments(false);
    } catch (err) {
      triggerWarning();
      setError(extractApiError(err, 'Document upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleViewDocument = async (doc) => {
    setOpeningId(doc.id);
    setError('');
    try {
      const res = await staffApi.getDocumentDownloadUrl(doc.id);
      const url = res.data?.url;
      if (url) {
        await WebBrowser.openBrowserAsync(url);
      } else {
        setError('Download URL was not returned by server.');
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to open document.'));
    } finally {
      setOpeningId('');
    }
  };

  const handleDelete = (doc) => {
    Alert.alert(
      'Delete Document?',
      `Permanently remove "${doc.title}" from cloud storage?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setError('');
            setNotice('');
            try {
              await staffApi.deleteDocument(doc.id);
              triggerSuccess();
              setNotice('Document deleted.');
              await loadDocuments(false);
            } catch (err) {
              triggerWarning();
              setError(extractApiError(err, 'Failed to delete document.'));
            }
          },
        },
      ]
    );
  };

  if (loading && !refreshing) {
    return <LoadingView message="Loading your documents vault..." />;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDocuments(true)}
          colors={[COLORS.navy]}
        />
      }
    >
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
      {notice ? (
        <View style={styles.successBox}>
          <Text style={styles.successText}>{notice}</Text>
        </View>
      ) : null}

      {/* Upload Card */}
      <Card accentColor={COLORS.gold} style={styles.card}>
        <Text style={styles.cardTitle}>Upload New Document (Max 5 MB)</Text>
        <Input
          label="Document Title *"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. PAN Card / B.Ed Degree"
          style={{ marginTop: 10 }}
        />

        <Text style={styles.label}>Document Type *</Text>
        <View style={styles.chipsWrap}>
          {DOC_TYPES.map((t) => {
            const active = documentType === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => {
                  triggerLight();
                  setDocumentType(t);
                }}
                style={[styles.chip, active ? styles.chipActive : null]}
              >
                <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                  {t.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.pickRow}>
          <Button
            title="Pick PDF/File"
            icon="document-outline"
            variant="outline"
            onPress={pickPdfOrDoc}
            style={{ flex: 1 }}
          />
          <Button
            title="Pick Image"
            icon="image-outline"
            variant="outline"
            onPress={pickImage}
            style={{ flex: 1 }}
          />
        </View>

        {file ? (
          <View style={styles.attachedBox}>
            <CheckCircle size={16} color={COLORS.successText} weight="duotone" />
            <Text style={styles.attachedText} numberOfLines={1}>
              {file.name}
            </Text>
            <TouchableOpacity onPress={() => setFile(null)}>
              <XCircle size={18} color={COLORS.dangerText} weight="duotone" />
            </TouchableOpacity>
          </View>
        ) : null}

        <Button
          title={uploading ? 'Uploading...' : 'Upload to Cloud Storage'}
          icon="cloud-upload-outline"
          iconWeight="duotone"
          variant="navy"
          loading={uploading}
          onPress={handleUpload}
          style={{ marginTop: 12 }}
        />
      </Card>

      {/* Documents List */}
      <Text style={styles.sectionTitle}>MY UPLOADED DOCUMENTS ({documents.length})</Text>
      {documents.length === 0 ? (
        <EmptyState
          icon="folder-open-outline"
          title="No Documents Uploaded"
          subtitle="Upload ID proof, degrees, or bank proof above for secure HR verification."
        />
      ) : (
        <View style={styles.listGap}>
          {documents.map((doc) => (
            <Card key={doc.id} accentColor={COLORS.navy} style={styles.docCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.docTitle}>{doc.title}</Text>
                  <Text style={[styles.docMeta, TYPOGRAPHY.tabular]}>
                    {doc.originalFileName} • {formatBytes(doc.fileSize)} •{' '}
                    {formatUtcDate(doc.createdAt)}
                  </Text>
                </View>
                <StatusBadge label={doc.documentType} tone="gold" />
              </View>

              <View style={styles.docActions}>
                <Button
                  title={openingId === doc.id ? 'Opening...' : 'View Document'}
                  icon="open-outline"
                  variant="outline"
                  loading={openingId === doc.id}
                  onPress={() => handleViewDocument(doc)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Delete"
                  icon="trash-outline"
                  variant="danger"
                  onPress={() => handleDelete(doc)}
                />
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: 28,
    gap: 12,
  },
  errorBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  errorText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  successBox: {
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  successText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
  card: {
    padding: SPACING.md,
  },
  cardTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  label: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.navy,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  chip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  chipText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.goldLight,
  },
  pickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  attachedBox: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.sm,
    padding: 8,
  },
  attachedText: {
    flex: 1,
    fontFamily: FONTS.bodySemi,
    fontSize: 12,
    color: COLORS.successText,
  },
  sectionTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.textMuted,
  },
  listGap: {
    gap: 10,
  },
  docCard: {
    padding: SPACING.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  docTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 14,
    color: COLORS.navy,
  },
  docMeta: {
    marginTop: 3,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  docActions: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
  },
});
