'use client'

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { TbChartLine, TbTrendingUp } from 'react-icons/tb'
import { HiOutlineShieldCheck, HiOutlineExclamationTriangle } from 'react-icons/hi2'
import {
  VscSearch,
  VscLoading,
  VscCheck,
  VscError,
  VscWarning,
  VscCopy,
  VscChevronDown,
  VscChevronRight,
  VscInfo,
} from 'react-icons/vsc'
import {
  FiDollarSign,
  FiTrendingUp,
  FiTarget,
  FiShield,
  FiAlertTriangle,
  FiRefreshCw,
} from 'react-icons/fi'
import { BiLineChart } from 'react-icons/bi'

// --- Constants ---
const AGENT_ID = '699966470fc64800c899bcdb'

const POPULAR_TICKERS = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA', 'META', 'JPM', 'JNJ', 'BRK.B']

const LOADING_MESSAGES = [
  'Searching for latest annual report data...',
  'Analyzing revenue trends and growth metrics...',
  'Evaluating profitability and margins...',
  'Assessing balance sheet health...',
  'Calculating valuation metrics...',
  'Evaluating competitive moat...',
  'Identifying risk factors...',
  'Generating investment recommendations...',
]

// --- Interfaces ---
interface RevenueAnalysis {
  latest_revenue: string
  revenue_growth: string
  revenue_trend: string
}

interface Profitability {
  gross_margin: string
  operating_margin: string
  net_margin: string
  eps: string
  roe: string
}

interface BalanceSheet {
  total_debt: string
  debt_to_equity: string
  current_ratio: string
  cash_position: string
}

interface CashFlow {
  operating_cash_flow: string
  free_cash_flow: string
  fcf_yield: string
}

interface Valuation {
  pe_ratio: string
  ps_ratio: string
  peg_ratio: string
  ev_ebitda: string
}

interface StockAnalysis {
  ticker: string
  company_name: string
  sector: string
  current_price: string
  market_cap: string
  recommendation: string
  confidence: string
  target_price: string
  overall_score: number
  summary: string
  revenue_analysis: RevenueAnalysis
  profitability: Profitability
  balance_sheet: BalanceSheet
  cash_flow: CashFlow
  valuation: Valuation
  moat_rating: string
  moat_description: string
  risk_factors: string[]
  strengths: string[]
}

interface AnalysisResult {
  stocks: StockAnalysis[]
  comparative_summary: string
  disclaimer: string
}

