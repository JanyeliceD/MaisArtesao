<template>
  <div>
    <Navbar />

    <v-container class="page-container py-8">
      <!-- Cabeçalho -->
      <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
        <div>
          <p class="text-overline text-primary font-weight-bold mb-1">
            PAINEL DE CONTROLE ADMINISTRATIVO
          </p>
          <h1 class="text-h4 font-weight-bold">
            Dashboard &amp; Gestão de Usuários
          </h1>
          <p class="text-medium-emphasis mt-1">
            Indicadores de comissão, faturamento, artesãos e contas do sistema
          </p>
        </div>

        <div class="d-flex flex-wrap align-center ga-2">
          <v-btn
            color="error"
            prepend-icon="mdi-file-pdf-box"
            :loading="gerandoPdf"
            @click="exportarPdf"
          >
            Relatório PDF
          </v-btn>

          <v-btn
            color="primary"
            prepend-icon="mdi-refresh"
            variant="tonal"
            :loading="carregando"
            @click="carregarDadosDashboard"
          >
            Atualizar dados
          </v-btn>
        </div>
      </div>

      <!-- Filtros -->
      <v-card rounded="lg" variant="outlined" class="pa-4 mb-6">
        <v-row align="center" density="compact">
          <v-col cols="12" sm="6" md="4">
            <v-text-field
              v-model="busca"
              label="Buscar por nome ou e-mail"
              prepend-inner-icon="mdi-magnify"
              density="compact"
              variant="outlined"
              clearable
              hide-details
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="filtroTipo"
              :items="opcoesTipo"
              item-title="label"
              item-value="value"
              label="Perfil"
              density="compact"
              variant="outlined"
              hide-details
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="periodoSelecionado"
              :items="opcoesPeriodo"
              item-title="label"
              item-value="value"
              label="Período do relatório"
              prepend-inner-icon="mdi-calendar-range"
              density="compact"
              variant="outlined"
              hide-details
              @update:model-value="carregarDadosDashboard"
            />
          </v-col>

          <v-col cols="12" sm="6" md="2" class="d-flex justify-end">
            <v-btn
              variant="text"
              color="secondary"
              prepend-icon="mdi-filter-off"
              @click="limparFiltros"
            >
              Limpar
            </v-btn>
          </v-col>
        </v-row>

        <div class="d-flex flex-wrap align-center justify-space-between ga-2 mt-3 pt-3 border-t text-caption text-medium-emphasis">
          <span>{{ descricaoIntervalo }}</span>
          <span v-if="intervaloDatas.dataInicio || intervaloDatas.dataFim">
            Filtro: {{ intervaloDatas.dataInicio || 'início' }} até {{ intervaloDatas.dataFim || 'hoje' }}
          </span>
        </div>
      </v-card>

      <!-- Erro -->
      <v-alert
        v-if="erro"
        type="error"
        variant="tonal"
        closable
        class="mb-6"
        @click:close="erro = ''"
      >
        {{ erro }}
      </v-alert>

      <!-- KPIs Principais -->
      <v-row class="mb-6">
        <v-col cols="12" sm="6" lg="3">
          <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
            <div class="d-flex align-center justify-space-between">
              <span class="text-medium-emphasis text-body-2 font-weight-medium">
                Comissão / Lucro Retido
              </span>
              <v-icon color="success" icon="mdi-trending-up" />
            </div>
            <div class="text-h5 font-weight-bold text-success mt-2">
              {{ formatarMoeda(resumoApi.comissaoTotal) }}
            </div>
            <div class="text-caption text-medium-emphasis mt-1">
              Faturamento bruto: {{ formatarMoeda(resumoApi.faturamentoBruto) }}
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" sm="6" lg="3">
          <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
            <div class="d-flex align-center justify-space-between">
              <span class="text-medium-emphasis text-body-2 font-weight-medium">
                Vendas Concluídas
              </span>
              <v-icon color="primary" icon="mdi-cart-check" />
            </div>
            <div class="text-h5 font-weight-bold mt-2">
              {{ resumoApi.quantidadeVendas }}
            </div>
            <div class="text-caption text-medium-emphasis mt-1">
              {{ totalPecasVendidas }} peça(s) vendida(s)
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" sm="6" lg="3">
          <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
            <div class="d-flex align-center justify-space-between">
              <span class="text-medium-emphasis text-body-2 font-weight-medium">
                Artesãos Cadastrados
              </span>
              <v-icon color="warning" icon="mdi-palette" />
            </div>
            <div class="text-h5 font-weight-bold mt-2">
              {{ contagemPorTipo.ARTESAO }}
            </div>
            <div class="text-caption text-medium-emphasis mt-1">
              Repasse aos artesãos: {{ formatarMoeda(resumoApi.repasseTotal) }}
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" sm="6" lg="3">
          <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
            <div class="d-flex align-center justify-space-between">
              <span class="text-medium-emphasis text-body-2 font-weight-medium">
                Estoque (Entradas / Saídas)
              </span>
              <v-icon color="info" icon="mdi-package-variant" />
            </div>
            <div class="text-h5 font-weight-bold mt-2">
              +{{ resumoApi.totalEntradas }} / -{{ resumoApi.totalSaidas }}
            </div>
            <div class="text-caption text-medium-emphasis mt-1">
              {{ resumoApi.quantidadeMovimentacoes }} movimentação(ões) no período
            </div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Gráficos -->
      <v-row class="mb-6">
        <!-- Gráfico de Barras -->
        <v-col cols="12" lg="8">
          <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
            <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-4">
              <div>
                <h2 class="text-subtitle-1 font-weight-bold">
                  Evolução Financeira por Data
                </h2>
                <p class="text-caption text-medium-emphasis">
                  Vendas concluídas no período selecionado
                </p>
              </div>

              <v-btn-toggle
                v-model="modoGraficoBarra"
                mandatory
                density="compact"
                color="primary"
                variant="outlined"
              >
                <v-btn value="comissao" size="small">Comissão</v-btn>
                <v-btn value="faturamento" size="small">Faturamento</v-btn>
                <v-btn value="vendas" size="small">Vendas</v-btn>
              </v-btn-toggle>
            </div>

            <div
              v-if="serieTemporal.length === 0"
              class="py-12 text-center text-medium-emphasis"
            >
              Nenhuma venda concluída encontrada no período selecionado.
            </div>

            <div v-else class="chart-bars-wrapper pt-4">
              <div
                v-for="ponto in serieTemporal"
                :key="ponto.rotulo"
                class="chart-bar-col"
              >
                <div class="text-caption font-weight-medium mb-1 text-no-wrap">
                  {{ formatarValorBarra(ponto) }}
                </div>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :style="{
                      height: `${calcularAlturaBarra(
                        obterValorBarra(ponto),
                        maxValorBarra,
                      )}%`,
                    }"
                  />
                </div>
                <div class="text-caption text-medium-emphasis mt-2 text-truncate">
                  {{ ponto.rotulo }}
                </div>
              </div>
            </div>
          </v-card>
        </v-col>

        <!-- Gráfico de Rosca: Perfis de Usuário -->
        <v-col cols="12" lg="4">
          <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
            <h2 class="text-subtitle-1 font-weight-bold mb-1">
              Distribuição de Contas
            </h2>
            <p class="text-caption text-medium-emphasis mb-4">
              Artesãos, clientes e administradores
            </p>

            <div class="d-flex flex-column align-center">
              <svg viewBox="0 0 160 160" width="148" height="148">
                <circle
                  cx="80"
                  cy="80"
                  r="58"
                  fill="transparent"
                  stroke="#e0e0e0"
                  stroke-width="20"
                />
                <circle
                  v-for="fatia in fatiasDonut"
                  :key="fatia.tipo"
                  cx="80"
                  cy="80"
                  r="58"
                  fill="transparent"
                  :stroke="fatia.cor"
                  stroke-width="20"
                  :stroke-dasharray="fatia.dasharray"
                  :stroke-dashoffset="fatia.dashoffset"
                  transform="rotate(-90 80 80)"
                />
                <text x="80" y="76" text-anchor="middle" class="donut-total">
                  {{ usuariosFiltrados.length }}
                </text>
                <text x="80" y="94" text-anchor="middle" class="donut-label">
                  contas
                </text>
              </svg>

              <div class="w-100 mt-4">
                <div
                  v-for="item in resumoPerfis"
                  :key="item.tipo"
                  class="d-flex align-center justify-space-between py-1"
                >
                  <div class="d-flex align-center ga-2">
                    <span
                      class="legend-dot"
                      :style="{ backgroundColor: item.corHex }"
                    />
                    <span class="text-body-2">{{ item.label }}</span>
                  </div>
                  <span class="text-body-2 font-weight-bold">
                    {{ contagemPorTipo[item.tipo] }}
                  </span>
                </div>
              </div>
            </div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Resumo por Artesão + Tabela de Usuários -->
      <v-row>
        <v-col cols="12" lg="5">
          <v-card rounded="lg" variant="outlined" class="pa-4 h-100">
            <div class="d-flex align-center justify-space-between mb-3">
              <div>
                <h2 class="text-subtitle-1 font-weight-bold">
                  Resumo por Artesão
                </h2>
                <p class="text-caption text-medium-emphasis">
                  Faturamento, comissão e peças no período
                </p>
              </div>
              <v-icon color="warning" icon="mdi-trophy-outline" />
            </div>

            <v-list
              v-if="artesoesOrdenados.length > 0"
              density="compact"
              class="pa-0"
            >
              <v-list-item
                v-for="(artesao, idx) in artesoesOrdenados"
                :key="artesao.idArtesao"
                class="px-0"
              >
                <template #prepend>
                  <v-avatar size="28" color="warning" variant="tonal" class="mr-3">
                    <span class="text-caption font-weight-bold">{{ idx + 1 }}</span>
                  </v-avatar>
                </template>

                <v-list-item-title class="font-weight-medium">
                  {{ artesao.nomeArtesao }}
                </v-list-item-title>
                <v-list-item-subtitle>
                  {{ artesao.especialidade }} · {{ artesao.qtdVendas }} venda(s) ·
                  {{ artesao.qtdPecasVendidas }} peça(s)
                </v-list-item-subtitle>

                <template #append>
                  <div class="text-right">
                    <div class="text-body-2 font-weight-bold text-success">
                      {{ formatarMoeda(artesao.faturamento) }}
                    </div>
                    <div class="text-caption text-medium-emphasis">
                      Comissão: {{ formatarMoeda(artesao.comissao) }}
                    </div>
                  </div>
                </template>
              </v-list-item>
            </v-list>

            <div
              v-else
              class="py-8 text-center text-body-2 text-medium-emphasis"
            >
              Nenhuma venda por artesão no período selecionado.
            </div>
          </v-card>
        </v-col>

        <v-col cols="12" lg="7">
          <v-card rounded="lg" variant="outlined" class="h-100">
            <div class="pa-4 pb-2">
              <h2 class="text-subtitle-1 font-weight-bold">
                Contas Cadastradas
              </h2>
              <p class="text-caption text-medium-emphasis">
                {{ usuariosFiltrados.length }} usuário(s) encontrado(s)
              </p>
            </div>

            <v-data-table
              :headers="headers"
              :items="usuariosFiltrados"
              item-value="id"
              :loading="carregando"
              loading-text="Carregando usuários..."
              no-data-text="Nenhum usuário encontrado"
            >
              <template #item.tipo="{ item }">
                <v-chip
                  :color="getChipColor(item.tipo)"
                  size="small"
                  variant="tonal"
                >
                  {{ labels[item.tipo] }}
                </v-chip>
              </template>
            </v-data-table>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Navbar from '@/components/Navbar.vue'
