import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { api } from './api'

interface ItemVendaRelatorio {
  produto: string
  quantidade: number
  precoUnitario: number
  valorComissao: number
  valorRepasse: number
}

interface VendaRelatorio {
  id: number
  data: string
  origem: 'VITRINE' | 'PRESENCIAL'
  artesao: string
  cliente: string
  formaPagamento: string
  valorTotal: number
  itens: ItemVendaRelatorio[]
}

interface ResumoArtesaoRelatorio {
  idArtesao: number
  nomeArtesao: string
  especialidade: string
  qtdVendas: number
  qtdPecasVendidas: number
  faturamento: number
  comissaoPlataforma: number
  valorRepasse: number
}

interface MovimentacaoEstoqueRelatorio {
  id: number
  data: string
  tipo: 'ENTRADA' | 'SAIDA'
  produto: string
  artesao: string
  quantidade: number
  motivo: string
}

interface RelatorioAdminResponse {
  periodo: {
    dataInicio: string | null
    dataFim: string | null
    geradoEm: string
  }
  resumoGeral: {
    totalVendas: number
    faturamentoTotal: number
    totalComissao: number
    totalRepasse: number
    totalEntradasEstoque: number
    totalSaidasEstoque: number
  }
  resumoPorArtesao: ResumoArtesaoRelatorio[]
  vendas: VendaRelatorio[]
  movimentacoes: MovimentacaoEstoqueRelatorio[]
}

const formatarMoeda = (valor: number): string =>
  Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

const formatarDataHora = (iso: string): string =>
  new Date(iso).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })

export async function baixarRelatorioAdminPdf(
  dataInicio?: string,
  dataFim?: string,
): Promise<void> {
  const params: Record<string, string> = {}
  if (dataInicio) params.dataInicio = dataInicio
  if (dataFim) params.dataFim = dataFim

  const { data } = await api.get<RelatorioAdminResponse>(
    '/vendas/relatorio-admin',
    { params },
  )

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()

  // Cabeçalho
  doc.setFillColor(24, 103, 192)
  doc.rect(0, 0, pageWidth, 28, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('MaisArtesão — Relatório Gerencial da Feira', 14, 13)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  const textoPeriodo =
    dataInicio || dataFim
      ? `Período: ${dataInicio || 'Início'} até ${dataFim || 'Hoje'}`
      : 'Período: Todo o histórico registrado'
  doc.text(
    `${textoPeriodo}  |  Emitido em: ${formatarDataHora(data.periodo.geradoEm)}`,
    14,
    21,
  )

  let cursorY = 36

  // 1. Resumo Geral
  doc.setTextColor(30, 41, 59)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('1. Resumo Financeiro e Movimentação de Estoque', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['Indicador', 'Valor / Quantidade']],
    body: [
      ['Total de Vendas Concluídas', `${data.resumoGeral.totalVendas} venda(s)`],
      ['Faturamento Bruto Total', formatarMoeda(data.resumoGeral.faturamentoTotal)],
      ['Comissão da Feira (10%)', formatarMoeda(data.resumoGeral.totalComissao)],
      ['Repasse Líquido aos Artesãos (90%)', formatarMoeda(data.resumoGeral.totalRepasse)],
      ['Entradas de Estoque (Peças)', `+ ${data.resumoGeral.totalEntradasEstoque} un.`],
      ['Saídas de Estoque (Vendas/Baixas)', `- ${data.resumoGeral.totalSaidasEstoque} un.`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 9.5 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
  })

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

  // 2. Consolidado por Artesão
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('2. Consolidado por Artesão', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['Artesão', 'Vendas', 'Peças', 'Faturamento', 'Comissão', 'Repasse']],
    body: data.resumoPorArtesao.length
      ? data.resumoPorArtesao.map((a) => [
          a.nomeArtesao,
          a.qtdVendas,
          `${a.qtdPecasVendidas} un.`,
          formatarMoeda(a.faturamento),
          formatarMoeda(a.comissaoPlataforma),
          formatarMoeda(a.valorRepasse),
        ])
      : [['Nenhuma venda registrada no período.', '-', '-', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 9 },
  })

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

  // 3. Histórico Detalhado de Vendas
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('3. Histórico Detalhado de Vendas (Vitrine e Presencial)', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['#', 'Data', 'Origem', 'Artesão', 'Itens Vendidos', 'Pagto', 'Total']],
    body: data.vendas.length
      ? data.vendas.map((v) => [
          `#${v.id}`,
          formatarDataHora(v.data),
          v.origem,
          v.artesao,
          v.itens.map((i) => `${i.quantidade}x ${i.produto}`).join(', '),
          v.formaPagamento,
          formatarMoeda(v.valorTotal),
        ])
      : [['-', '-', '-', 'Nenhuma venda no período.', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 8.5 },
    columnStyles: {
      4: { cellWidth: 52 },
      6: { halign: 'right', fontStyle: 'bold' },
    },
  })

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

  // 4. Movimentações de Estoque
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('4. Movimentações de Estoque (Entradas e Saídas)', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['Data', 'Tipo', 'Produto', 'Artesão', 'Qtd', 'Motivo']],
    body: data.movimentacoes.length
      ? data.movimentacoes.map((m) => [
          formatarDataHora(m.data),
          m.tipo,
          m.produto,
          m.artesao,
          m.tipo === 'ENTRADA' ? `+${m.quantidade}` : `-${m.quantidade}`,
          m.motivo,
        ])
      : [['-', '-', 'Nenhuma movimentação registrada.', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 8.5 },
  })

  const nomeArquivo = `relatorio-maisartesao-${new Date().toISOString().slice(0, 10)}.pdf`
  doc.save(nomeArquivo)
}