// --- Sample Data ---
const SAMPLE_RESULT: AnalysisResult = {
  stocks: [
    {
      ticker: 'AAPL',
      company_name: 'Apple Inc.',
      sector: 'Technology',
      current_price: '$178.72',
      market_cap: '$2.78T',
      recommendation: 'BUY',
      confidence: 'High',
      target_price: '$210.00',
      overall_score: 85,
      summary: 'Apple remains a dominant force in consumer technology with its integrated ecosystem providing exceptional customer loyalty and pricing power. The Services segment continues to drive high-margin recurring revenue growth, complementing mature hardware lines. Strong free cash flow generation supports aggressive shareholder returns through dividends and buybacks.',
      revenue_analysis: {
        latest_revenue: '$383.3B',
        revenue_growth: '+2.1% YoY',
        revenue_trend: 'Revenue stabilized after a slight decline in FY2023, with Services growing 16% and iPhone revenue remaining resilient. Geographic diversification continues with emerging markets gaining share.',
      },
      profitability: {
        gross_margin: '46.6%',
        operating_margin: '30.7%',
        net_margin: '26.3%',
        eps: '$6.42',
        roe: '157.2%',
      },
      balance_sheet: {
        total_debt: '$104.6B',
        debt_to_equity: '1.73',
        current_ratio: '0.99',
        cash_position: '$61.6B',
      },
      cash_flow: {
        operating_cash_flow: '$110.5B',
        free_cash_flow: '$99.6B',
        fcf_yield: '3.58%',
      },
      valuation: {
        pe_ratio: '27.8x',
        ps_ratio: '7.26x',
        peg_ratio: '2.1x',
        ev_ebitda: '22.4x',
      },
      moat_rating: 'Wide',
      moat_description: 'Apple benefits from a powerful ecosystem lock-in with seamless integration across hardware, software, and services. High switching costs, strong brand loyalty, and a premium brand positioning create durable competitive advantages.',
      risk_factors: [
        'Heavy dependence on iPhone revenue (~52% of sales)',
        'Regulatory risks including EU Digital Markets Act compliance',
        'China market exposure amid geopolitical tensions',
        'Premium pricing pressure in economic downturn',
      ],
      strengths: [
        'Unparalleled brand value and customer loyalty',
        'Services segment growing at 16% with 70%+ margins',
        'Industry-leading free cash flow generation ($99.6B)',
        'Massive installed base of 2.2B+ active devices',
        'Strong capital return program ($90B+ annual buybacks)',
      ],
    },
    {
      ticker: 'NVDA',
      company_name: 'NVIDIA Corporation',
      sector: 'Technology - Semiconductors',
      current_price: '$875.28',
      market_cap: '$2.16T',
      recommendation: 'BUY',
      confidence: 'High',
      target_price: '$1,050.00',
      overall_score: 91,
      summary: 'NVIDIA dominates the AI accelerator market with its GPU architecture and CUDA ecosystem creating an unassailable lead. Data center revenue has exploded as enterprises, cloud providers, and sovereign nations invest heavily in AI infrastructure. Despite elevated valuations, the TAM expansion justifies premium multiples.',
      revenue_analysis: {
        latest_revenue: '$60.9B',
        revenue_growth: '+125.9% YoY',
        revenue_trend: 'Revenue tripled in FY2024 driven by extraordinary Data Center demand. Growth deceleration expected but still projected at 50%+ for FY2025 as AI adoption broadens.',
      },
      profitability: {
        gross_margin: '72.7%',
        operating_margin: '54.1%',
        net_margin: '48.9%',
        eps: '$11.93',
        roe: '91.5%',
      },
      balance_sheet: {
        total_debt: '$11.1B',
        debt_to_equity: '0.41',
        current_ratio: '4.17',
        cash_position: '$25.9B',
      },
      cash_flow: {
        operating_cash_flow: '$28.1B',
        free_cash_flow: '$26.8B',
        fcf_yield: '1.24%',
      },
      valuation: {
        pe_ratio: '73.3x',
        ps_ratio: '35.4x',
        peg_ratio: '1.2x',
        ev_ebitda: '55.8x',
      },
      moat_rating: 'Wide',
      moat_description: 'NVIDIA possesses an extremely wide competitive moat through its CUDA software ecosystem, which creates massive switching costs for developers and enterprises. Its GPU architecture leads in both training and inference workloads, and the company continues to expand its platform with networking (Mellanox), software (AI Enterprise), and full-stack solutions.',
      risk_factors: [
        'Elevated valuation multiples leave little margin for error',
        'Customer concentration risk with hyperscalers',
        'Emerging competition from AMD, Intel, and custom ASICs',
        'Export restrictions to China reducing TAM',
        'Cyclical semiconductor industry risks',
      ],
      strengths: [
        'Dominant 80%+ market share in AI training GPUs',
        'CUDA ecosystem with 4M+ developers creates lock-in',
        'Data Center revenue grew 217% YoY to $47.5B',
        'Next-gen Blackwell architecture extending lead',
        'Expanding into networking, software, and sovereign AI',
      ],
    },
  ],
  comparative_summary: 'Both AAPL and NVDA receive BUY recommendations with high confidence. NVDA scores higher (91 vs 85) due to its extraordinary growth trajectory and dominant positioning in the secular AI megatrend, though it carries higher valuation risk. AAPL offers more stability and consistency with its mature ecosystem and capital returns program. For aggressive growth, NVDA is preferred; for risk-adjusted quality, AAPL provides better downside protection.',
  disclaimer: 'This analysis is for informational purposes only and does not constitute investment advice. Past performance does not guarantee future results. All investments carry risk, including potential loss of principal. Consult a licensed financial advisor before making investment decisions.',
}