import { api } from '@/services/api'
import { useAuthStore, type UserType } from '@/stores/auth.store'
import { baixarRelatorioAdminPdf } from '@/services/relatorioPdf.service'

type PeriodoOpcao = '30d' | '60d' | '1y' | 'all'

interface ResumoBackend {
  quantidadeVendas: number
  faturamentoBruto: number
  comissaoTotal: number
  repasseTotal: number
  totalEntradas: number
  totalSaidas: number
  quantidadeMovimentacoes: number
}

interface ArtesaoRelatorio {
  idArtesao: number
  nomeArtesao: string
  especialidade: string
  qtdVendas: number
  qtdPecasVendidas: number
  faturamento: number
  comissao: number
  repasse: number
}

interface VendaRelatorio {
  idVenda: number
  dataVenda: string
  status: string
  nomeCliente: string
  nomeArtesao: string
  valorTotal: number
  itens?: Array<{
    quantidade: number
    precoUnitario: number
    valorComissao: number
    valorRepasse: number
  }>
}

interface RelatorioAdminResponse {
  periodo?: {
    dataInicio: string | null
    dataFim: string | null
    geradoEm: string
  }
  resumo?: Partial<ResumoBackend>
  artesoes?: ArtesaoRelatorio[]
  vendas?: VendaRelatorio[]
}

