import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, EcraComTeclado, EmptyState, Header, Icon, type IconName, Text, useVisto } from '@/components/ui';
import { MapaLocalizacao } from '@/components/mapa/MapaLocalizacao';
import { SeletorFoto } from '@/components/SeletorFoto';
import { avisar, confirmar } from '@/data/avisos';
import { tiposTerreno, tipoTerrenoMeta } from '@/data/constants';
import { useMembros } from '@/data/membros';
import { useGado } from '@/data/store';
import { mensagemDeErro, useToasts } from '@/data/toasts';
import type { Terreno, TipoTerreno } from '@/data/types';
import { t } from '@/i18n';
import { colors, fontFamily, radii, shadow, sizes, spacing } from '@/theme';

/** Formulário reutilizável para criar/editar terreno de uma exploração. */
export function FormularioTerreno({
  terreno,
  exploracaoId,
}: {
  terreno?: Terreno;
  exploracaoId: string;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addTerreno, updateTerreno, deleteTerreno, exploracaoById, animais } = useGado();
  const { pode } = useMembros();
  const toast = useToasts();
  // O visto no botão de gravar, meio segundo antes de o formulário fechar.
  const visto = useVisto();

  const editar = !!terreno;
  const podeGerir = pode(exploracaoId, 'gerirTerrenos');
  const podeEliminar = podeGerir;
  const [nome, setNome] = useState(terreno?.nome ?? '');
  const [tipo, setTipo] = useState<TipoTerreno>(terreno?.tipo ?? 'Pastagem');
  const [area, setArea] = useState(terreno?.area != null ? String(terreno.area) : '');
  const [descricao, setDescricao] = useState(terreno?.descricao ?? '');
  const [latitude, setLatitude] = useState(terreno?.latitude != null ? String(terreno.latitude) : '');
  const [longitude, setLongitude] = useState(terreno?.longitude != null ? String(terreno.longitude) : '');
  const [foto, setFoto] = useState<string | undefined>(terreno?.fotografia);
  const [manual, setManual] = useState(false);
  const [erroGuardar, setErroGuardar] = useState<string | null>(null);
  const [aGravar, setAGravar] = useState(false);

  const exploracao = exploracaoById(exploracaoId);
  const valido = nome.trim().length > 0;

  function parseNum(s: string): number | undefined {
    const t = s.trim().replace(',', '.');
    if (!t) return undefined;
    const n = Number(t);
    return Number.isFinite(n) ? n : undefined;
  }

  const latNum = parseNum(latitude);
  const lngNum = parseNum(longitude);
  const temCoords = latNum != null && lngNum != null;

  function limparLocalizacao() {
    setLatitude('');
    setLongitude('');
  }

  // Esperar pela gravação antes de sair do ecrã: sem o `await`, uma recusa do
  // servidor (RLS — um veterinário não gere terrenos — ou conflito de versão)
  // ficava numa promessa sem dono e a app voltava atrás como se tivesse
  // gravado. Offline não muda nada: a escrita entra na fila e isto devolve já.
  async function guardar() {
    if (!valido || aGravar) return;
    setErroGuardar(null);
    setAGravar(true);
    const dados = {
      nome: nome.trim(),
      tipo,
      area: parseNum(area),
      descricao: descricao.trim() || undefined,
      latitude: latNum,
      longitude: lngNum,
      fotografia: foto,
    };
    try {
      if (editar && terreno) {
        await updateTerreno(terreno.id, dados);
      } else {
        await addTerreno({ ...dados, exploracaoId });
      }
      await visto.mostrar();
      // O aviso é dado pela raiz da app (ver `toasts.tsx`), por isso sobrevive
      // ao `router.back()` desta linha — este ecrã já não existe quando ele
      // aparece, e é esse o objetivo: confirma-se em cima da lista.
      toast.sucesso(
        editar ? t('formTerreno.guardado') : t('formTerreno.adicionado'),
        `${dados.nome}${exploracao ? ` · ${exploracao.nome}` : ''}`,
      );
      router.back();
    } catch (e) {
      // Duas vias de propósito: o toast chama a atenção de quem já ia a sair, a
      // linha por baixo do botão fica lá para se poder ler com calma.
      const razao = mensagemDeErro(e);
      setErroGuardar(razao);
      toast.erro(editar ? t('formTerreno.semGuardar') : t('formTerreno.semAdicionar'), razao);
      setAGravar(false);
    }
  }

  function confirmarEliminar() {
    if (!terreno) return;
    const executar = async () => {
      try {
        await deleteTerreno(terreno.id);
        toast.sucesso(t('formTerreno.eliminado'), terreno.nome);
        router.back();
      } catch (e) {
        avisar(t('comum.semEliminar'), mensagemDeErro(e));
      }
    };
    // Ao contrário da exploração, apagar um terreno NÃO apaga nada em cascata:
    // os animais e as despesas que lhe estavam imputadas ficam todos, só deixam
    // de apontar para aqui. Vale a pena dizê-lo — o receio de perder o efetivo é
    // o que faz alguém deixar terrenos velhos na lista para sempre.
    const quantos = animais.filter((a) => a.terrenoId === terreno.id).length;
    confirmar(
      t('formTerreno.eliminarTerreno'),
      `${t('formTerreno.vaiEliminar', { nome: terreno.nome })} `
        + (quantos > 0
          ? `${t('formTerreno.ficamSemTerreno', { n: quantos })} `
          : `${t('formTerreno.nenhumSePerde')} `)
        + t('formTerreno.eliminarDetalhe'),
      () => void executar(),
      { rotuloConfirmar: t('comum.eliminar'), destrutivo: true },
    );
  }

  // Os terrenos são de quem gere a exploração. Ao veterinário — que não os
  // gere — os botões que trazem aqui já não aparecem, mas a rota existe: um
  // link guardado, o botão de voltar do navegador ou a barra lateral do
  // computador chegam cá na mesma. Sem isto, ele preenchia o formulário todo e
  // só descobria no Guardar — ou, estando sem rede, nunca: a escrita entrava na
  // fila e era o servidor a deitá-la fora muito depois, sem ninguém a ver.
  if (!podeGerir) {
    return (
      <EcraComTeclado>
        <Header title={editar ? t('formTerreno.editar') : t('terrenos.novo')} />
        <EmptyState
          icon="lock-outline"
          title={t('formTerreno.semPermissaoTitulo')}
          message={
            editar
              ? t('formTerreno.semPermissaoEditar')
              : t('formTerreno.semPermissaoNovo')
          }
        />
      </EcraComTeclado>
    );
  }

  return (
    <EcraComTeclado>
      <Header title={editar ? t('formTerreno.editar') : t('terrenos.novo')} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.huge * 2 }}>
        <Text variant="secondary" color={colors.textSecondary} style={{ marginBottom: spacing.md }}>
          {t('formTerreno.exploracaoE', { nome: exploracao?.nome ?? t('ficha.semExploracao') })}
        </Text>

        <SeletorFoto
          foto={foto}
          onMudar={setFoto}
          icone={tipoTerrenoMeta[tipo].icon}
          assunto={t('formTerreno.assuntoFoto')}
          forma="cartao"
        />

        <Field label={t('formAnimal.nome')} obrigatorio>
          <TextField
            value={nome}
            onChangeText={setNome}
            placeholder={t('formTerreno.exNome')}
            icon="map-marker"
            autoCapitalize="words"
          />
        </Field>

        <Field label={t('formTerreno.tipo')} obrigatorio>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {tiposTerreno.map((t) => (
              <Chip
                key={t}
                label={t}
                icon={tipoTerrenoMeta[t].icon}
                selected={tipo === t}
                onPress={() => setTipo(t)}
              />
            ))}
          </View>
        </Field>

        <Field label={t('formTerreno.area')} opcional>
          <TextField
            value={area}
            onChangeText={setArea}
            placeholder={t('formTerreno.exArea')}
            icon="ruler-square"
            keyboardType="decimal-pad"
          />
        </Field>

        <Field label={t('formTerreno.descricao')} opcional>
          <TextField
            value={descricao}
            onChangeText={setDescricao}
            placeholder={t('formTerreno.exDescricao')}
            icon="note-text-outline"
            multiline
          />
        </Field>

        <Text variant="label" style={{ marginTop: spacing.sm, marginBottom: spacing.xs }}>
          {t('formTerreno.localizacaoNoMapa')}{' '}
          <Text variant="caption" color={colors.textMuted}>{t('formTerreno.opcionalMapa')}</Text>
        </Text>
        <MapaLocalizacao
          latitude={latNum}
          longitude={lngNum}
          selecionavel
          altura={320}
          onEscolher={(lat, lng) => {
            setLatitude(lat.toFixed(6));
            setLongitude(lng.toFixed(6));
          }}
        />

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            marginTop: spacing.xs,
          }}>
          <Icon name={temCoords ? 'map-marker-check' : 'map-marker-question'} size="sm" color={temCoords ? colors.primary : colors.textMuted} />
          <Text variant="secondary" color={colors.textSecondary} style={{ flex: 1 }}>
            {temCoords
              ? t('formTerreno.marcadoEm', { lat: latNum!.toFixed(5), lng: lngNum!.toFixed(5) })
              : t('formTerreno.toqueNoMapa')}
          </Text>
          {temCoords ? (
            <Pressable onPress={limparLocalizacao} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('formTerreno.limparLocalizacao')}>
              <Text variant="bodyStrong" color={colors.danger}>Limpar</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setManual((m) => !m)}
          hitSlop={6}
          accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm }}>
          <Icon name={manual ? 'chevron-up' : 'chevron-down'} size="sm" color={colors.textSecondary} />
          <Text variant="secondary" color={colors.textSecondary}>{t('formTerreno.coordenadasManual')}</Text>
        </Pressable>

        {manual ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color={colors.textMuted} style={{ marginBottom: 4 }}>Latitude</Text>
              <TextField
                value={latitude}
                onChangeText={setLatitude}
                placeholder="39.92"
                icon="latitude"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="caption" color={colors.textMuted} style={{ marginBottom: 4 }}>Longitude</Text>
              <TextField
                value={longitude}
                onChangeText={setLongitude}
                placeholder="-7.24"
                icon="longitude"
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        ) : null}

        {editar && podeEliminar ? (
          <Button
            label={t('formTerreno.eliminarTerreno')}
            icon="trash-can-outline"
            variant="danger"
            onPress={confirmarEliminar}
            style={{ marginTop: spacing.xl }}
          />
        ) : null}
      </ScrollView>

      <View
        style={[
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: insets.bottom + spacing.sm,
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          },
          shadow.lg,
        ]}>
        {erroGuardar ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs,
              marginBottom: spacing.sm,
            }}>
            <Icon name="alert-circle-outline" size="sm" color={colors.danger} />
            <Text variant="secondary" color={colors.danger} style={{ flex: 1 }}>
              {erroGuardar}
            </Text>
          </View>
        ) : null}
        <Button
          label={editar ? t('formAnimal.guardarAlteracoes') : t('formTerreno.criar')}
          concluido={visto.concluido}
          icon="check"
          onPress={guardar}
          disabled={!valido || aGravar}
          loading={aGravar}
        />
      </View>
    </EcraComTeclado>
  );
}

function Field({
  label,
  obrigatorio,
  opcional,
  children,
}: {
  label: string;
  obrigatorio?: boolean;
  opcional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.xs }}>
        <Text variant="label">{label}</Text>
        {obrigatorio ? <Text variant="label" color={colors.danger}>*</Text> : null}
        {opcional ? (
          <Text variant="caption" color={colors.textMuted}>opcional</Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function TextField({
  value,
  onChangeText,
  placeholder,
  icon,
  autoCapitalize,
  keyboardType,
  multiline,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  icon: IconName;
  autoCapitalize?: 'none' | 'characters' | 'words' | 'sentences';
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad';
  multiline?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: multiline ? 'flex-start' : 'center',
        gap: spacing.xs,
        minHeight: sizes.input,
        borderRadius: radii.md,
        borderWidth: 1.5,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        paddingVertical: multiline ? spacing.sm : 0,
      }}>
      <Icon name={icon} size="md" color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        multiline={multiline}
        style={{
          flex: 1,
          fontFamily: fontFamily.medium,
          fontSize: 17,
          color: colors.text,
          minHeight: multiline ? 56 : undefined,
          textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
    </View>
  );
}