// --- Helpers ---

function getRecommendationStyle(rec: string) {
  const r = (rec ?? '').toUpperCase()
  if (r === 'BUY') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
  if (r === 'SELL') return 'bg-red-500/20 text-red-400 border-red-500/30'
  return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
}

function getConfidenceStyle(conf: string) {
  const c = (conf ?? '').toLowerCase()
  if (c === 'high') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  if (c === 'low') return 'bg-red-500/10 text-red-400 border-red-500/20'
  return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
}

function getMoatStyle(moat: string) {
  const m = (moat ?? '').toLowerCase()
  if (m === 'wide') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
  if (m === 'narrow') return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
  return 'bg-red-500/20 text-red-400 border-red-500/30'
}

function getScoreInfo(score: number) {
  if (score >= 80) return { color: '#10b981', label: 'Strong', textClass: 'text-emerald-400' }
  if (score >= 60) return { color: '#22c55e', label: 'Good', textClass: 'text-green-400' }
  if (score >= 40) return { color: '#f59e0b', label: 'Fair', textClass: 'text-amber-400' }
  return { color: '#ef4444', label: 'Weak', textClass: 'text-red-400' }
}

function getScoreStroke(score: number) {
  const circumference = 2 * Math.PI * 42
  const offset = circumference - (score / 100) * circumference
  return { strokeDasharray: `${circumference}`, strokeDashoffset: `${offset}` }
}

function isPositiveGrowth(val: string): boolean {
  if (!val) return false
  return val.includes('+') || (val.includes('%') && !val.includes('-'))
}

const parseAgentResult = (result: AIAgentResponse): AnalysisResult | null => {
  if (!result.success) return null

  let data = result.response?.result

  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return null }
  }

  if (data && typeof data === 'object' && 'result' in data) {
    data = (data as Record<string, unknown>).result
    if (typeof data === 'string') {
      try { data = JSON.parse(data) } catch { return null }
    }
  }

  return data as AnalysisResult | null
}

// --- Markdown renderer ---
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-white">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-slate-200">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-slate-200">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-slate-100">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-slate-300">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-slate-300">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-slate-300">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-slate-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-emerald-600 text-white rounded-md text-sm hover:bg-emerald-700 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Score Ring ---
function ScoreRing({ score, size = 'lg' }: { score: number; size?: 'sm' | 'lg' }) {
  const info = getScoreInfo(score)
  const dashProps = getScoreStroke(score)
  const isSmall = size === 'sm'
  const dim = isSmall ? 'w-16 h-16' : 'w-24 h-24'

  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`relative ${dim}`}>
        <svg className={`${dim} -rotate-90`} viewBox="0 0 96 96">
          <circle cx="48" cy="48" r="42" fill="none" stroke="#1e293b" strokeWidth="6" />
          <circle
            cx="48"
            cy="48"
            r="42"
            fill="none"
            stroke={info.color}
            strokeWidth="6"
            strokeLinecap="round"
            style={{
              strokeDasharray: dashProps.strokeDasharray,
              strokeDashoffset: dashProps.strokeDashoffset,
              transition: 'stroke-dashoffset 1s ease-in-out',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`${isSmall ? 'text-lg' : 'text-2xl'} font-bold font-mono ${info.textClass}`}>
            {score}
          </span>
          {!isSmall && <span className="text-[10px] text-slate-500">/100</span>}
        </div>
      </div>
      <span className={`text-[10px] font-medium ${info.textClass}`}>{info.label}</span>
    </div>
  )
}

// --- Metric Mini Card ---
function MetricItem({ label, value, subtext }: { label: string; value: string; subtext?: string }) {
  return (
    <div className="flex justify-between items-baseline py-1.5">
      <span className="text-xs text-slate-400">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-sm font-mono font-medium text-white">{value || 'N/A'}</span>
        {subtext && (
          <span className={`text-[10px] font-mono ${isPositiveGrowth(subtext) ? 'text-emerald-400' : 'text-red-400'}`}>
            {subtext}
          </span>
        )}
      </div>
    </div>
  )
}