interface PontoSerie {
  rotulo: string
  comissao: number
  faturamento: number
  vendas: number
}

interface UsuarioItem {
  id?: number | string
  nome: string
  email: string
  tipo: UserType
}

const auth = useAuthStore()

const carregando = ref(false)
const gerandoPdf = ref(false)
const erro = ref('')

const busca = ref('')
const filtroTipo = ref<'TODOS' | UserType>('TODOS')
const periodoSelecionado = ref<PeriodoOpcao>('all')
const modoGraficoBarra = ref<'comissao' | 'faturamento' | 'vendas'>('comissao')

const resumoApi = ref<ResumoBackend>({
  quantidadeVendas: 0,
  faturamentoBruto: 0,
  comissaoTotal: 0,
  repasseTotal: 0,
  totalEntradas: 0,
  totalSaidas: 0,
  quantidadeMovimentacoes: 0,
})

const artesoesApi = ref<ArtesaoRelatorio[]>([])
const vendasApi = ref<VendaRelatorio[]>([])

const headers = [
  { title: 'Nome', key: 'nome' },
  { title: 'E-mail', key: 'email' },
  { title: 'Tipo de perfil', key: 'tipo' },
]

const labels: Record<UserType, string> = {
  ADMIN: 'Administrador',
  ARTESAO: 'Artesão',
  CLIENTE: 'Cliente',
}

