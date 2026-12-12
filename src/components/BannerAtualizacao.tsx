import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Card, Icon, Text } from '@/components/ui';
import { useAtualizacao } from '@/data/useAtualizacao';
import { t } from '@/i18n';
import { colors, radii, spacing } from '@/theme';

/**
 * Banner quando já há uma versão nova descarregada — no desktop (instalador
 * do Electron) ou no telemóvel (EAS Update). Um clique aplica-a e a app reabre
 * já na versão nova; não há nada para ir buscar à mão.
 */
export function BannerAtualizacao() {
  const { pronta, instalar } = useAtualizacao();
  const [fechado, setFechado] = useState(false);
  const [aInstalar, setAInstalar] = useState(false);
  if (!pronta || fechado) return null;

  return (
    <Card style={{ marginBottom: spacing.md, borderWidth: 1, borderColor: colors.info }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="download-circle-outline" size="lg" color={colors.info} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{t('banner.novaVersao')}</Text>
          <Text variant="secondary" color={colors.textSecondary}>
            {t('banner.jaDescarregada')}
          </Text>
        </View>
        {aInstalar ? null : (
          <Pressable
            onPress={() => setFechado(true)}
            accessibilityRole="button"
            accessibilityLabel={t('banner.dispensar')}
            hitSlop={8}>
            <Icon name="close" size="md" color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      <Pressable
        onPress={() => {
          setAInstalar(true);
          instalar();
        }}
        disabled={aInstalar}
        accessibilityRole="button"
        accessibilityLabel={t('banner.atualizarAgora')}
        accessibilityState={{ disabled: aInstalar }}
        style={({ pressed }) => [
          {
            marginTop: spacing.sm,
            height: 46,
            borderRadius: radii.md,
            backgroundColor: colors.info,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: spacing.xs,
          },
          (pressed || aInstalar) && { opacity: 0.85 },
        ]}>
        <Icon name={aInstalar ? 'progress-download' : 'download'} size="sm" color={colors.onPrimary} />
        <Text variant="button" color={colors.onPrimary} style={{ fontSize: 16 }}>
          {aInstalar ? t('banner.aAtualizar') : t('banner.atualizarAgora')}
        </Text>
      </Pressable>
    </Card>
  );
}
