import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Card, Icon, IconBadge, Text } from '@/components/ui';
import { useGado } from '@/data/store';
import type { Exploracao } from '@/data/types';
import { t } from '@/i18n';
import { colors, radii, spacing } from '@/theme';

export function ExploracaoRow({
  exploracao,
  lider,
}: {
  exploracao: Exploracao;
  /**
   * Quem corre esta exploração, quando ela é de uma sociedade.
   *
   * `undefined` é "não se aplica" (uma exploração normal, ou quem está a olhar
   * não é o supervisor) e a linha nem aparece. A string vazia é o caso que o
   * supervisor precisa de ver de relance: exploração criada, líder por
   * convidar, e portanto ninguém que lá possa registar um animal.
   */
  lider?: string;
}) {
  const router = useRouter();
  const { animaisByExploracao, terrenosByExploracao } = useGado();
  const nAnimais = animaisByExploracao(exploracao.id).length;
  const nTerrenos = terrenosByExploracao(exploracao.id).length;

  return (
    <Card
      onPress={() => router.push(`/exploracao/${exploracao.id}`)}
      accessibilityLabel={t('exploracoes.nomeAnimais', { nome: exploracao.nome, n: nAnimais })}
      style={{ marginBottom: spacing.sm }}
      padded={false}>
      <View style={{ padding: spacing.md, gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {exploracao.fotografia ? (
            <Image
              source={{ uri: exploracao.fotografia }}
              style={{ width: 52, height: 52, borderRadius: radii.md }}
              contentFit="cover"
            />
          ) : (
            <IconBadge name="barn" color={colors.primary} background={colors.primaryTint} size={52} iconSize={30} />
          )}
          <View style={{ flex: 1 }}>
            <Text variant="h3" numberOfLines={1}>
              {exploracao.nome}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="map-marker" size={13} color={colors.textMuted} />
              <Text variant="caption" color={colors.textMuted} numberOfLines={1}>
                {exploracao.localizacao ?? t('exploracoes.semLocalizacao')}
              </Text>
            </View>
            {/* Quem a corre. É a pergunta que o supervisor faz ao olhar para
                esta lista, e sem isto ele tinha de abrir uma a uma para saber. */}
            {lider !== undefined ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon
                  name={lider ? 'shield-crown' : 'shield-alert-outline'}
                  size={13}
                  color={lider ? colors.primary : colors.warning}
                />
                <Text
                  variant="caption"
                  color={lider ? colors.textSecondary : colors.warning}
                  numberOfLines={1}>
                  {lider ? t('exploracao.lider', { nome: lider }) : t('exploracao.semLider')}
                </Text>
              </View>
            ) : null}
          </View>
          <Icon name="chevron-right" size="md" color={colors.textMuted} />
        </View>

        {/* `flexWrap` + `minWidth` na marca: sem isto, quando os contadores não
            cabiam, a coluna da marca era espremida até um caractere por linha e
            o código da exploração saía escrito na vertical. Agora, se não
            couber ao lado, passa para a linha de baixo inteira. */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: spacing.lg,
            rowGap: spacing.xs,
            paddingTop: spacing.sm,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}>
          <MiniStat icon="cow" value={nAnimais} label={t('exploracao.animais')} />
          <MiniStat icon="grass" value={nTerrenos} label={t('exploracao.terrenos')} />
          <View style={{ flexGrow: 1, minWidth: 90, alignItems: 'flex-end' }}>
            <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {exploracao.marcaExploracao}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

function MiniStat({ icon, value, label }: { icon: 'cow' | 'grass'; value: number; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 0 }}>
      <Icon name={icon} size="sm" color={colors.primary} />
      <Text variant="bodyStrong">{value}</Text>
      <Text variant="secondary" color={colors.textSecondary} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