const opcoesTipo = [
  { label: 'Todos os perfis', value: 'TODOS' },
  { label: 'Artesão', value: 'ARTESAO' },
  { label: 'Cliente', value: 'CLIENTE' },
  { label: 'Administrador', value: 'ADMIN' },
]

const opcoesPeriodo: Array<{ label: string; value: PeriodoOpcao }> = [
  { label: 'Todo o período', value: 'all' },
  { label: 'Últimos 30 dias', value: '30d' },
  { label: 'Últimos 60 dias', value: '60d' },
  { label: 'Último 1 ano', value: '1y' },
]

function formatarDataLocalIso(data: Date): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

const intervaloDatas = computed<{ dataInicio?: string; dataFim?: string }>(() => {
  if (periodoSelecionado.value === 'all') {
    return {}
  }

  const hoje = new Date()
  const inicio = new Date(hoje)

  if (periodoSelecionado.value === '30d') {
    inicio.setDate(hoje.getDate() - 30)
  } else if (periodoSelecionado.value === '60d') {
    inicio.setDate(hoje.getDate() - 60)
  } else if (periodoSelecionado.value === '1y') {
    inicio.setFullYear(hoje.getFullYear() - 1)
  }

  return {
    dataInicio: formatarDataLocalIso(inicio),
    dataFim: formatarDataLocalIso(hoje),
  }
})

const descricaoIntervalo = computed(() => {
  const atual = opcoesPeriodo.find((o) => o.value === periodoSelecionado.value)
  return `Exibindo: ${atual?.label ?? 'Todo o período'}`
})

