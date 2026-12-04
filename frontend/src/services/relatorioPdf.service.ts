import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { api } from './api'

interface ItemVendaRelatorio {
  idProduto: number
  nomeProduto: string
  quantidade: number
  precoUnitario: number
  valorComissao: number
  valorRepasse: number
}

interface PagamentoRelatorio {
  idPagamento: number
  formaPagamento: string
  valor: number
  status: string
}

interface VendaRelatorio {
  idVenda: number
  dataVenda: string
  status: string
  idCliente: number
  nomeCliente: string
  idArtesao: number
  nomeArtesao: string
  valorTotal: number
  itens: ItemVendaRelatorio[]
  pagamentos: PagamentoRelatorio[]
}

interface ResumoArtesaoRelatorio {
  idArtesao: number
  nomeArtesao: string
  especialidade: string
  qtdVendas: number
  qtdPecasVendidas: number
  faturamento: number
  comissao: number
  repasse: number
}

interface MovimentacaoEstoqueRelatorio {
  dataMovimentacao: string
  tipoMovimentacao: 'ENTRADA' | 'SAIDA'
  quantidade: number
  motivo: string | null
  idProduto: number
  nomeProduto: string
  idArtesao: number | null
  nomeArtesao: string
}

interface RelatorioAdminResponse {
  periodo: {
    dataInicio: string | null
    dataFim: string | null
    geradoEm: string
  }
  resumo: {
    quantidadeVendas: number
    faturamentoBruto: number
    comissaoTotal: number
    repasseTotal: number
    totalEntradas: number
    totalSaidas: number
    quantidadeMovimentacoes: number
  }
  artesoes: ResumoArtesaoRelatorio[]
  movimentacoes: MovimentacaoEstoqueRelatorio[]
  vendas: VendaRelatorio[]
}

const formatarMoeda = (valor: number): string =>
  Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

const formatarDataHora = (valor?: string | Date | null): string => {
  if (!valor) return '-'

  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return '-'

  return data.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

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

  // Garante que as coleções estejam disponíveis para a montagem das tabelas.
  const artesoes = data.artesoes ?? []
  const vendas = data.vendas ?? []
  const movimentacoes = data.movimentacoes ?? []

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = doc.internal.pageSize.getWidth()

  // Cabeçalho
  doc.setFillColor(24, 103, 192)
  doc.rect(0, 0, pageWidth, 28, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('MaisArtesão - Relatório Gerencial da Feira', 14, 13)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)

  const textoPeriodo =
    data.periodo?.dataInicio || data.periodo?.dataFim
      ? `Período: ${data.periodo.dataInicio || 'Início'} até ${data.periodo.dataFim || 'Hoje'}`
      : 'Período: Todo o histórico registrado'

  doc.text(
    `${textoPeriodo} | Emitido em: ${formatarDataHora(data.periodo?.geradoEm)}`,
    14,
    21,
  )

  let cursorY = 36

  // 1. Resumo financeiro e movimentação de estoque
  doc.setTextColor(30, 41, 59)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('1. Resumo Financeiro e Movimentação de Estoque', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['Indicador', 'Valor / Quantidade']],
    body: [
      [
        'Total de Vendas Concluídas',
        `${data.resumo?.quantidadeVendas ?? 0} venda(s)`,
      ],
      [
        'Faturamento Bruto Total',
        formatarMoeda(data.resumo?.faturamentoBruto ?? 0),
      ],
      [
        'Comissão da Feira (10%)',
        formatarMoeda(data.resumo?.comissaoTotal ?? 0),
      ],
      [
        'Repasse Líquido aos Artesãos (90%)',
        formatarMoeda(data.resumo?.repasseTotal ?? 0),
      ],
      [
        'Entradas de Estoque (Peças)',
        `+ ${data.resumo?.totalEntradas ?? 0} un.`,
      ],
      [
        'Saídas de Estoque (Vendas/Baixas)',
        `- ${data.resumo?.totalSaidas ?? 0} un.`,
      ],
      [
        'Quantidade de Movimentações',
        `${data.resumo?.quantidadeMovimentacoes ?? movimentacoes.length}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 9.5 },
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
  })

  cursorY =
    (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

  // 2. Consolidado por artesão
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('2. Consolidado por Artesão', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['Artesão', 'Especialidade', 'Vendas', 'Peças', 'Faturamento', 'Comissão', 'Repasse']],
    body: artesoes.length
      ? artesoes.map((artesao) => [
          artesao.nomeArtesao,
          artesao.especialidade || '-',
          artesao.qtdVendas,
          `${artesao.qtdPecasVendidas} un.`,
          formatarMoeda(artesao.faturamento),
          formatarMoeda(artesao.comissao),
          formatarMoeda(artesao.repasse),
        ])
      : [['Nenhuma venda registrada no período.', '-', '-', '-', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 8.5, overflow: 'linebreak' },
  })

  cursorY =
    (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

  // 3. Histórico detalhado de vendas
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('3. Histórico Detalhado de Vendas', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['#', 'Data', 'Artesão', 'Cliente', 'Itens Vendidos', 'Pagamento', 'Total']],
    body: vendas.length
      ? vendas.map((venda) => [
          `#${venda.idVenda}`,
          formatarDataHora(venda.dataVenda),
          venda.nomeArtesao || 'Não identificado',
          venda.nomeCliente || 'Não identificado',
          (venda.itens ?? [])
            .map((item) => `${item.quantidade}x ${item.nomeProduto}`)
            .join(', ') || '-',
          (venda.pagamentos ?? [])
            .map((pagamento) => pagamento.formaPagamento)
            .filter(Boolean)
            .join(', ') || 'Não informado',
          formatarMoeda(venda.valorTotal),
        ])
      : [['-', '-', '-', '-', 'Nenhuma venda no período.', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 8, overflow: 'linebreak', cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 12 },
      1: { cellWidth: 25 },
      2: { cellWidth: 35 },
      3: { cellWidth: 35 },
      4: { cellWidth: 65 },
      5: { cellWidth: 30 },
      6: { cellWidth: 25, halign: 'right', fontStyle: 'bold' },
    },
  })

  cursorY =
    (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

  // 4. Movimentações de estoque
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('4. Movimentações de Estoque (Entradas e Saídas)', 14, cursorY)
  cursorY += 4

  autoTable(doc, {
    startY: cursorY,
    head: [['Data', 'Tipo', 'Produto', 'Artesão', 'Qtd.', 'Motivo']],
    body: movimentacoes.length
      ? movimentacoes.map((movimentacao) => [
          formatarDataHora(movimentacao.dataMovimentacao),
          movimentacao.tipoMovimentacao,
          movimentacao.nomeProduto,
          movimentacao.nomeArtesao || 'Não identificado',
          movimentacao.tipoMovimentacao === 'ENTRADA'
            ? `+${movimentacao.quantidade}`
            : `-${movimentacao.quantidade}`,
          movimentacao.motivo || '-',
        ])
      : [['-', '-', 'Nenhuma movimentação registrada.', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [24, 103, 192] },
    styles: { fontSize: 8.5, overflow: 'linebreak', cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 25 },
      2: { cellWidth: 55 },
      3: { cellWidth: 45 },
      4: { cellWidth: 18, halign: 'right' },
      5: { cellWidth: 'auto' },
    },
  })

  const nomeArquivo = `relatorio-maisartesao-${new Date()
    .toISOString()
    .slice(0, 10)}.pdf`

  doc.save(nomeArquivo)
}