// --- Stock Card ---
function StockCard({ stock, isExpanded, onToggle }: { stock: StockAnalysis; isExpanded: boolean; onToggle: () => void }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      const text = `${stock?.company_name ?? ''} (${stock?.ticker ?? ''})\nRecommendation: ${stock?.recommendation ?? ''}\nScore: ${stock?.overall_score ?? 0}/100\nTarget: ${stock?.target_price ?? ''}\n\n${stock?.summary ?? ''}`
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard not available
    }
  }, [stock])

  const revenue = stock?.revenue_analysis
  const profit = stock?.profitability
  const balance = stock?.balance_sheet
  const cashflow = stock?.cash_flow
  const valuation = stock?.valuation
  const strengths = Array.isArray(stock?.strengths) ? stock.strengths : []
  const risks = Array.isArray(stock?.risk_factors) ? stock.risk_factors : []

  return (
    <Card className="bg-slate-800/50 border-slate-700/50 overflow-hidden">
      {/* Stock Header */}
      <CardHeader className="pb-3 pt-5 px-5">
        <div className="flex flex-col lg:flex-row lg:items-start gap-4">
          {/* Left: Name, ticker, sector */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-lg font-bold text-white">{stock?.company_name ?? 'Unknown'}</h3>
              <Badge variant="outline" className="text-xs font-mono border-slate-600 text-slate-300 bg-slate-700/50">
                {stock?.ticker ?? '---'}
              </Badge>
              <Badge variant="outline" className="text-[10px] border-slate-600/50 text-slate-400">
                {stock?.sector ?? 'N/A'}
              </Badge>
            </div>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <span className="text-2xl font-bold font-mono text-white">{stock?.current_price ?? 'N/A'}</span>
              <Badge variant="outline" className={`text-xs font-semibold border px-2.5 py-0.5 ${getRecommendationStyle(stock?.recommendation ?? '')}`}>
                {stock?.recommendation ?? 'N/A'}
              </Badge>
              <Badge variant="outline" className={`text-[10px] border px-2 py-0.5 ${getConfidenceStyle(stock?.confidence ?? '')}`}>
                {stock?.confidence ?? ''} Confidence
              </Badge>
            </div>
            <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
              <span>Mkt Cap: <span className="font-mono text-slate-300">{stock?.market_cap ?? 'N/A'}</span></span>
              <span className="flex items-center gap-1">
                <FiTarget className="w-3 h-3" />
                Target: <span className="font-mono text-slate-300">{stock?.target_price ?? 'N/A'}</span>
              </span>
            </div>
          </div>
          {/* Right: Score + actions */}
          <div className="flex items-center gap-4">
            <ScoreRing score={stock?.overall_score ?? 0} />
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors px-2 py-1.5 rounded-md hover:bg-slate-700/50"
            >
              {copied ? (
                <><VscCheck className="w-3.5 h-3.5 text-emerald-400" /><span className="text-emerald-400">Copied</span></>
              ) : (
                <><VscCopy className="w-3.5 h-3.5" /><span>Copy</span></>
              )}
            </button>
          </div>
        </div>
      </CardHeader>

      {/* Expand/Collapse */}
      <Collapsible open={isExpanded} onOpenChange={onToggle}>
        <div className="px-5 pb-2">
          <CollapsibleTrigger asChild>
            <button className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors">
              {isExpanded ? <VscChevronDown className="w-3.5 h-3.5" /> : <VscChevronRight className="w-3.5 h-3.5" />}
              {isExpanded ? 'Collapse Details' : 'Expand Details'}
            </button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent>
          <CardContent className="px-5 pb-5 pt-0 space-y-4">
            <Separator className="bg-slate-700/50" />

            {/* Financial Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {/* Revenue Card */}
              <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/15 flex items-center justify-center">
                    <TbTrendingUp className="w-4 h-4 text-blue-400" />
                  </div>
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Revenue</span>
                </div>
                <MetricItem label="Latest Revenue" value={revenue?.latest_revenue ?? 'N/A'} />
                <MetricItem label="Revenue Growth" value={revenue?.revenue_growth ?? 'N/A'} />
                <Separator className="bg-slate-700/30 my-2" />
                <p className="text-[11px] text-slate-400 leading-relaxed">{revenue?.revenue_trend ?? ''}</p>
              </div>

              {/* Profitability Card */}
              <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                    <FiDollarSign className="w-4 h-4 text-emerald-400" />
                  </div>
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Profitability</span>
                </div>
                <MetricItem label="Gross Margin" value={profit?.gross_margin ?? 'N/A'} />
                <MetricItem label="Operating Margin" value={profit?.operating_margin ?? 'N/A'} />
                <MetricItem label="Net Margin" value={profit?.net_margin ?? 'N/A'} />
                <MetricItem label="EPS" value={profit?.eps ?? 'N/A'} />
                <MetricItem label="ROE" value={profit?.roe ?? 'N/A'} />
              </div>

              {/* Balance Sheet Card */}
              <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-violet-500/15 flex items-center justify-center">
                    <HiOutlineShieldCheck className="w-4 h-4 text-violet-400" />
                  </div>
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Balance Sheet</span>
                </div>
                <MetricItem label="Total Debt" value={balance?.total_debt ?? 'N/A'} />
                <MetricItem label="Debt/Equity" value={balance?.debt_to_equity ?? 'N/A'} />
                <MetricItem label="Current Ratio" value={balance?.current_ratio ?? 'N/A'} />
                <MetricItem label="Cash Position" value={balance?.cash_position ?? 'N/A'} />
              </div>

              {/* Cash Flow Card */}
              <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/15 flex items-center justify-center">
                    <FiTrendingUp className="w-4 h-4 text-cyan-400" />
                  </div>
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Cash Flow</span>
                </div>
                <MetricItem label="Operating CF" value={cashflow?.operating_cash_flow ?? 'N/A'} />
                <MetricItem label="Free CF" value={cashflow?.free_cash_flow ?? 'N/A'} />
                <MetricItem label="FCF Yield" value={cashflow?.fcf_yield ?? 'N/A'} />
              </div>

              {/* Valuation Card */}
              <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-orange-500/15 flex items-center justify-center">
                    <BiLineChart className="w-4 h-4 text-orange-400" />
                  </div>
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Valuation</span>
                </div>
                <MetricItem label="P/E Ratio" value={valuation?.pe_ratio ?? 'N/A'} />
                <MetricItem label="P/S Ratio" value={valuation?.ps_ratio ?? 'N/A'} />
                <MetricItem label="PEG Ratio" value={valuation?.peg_ratio ?? 'N/A'} />
                <MetricItem label="EV/EBITDA" value={valuation?.ev_ebitda ?? 'N/A'} />
              </div>

              {/* Moat Card */}
              <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center">
                    <FiShield className="w-4 h-4 text-amber-400" />
                  </div>
                  <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Competitive Moat</span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" className={`text-xs border px-2 py-0.5 ${getMoatStyle(stock?.moat_rating ?? '')}`}>
                    {stock?.moat_rating ?? 'N/A'} Moat
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{stock?.moat_description ?? ''}</p>
              </div>
            </div>

            {/* Strengths & Risks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Strengths */}
              <div className="bg-emerald-500/5 rounded-xl border border-emerald-500/15 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <VscCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Strengths</span>
                </div>
                <ul className="space-y-2">
                  {strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <VscCheck className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                  {strengths.length === 0 && <li className="text-xs text-slate-500">No strengths data available</li>}
                </ul>
              </div>

              {/* Risk Factors */}
              <div className="bg-red-500/5 rounded-xl border border-red-500/15 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <FiAlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">Risk Factors</span>
                </div>
                <ul className="space-y-2">
                  {risks.map((r, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <HiOutlineExclamationTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                  {risks.length === 0 && <li className="text-xs text-slate-500">No risk factors data available</li>}
                </ul>
              </div>
            </div>

            {/* Investment Summary */}
            <div className="bg-slate-900/80 rounded-xl border border-slate-600/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <VscInfo className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Investment Summary</span>
              </div>
              <div className="text-sm text-slate-300 leading-relaxed">
                {renderMarkdown(stock?.summary ?? '')}
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

// --- Agent Status ---
function AgentStatusBar({ loading }: { loading: boolean }) {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <TbChartLine className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-medium text-slate-300">Stock Annual Report Analyst</span>
          </div>
          <span className="text-[10px] text-slate-600 font-mono hidden sm:inline">{AGENT_ID}</span>
        </div>
        <div className="flex items-center gap-2">
          {loading ? (
            <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-emerald-500/40 text-emerald-400 bg-emerald-500/10 animate-pulse">
              Analyzing
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-slate-600 text-slate-400">
              Ready
            </Badge>
          )}
          <div className={`w-2 h-2 rounded-full ${loading ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-500'}`} />
        </div>
      </div>
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  const [tickers, setTickers] = useState('')
  const [selectedTickers, setSelectedTickers] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expandedStocks, setExpandedStocks] = useState<Record<string, boolean>>({})
  const [useSampleData, setUseSampleData] = useState(false)
  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const loadingIndexRef = useRef(0)

  // Sample data toggle
  useEffect(() => {
    if (useSampleData) {
      setTickers('AAPL, NVDA')
      setSelectedTickers(['AAPL', 'NVDA'])
      setResult(SAMPLE_RESULT)
      setError(null)
      setExpandedStocks({ AAPL: true, NVDA: true })
    } else {
      setTickers('')
      setSelectedTickers([])
      setResult(null)
      setError(null)
      setExpandedStocks({})
    }
  }, [useSampleData])

  // Loading message cycling
  useEffect(() => {
    if (loading) {
      loadingIndexRef.current = 0
      setLoadingMessage(LOADING_MESSAGES[0])
      loadingIntervalRef.current = setInterval(() => {
        loadingIndexRef.current = (loadingIndexRef.current + 1) % LOADING_MESSAGES.length
        setLoadingMessage(LOADING_MESSAGES[loadingIndexRef.current])
      }, 3000)
    } else {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current)
        loadingIntervalRef.current = null
      }
      setLoadingMessage('')
    }
    return () => {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current)
      }
    }
  }, [loading])

  const toggleTicker = useCallback((ticker: string) => {
    setSelectedTickers(prev => {
      const exists = prev.includes(ticker)
      const next = exists ? prev.filter(t => t !== ticker) : [...prev, ticker]
      setTickers(next.join(', '))
      return next
    })
  }, [])

  const handleInputChange = useCallback((val: string) => {
    setTickers(val)
    const parsed = val.split(',').map(t => t.trim().toUpperCase()).filter(Boolean)
    setSelectedTickers(parsed)
  }, [])

  const handleAnalyze = useCallback(async () => {
    const tickerList = tickers.split(',').map(t => t.trim().toUpperCase()).filter(Boolean)
    if (tickerList.length === 0) return
    if (tickerList.length > 5) {
      setError('Please enter up to 5 tickers at a time.')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setExpandedStocks({})

    try {
      const message = `Analyze the latest annual reports for these stocks and provide buy/hold/sell recommendations: ${tickerList.join(', ')}`
      const agentResult = await callAIAgent(message, AGENT_ID)
      const parsed = parseAgentResult(agentResult)
      if (parsed) {
        setResult(parsed)
        // Expand all stocks by default
        const expanded: Record<string, boolean> = {}
        const stocks = Array.isArray(parsed?.stocks) ? parsed.stocks : []
        stocks.forEach(s => {
          if (s?.ticker) expanded[s.ticker] = true
        })
        setExpandedStocks(expanded)
      } else {
        setError(
          agentResult?.error ??
          agentResult?.response?.message ??
          'Failed to parse agent response. Please try again.'
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }, [tickers])

  const stocks = Array.isArray(result?.stocks) ? result.stocks : []

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
        {/* Header */}
        <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <TbChartLine className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">Stock Report Analyzer</h1>
                  <p className="text-xs text-slate-400">AI-Powered Annual Report Analysis & Investment Insights</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400 bg-slate-800/50 hidden sm:flex">
                  Powered by GPT-4.1 + Perplexity Search
                </Badge>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <span className="text-xs text-slate-400">Sample Data</span>
                  <Switch checked={useSampleData} onCheckedChange={setUseSampleData} />
                </label>
              </div>
            </div>
          </div>
        </header>

        {/* Main */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Input Section */}
          <Card className="bg-slate-800/40 border-slate-700/40">
            <CardContent className="p-5">
              <div className="space-y-4">
                {/* Ticker Input Row */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <Input
                      value={tickers}
                      onChange={(e) => handleInputChange(e.target.value)}
                      placeholder="Enter tickers: AAPL, MSFT, GOOGL, AMZN"
                      className="bg-slate-900/80 border-slate-700/60 text-white placeholder:text-slate-500 font-mono text-sm h-11 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAnalyze()
                      }}
                    />
                    <p className="text-[10px] text-slate-500 mt-1.5">Enter 1-5 stock tickers separated by commas</p>
                  </div>
                  <Button
                    onClick={handleAnalyze}
                    disabled={loading || !tickers.trim()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm h-11 px-6 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-600/20 transition-all"
                  >
                    {loading ? (
                      <><VscLoading className="w-4 h-4 mr-2 animate-spin" />Analyzing...</>
                    ) : (
                      <><VscSearch className="w-4 h-4 mr-2" />Analyze Reports</>
                    )}
                  </Button>
                </div>

                {/* Quick-Pick Buttons */}
                <div className="flex flex-wrap gap-2">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold self-center mr-1">Popular:</span>
                  {POPULAR_TICKERS.map(ticker => {
                    const isActive = selectedTickers.includes(ticker)
                    return (
                      <button
                        key={ticker}
                        onClick={() => toggleTicker(ticker)}
                        className={`text-xs font-mono px-3 py-1.5 rounded-lg border transition-all duration-150 ${isActive ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-sm shadow-emerald-500/10' : 'bg-slate-800/60 border-slate-700/40 text-slate-400 hover:text-slate-200 hover:border-slate-600'}`}
                      >
                        {ticker}
                      </button>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Loading State */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-6">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-slate-700 border-t-emerald-500 animate-spin" />
                <TbChartLine className="w-6 h-6 text-emerald-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <div className="text-center space-y-2">
                <p className="text-slate-200 font-medium">{loadingMessage}</p>
                <p className="text-slate-500 text-xs">This may take 30-60 seconds for comprehensive analysis</p>
              </div>
              <div className="w-full max-w-md">
                <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full animate-pulse" style={{ width: '60%' }} />
                </div>
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <VscError className="w-7 h-7 text-red-400" />
              </div>
              <div className="text-center space-y-1 max-w-md">
                <p className="text-slate-200 font-medium">Analysis Failed</p>
                <p className="text-slate-500 text-sm">{error}</p>
              </div>
              <Button
                onClick={handleAnalyze}
                variant="outline"
                className="border-slate-700 text-slate-300 hover:bg-slate-800 text-sm"
              >
                <FiRefreshCw className="w-4 h-4 mr-2" />
                Retry Analysis
              </Button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && !result && (
            <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20 flex items-center justify-center">
                <BiLineChart className="w-10 h-10 text-emerald-400" />
              </div>
              <div className="space-y-2 max-w-sm">
                <h3 className="text-slate-200 font-semibold text-lg">Ready to Analyze</h3>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Enter stock tickers above to analyze their latest annual reports and get AI-powered investment recommendations.
                </p>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-slate-500">Try analyzing:</span>
                <button
                  onClick={() => {
                    setTickers('AAPL, NVDA, MSFT')
                    setSelectedTickers(['AAPL', 'NVDA', 'MSFT'])
                  }}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-mono transition-colors"
                >
                  AAPL, NVDA, MSFT
                </button>
              </div>
            </div>
          )}

          {/* Results */}
          {!loading && !error && result && (
            <div className="space-y-5">
              {/* Comparative Overview (if multiple stocks) */}
              {stocks.length > 1 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <TbChartLine className="w-4 h-4 text-emerald-400" />
                    Comparative Overview
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {stocks.map((stock, i) => (
                      <Card key={stock?.ticker ?? i} className="bg-slate-800/40 border-slate-700/40 hover:border-slate-600/60 transition-all cursor-pointer" onClick={() => {
                        const ticker = stock?.ticker ?? ''
                        if (ticker) {
                          setExpandedStocks(prev => ({ ...prev, [ticker]: !prev[ticker] }))
                          const el = document.getElementById(`stock-${ticker}`)
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }
                      }}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-white text-sm">{stock?.ticker ?? '---'}</span>
                              <Badge variant="outline" className={`text-[10px] border px-1.5 py-0 ${getRecommendationStyle(stock?.recommendation ?? '')}`}>
                                {stock?.recommendation ?? 'N/A'}
                              </Badge>
                            </div>
                            <ScoreRing score={stock?.overall_score ?? 0} size="sm" />
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">{stock?.company_name ?? ''}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs font-mono text-slate-300">{stock?.current_price ?? 'N/A'}</span>
                            <span className="text-[10px] text-slate-500 flex items-center gap-1">
                              <FiTarget className="w-2.5 h-2.5" />
                              {stock?.target_price ?? 'N/A'}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Comparative Summary */}
                  {result?.comparative_summary && (
                    <Card className="bg-slate-800/30 border-slate-700/30">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <VscInfo className="w-4 h-4 text-blue-400" />
                          <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Comparative Summary</span>
                        </div>
                        <div className="text-sm text-slate-300 leading-relaxed">
                          {renderMarkdown(result.comparative_summary)}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Individual Stock Cards */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <BiLineChart className="w-4 h-4 text-emerald-400" />
                    Detailed Analysis
                  </h2>
                  {stocks.length > 1 && (
                    <button
                      onClick={() => {
                        const allExpanded = stocks.every(s => expandedStocks[s?.ticker ?? ''])
                        const next: Record<string, boolean> = {}
                        stocks.forEach(s => {
                          if (s?.ticker) next[s.ticker] = !allExpanded
                        })
                        setExpandedStocks(next)
                      }}
                      className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      {stocks.every(s => expandedStocks[s?.ticker ?? '']) ? 'Collapse All' : 'Expand All'}
                    </button>
                  )}
                </div>

                {stocks.map((stock, i) => (
                  <div key={stock?.ticker ?? i} id={`stock-${stock?.ticker ?? i}`}>
                    <StockCard
                      stock={stock}
                      isExpanded={expandedStocks[stock?.ticker ?? ''] ?? true}
                      onToggle={() => {
                        const ticker = stock?.ticker ?? ''
                        if (ticker) {
                          setExpandedStocks(prev => ({ ...prev, [ticker]: !prev[ticker] }))
                        }
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Single stock comparative summary */}
              {stocks.length === 1 && result?.comparative_summary && (
                <Card className="bg-slate-800/30 border-slate-700/30">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <VscInfo className="w-4 h-4 text-blue-400" />
                      <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Overall Conclusion</span>
                    </div>
                    <div className="text-sm text-slate-300 leading-relaxed">
                      {renderMarkdown(result.comparative_summary)}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Disclaimer */}
              {result?.disclaimer && (
                <div className="text-center py-4 border-t border-slate-800/50">
                  <p className="text-[11px] text-slate-600 max-w-3xl mx-auto leading-relaxed">
                    <VscWarning className="w-3 h-3 inline mr-1 relative -top-[1px]" />
                    {result.disclaimer}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Agent Status */}
          <AgentStatusBar loading={loading} />
        </main>
      </div>
    </ErrorBoundary>
  )
}