const resumoPerfis = [
  { tipo: 'ARTESAO' as UserType, label: 'Artesãos', corHex: '#D95D24' },
  { tipo: 'CLIENTE' as UserType, label: 'Clientes', corHex: '#E88D34' },
  { tipo: 'ADMIN' as UserType, label: 'Administradores', corHex: '#C83E37' },
]

const getChipColor = (tipo: UserType) =>
  tipo === 'ADMIN'
    ? 'error'
    : tipo === 'ARTESAO'
      ? 'warning'
      : 'info'

const usuariosLista = computed<UsuarioItem[]>(
  () => (auth.users as unknown as UsuarioItem[]) ?? [],
)

const usuariosFiltrados = computed(() => {
  const termo = busca.value.trim().toLowerCase()

  return usuariosLista.value.filter((u) => {
    const bateTipo = filtroTipo.value === 'TODOS' || u.tipo === filtroTipo.value
    const bateBusca =
      !termo ||
      u.nome?.toLowerCase().includes(termo) ||
      u.email?.toLowerCase().includes(termo)

    return bateTipo && bateBusca
  })
})

const contagemPorTipo = computed<Record<UserType, number>>(() => ({
  ADMIN: usuariosFiltrados.value.filter((u) => u.tipo === 'ADMIN').length,
  ARTESAO: usuariosFiltrados.value.filter((u) => u.tipo === 'ARTESAO').length,
  CLIENTE: usuariosFiltrados.value.filter((u) => u.tipo === 'CLIENTE').length,
}))

const totalPecasVendidas = computed(() =>
  artesoesApi.value.reduce(
    (acc, a) => acc + Number(a.qtdPecasVendidas || 0),
    0,
  ),
)

const artesoesOrdenados = computed<ArtesaoRelatorio[]>(() =>
  [...artesoesApi.value].sort(
    (a, b) => Number(b.faturamento || 0) - Number(a.faturamento || 0),
  ),
)

const serieTemporal = computed<PontoSerie[]>(() => {
  const mapa = new Map<
    string,
    { rotulo: string; comissaoCentavos: number; faturamentoCentavos: number; vendas: number }
  >()

  for (const venda of vendasApi.value) {
    const dia = String(venda.dataVenda || '').slice(0, 10) || 'Sem data'
    const atual = mapa.get(dia) ?? {
      rotulo: dia,
      comissaoCentavos: 0,
      faturamentoCentavos: 0,
      vendas: 0,
    }

    const comissaoVenda = (venda.itens ?? []).reduce(
      (acc, item) => acc + Math.round(Number(item.valorComissao || 0) * 100),
      0,
    )

    atual.comissaoCentavos += comissaoVenda
    atual.faturamentoCentavos += Math.round(Number(venda.valorTotal || 0) * 100)
    atual.vendas += 1
    mapa.set(dia, atual)
  }

  return Array.from(mapa.values())
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo))
    .map((p) => ({
      rotulo: p.rotulo,
      comissao: p.comissaoCentavos / 100,
      faturamento: p.faturamentoCentavos / 100,
      vendas: p.vendas,
    }))
})

function obterValorBarra(ponto: PontoSerie): number {
  if (modoGraficoBarra.value === 'comissao') return ponto.comissao
  if (modoGraficoBarra.value === 'faturamento') return ponto.faturamento
  return ponto.vendas
}

const maxValorBarra = computed(() => {
  const valores = serieTemporal.value.map((p) => obterValorBarra(p))
  return Math.max(...valores, 1)
})

function calcularAlturaBarra(valor: number, maximo: number): number {
  if (valor <= 0 || maximo <= 0) return 4
  return Math.max(8, Math.min(100, (valor / maximo) * 100))
}

function formatarValorBarra(ponto: PontoSerie): string {
  if (modoGraficoBarra.value === 'vendas') return String(ponto.vendas)
  return formatarMoedaCurta(obterValorBarra(ponto))
}

const fatiasDonut = computed(() => {
  const total = usuariosFiltrados.value.length
  const circunferencia = 2 * Math.PI * 58
  if (!total) return []

  let acumulado = 0
  return resumoPerfis.map((item) => {
    const qtd = contagemPorTipo.value[item.tipo]
    const proporcao = qtd / total
    const comprimento = proporcao * circunferencia
    const dashoffset = -acumulado
    acumulado += comprimento

    return {
      tipo: item.tipo,
      cor: item.corHex,
      dasharray: `${comprimento} ${circunferencia}`,
      dashoffset,
    }
  })
})

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function formatarMoedaCurta(valor: number): string {
  if (valor >= 1000) {
    return `R$ ${(valor / 1000).toFixed(1)}k`
  }
  return formatarMoeda(valor)
}

function limparFiltros() {
  busca.value = ''
  filtroTipo.value = 'TODOS'
  periodoSelecionado.value = 'all'
  carregarDadosDashboard()
}

async function buscarRelatorioAdmin() {
  const params: Record<string, string> = {}
  const { dataInicio, dataFim } = intervaloDatas.value
  if (dataInicio) params.dataInicio = dataInicio
  if (dataFim) params.dataFim = dataFim

  const { data } = await api.get<RelatorioAdminResponse>(
    '/vendas/relatorio-admin',
    { params },
  )

  resumoApi.value = {
    quantidadeVendas: Number(data?.resumo?.quantidadeVendas ?? 0),
    faturamentoBruto: Number(data?.resumo?.faturamentoBruto ?? 0),
    comissaoTotal: Number(data?.resumo?.comissaoTotal ?? 0),
    repasseTotal: Number(data?.resumo?.repasseTotal ?? 0),
    totalEntradas: Number(data?.resumo?.totalEntradas ?? 0),
    totalSaidas: Number(data?.resumo?.totalSaidas ?? 0),
    quantidadeMovimentacoes: Number(data?.resumo?.quantidadeMovimentacoes ?? 0),
  }

  artesoesApi.value = Array.isArray(data?.artesoes) ? data.artesoes : []
  vendasApi.value = Array.isArray(data?.vendas) ? data.vendas : []
}

async function carregarDadosDashboard() {
  carregando.value = true
  erro.value = ''

  try {
    await Promise.all([auth.fetchUsers(), buscarRelatorioAdmin()])
  } catch (error: unknown) {
    const err = error as {
      response?: { data?: { message?: string } }
      message?: string
    }
    erro.value =
      err?.response?.data?.message ||
      err?.message ||
      'Não foi possível carregar os dados do painel.'
  } finally {
    carregando.value = false
  }
}

async function exportarPdf() {
  gerandoPdf.value = true
  erro.value = ''

  try {
    const { dataInicio, dataFim } = intervaloDatas.value
    await baixarRelatorioAdminPdf(dataInicio, dataFim)
  } catch (error: unknown) {
    const err = error as { response?: { data?: { message?: string } } }
    erro.value =
      err?.response?.data?.message ||
      'Não foi possível gerar o relatório em PDF.'
  } finally {
    gerandoPdf.value = false
  }
}

onMounted(carregarDadosDashboard)
</script>

<style scoped>
.chart-bars-wrapper {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  min-height: 230px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.chart-bar-col {
  flex: 1 1 56px;
  min-width: 52px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.bar-track {
  width: 100%;
  max-width: 44px;
  height: 165px;
  display: flex;
  align-items: flex-end;
  background-color: rgba(var(--v-theme-primary), 0.08);
  border-radius: 8px 8px 0 0;
  padding: 2px;
}

.bar-fill {
  width: 100%;
  background-color: rgb(var(--v-theme-primary));
  border-radius: 6px 6px 0 0;
  transition: height 0.25s ease;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.donut-total {
  font-size: 22px;
  font-weight: 700;
  fill: currentColor;
}

.donut-label {
  font-size: 11px;
  fill: #757575;
}
</style>grep -n -C 12 "valorComissao\|valorRepasse" ~/MaisArtesao/backend/src/vendas/vendas.service.ts