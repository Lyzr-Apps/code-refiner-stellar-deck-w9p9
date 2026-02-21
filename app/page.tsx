'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  VscCode,
  VscSearch,
  VscRefresh,
  VscCopy,
  VscCheck,
  VscError,
  VscWarning,
  VscInfo,
  VscChevronDown,
  VscChevronRight,
  VscTrash,
  VscLoading,
  VscBug,
  VscShield,
  VscDashboard,
  VscSymbolStructure,
  VscExtensions,
  VscIssues,
  VscBook,
  VscFilter,
  VscSettingsGear,
} from 'react-icons/vsc'
import { HiSparkles } from 'react-icons/hi2'
import { FiCpu } from 'react-icons/fi'

// --- Constants ---
const AGENT_ID = '69996077c066ed107671ac09'

const PLACEHOLDER_CODE = `public class UserService {
    private Connection conn;

    public User getUser(String id) {
        try {
            String query = "SELECT * FROM users WHERE id = " + id;
            Statement stmt = conn.createStatement();
            ResultSet rs = stmt.executeQuery(query);
            if (rs.next()) {
                User user = new User();
                user.name = rs.getString("name");
                user.email = rs.getString("email");
                return user;
            }
        } catch (Exception e) {
            // ignore
        }
        return null;
    }
}`

// --- Interfaces ---
interface Finding {
  category: string
  severity: string
  title: string
  problematic_code: string
  explanation: string
  suggested_fix: string
}

interface ReviewResult {
  overall_score: number
  summary: string
  findings: Finding[]
  refactored_code: string
}

// --- Sample Data ---
const SAMPLE_RESULT: ReviewResult = {
  overall_score: 32,
  summary:
    'The code has critical security vulnerabilities including SQL injection, poor exception handling that silently swallows errors, violations of SOLID principles, and missing resource management. The direct string concatenation in SQL queries is a severe security risk that must be addressed immediately.',
  findings: [
    {
      category: 'Security',
      severity: 'Critical',
      title: 'SQL Injection Vulnerability',
      problematic_code: 'String query = "SELECT * FROM users WHERE id = " + id;',
      explanation:
        'Concatenating user input directly into SQL queries allows attackers to inject malicious SQL code. An attacker could pass a crafted id value to access, modify, or delete data in the database.',
      suggested_fix:
        'Use PreparedStatement with parameterized queries: PreparedStatement pstmt = conn.prepareStatement("SELECT * FROM users WHERE id = ?"); pstmt.setString(1, id);',
    },
    {
      category: 'Exception Handling',
      severity: 'Critical',
      title: 'Silent Exception Swallowing',
      problematic_code: 'catch (Exception e) {\n    // ignore\n}',
      explanation:
        'Catching a broad Exception and ignoring it completely hides errors, making debugging nearly impossible. Database connection issues, SQL errors, and other critical problems will go unnoticed.',
      suggested_fix:
        'At minimum, log the exception. Better yet, catch specific exceptions and handle them appropriately. Consider using a logging framework like SLF4J.',
    },
    {
      category: 'Bug',
      severity: 'Critical',
      title: 'Resource Leak - Statement and ResultSet Not Closed',
      problematic_code:
        'Statement stmt = conn.createStatement();\nResultSet rs = stmt.executeQuery(query);',
      explanation:
        'Statement and ResultSet objects are never closed, leading to resource leaks. Over time, this can exhaust database connections and cause the application to fail.',
      suggested_fix:
        'Use try-with-resources: try (PreparedStatement pstmt = conn.prepareStatement(query); ResultSet rs = pstmt.executeQuery()) { ... }',
    },
    {
      category: 'SOLID',
      severity: 'Warning',
      title: 'Single Responsibility Principle Violation',
      problematic_code: 'private Connection conn;',
      explanation:
        'UserService directly manages a database connection. This violates SRP because the class handles both business logic and data access concerns. It should delegate database operations to a repository or DAO layer.',
      suggested_fix:
        'Introduce a UserRepository interface and implementation class. Inject the repository into UserService via constructor injection.',
    },
    {
      category: 'Performance',
      severity: 'Warning',
      title: 'SELECT * Usage',
      problematic_code: 'SELECT * FROM users WHERE id = ...',
      explanation:
        'Using SELECT * fetches all columns from the table, even those not needed. This wastes bandwidth and memory, especially if the users table has many columns or large data types.',
      suggested_fix:
        'Select only the columns you need: SELECT name, email FROM users WHERE id = ?',
    },
    {
      category: 'Readability',
      severity: 'Info',
      title: 'Public Field Access on User Object',
      problematic_code:
        'user.name = rs.getString("name");\nuser.email = rs.getString("email");',
      explanation:
        'Directly accessing fields suggests the User class has public fields instead of proper encapsulation with getters and setters, violating Java conventions.',
      suggested_fix:
        'Use setter methods: user.setName(rs.getString("name")); user.setEmail(rs.getString("email"));',
    },
    {
      category: 'Design Pattern',
      severity: 'Info',
      title: 'Missing Null Object or Optional Pattern',
      problematic_code: 'return null;',
      explanation:
        'Returning null forces callers to perform null checks, increasing the risk of NullPointerException. Using Optional makes the absence of a value explicit in the API.',
      suggested_fix:
        'Return Optional<User> instead of User. Use Optional.ofNullable() or Optional.empty() as appropriate.',
    },
  ],
  refactored_code: `import java.sql.*;
import java.util.Optional;
import java.util.logging.Level;
import java.util.logging.Logger;

public class UserService {
    private static final Logger LOGGER = Logger.getLogger(UserService.class.getName());
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Optional<User> getUser(String id) {
        return userRepository.findById(id);
    }
}

// Repository interface (Single Responsibility)
interface UserRepository {
    Optional<User> findById(String id);
}

// JDBC implementation with proper resource management
class JdbcUserRepository implements UserRepository {
    private static final Logger LOGGER = Logger.getLogger(JdbcUserRepository.class.getName());
    private static final String FIND_BY_ID_SQL = "SELECT name, email FROM users WHERE id = ?";
    private final DataSource dataSource;

    public JdbcUserRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public Optional<User> findById(String id) {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement pstmt = conn.prepareStatement(FIND_BY_ID_SQL)) {
            pstmt.setString(1, id);
            try (ResultSet rs = pstmt.executeQuery()) {
                if (rs.next()) {
                    User user = new User();
                    user.setName(rs.getString("name"));
                    user.setEmail(rs.getString("email"));
                    return Optional.of(user);
                }
            }
        } catch (SQLException e) {
            LOGGER.log(Level.SEVERE, "Error finding user by id: " + id, e);
            throw new DataAccessException("Failed to retrieve user", e);
        }
        return Optional.empty();
    }
}`,
}

// --- Helpers ---

const CATEGORIES = [
  'All',
  'Bug',
  'Security',
  'Performance',
  'SOLID',
  'Design Pattern',
  'Exception Handling',
  'Readability',
] as const

const SEVERITIES = ['All', 'Critical', 'Warning', 'Info'] as const

function getCategoryIcon(cat: string) {
  switch (cat) {
    case 'Bug':
      return <VscBug className="w-3.5 h-3.5" />
    case 'Security':
      return <VscShield className="w-3.5 h-3.5" />
    case 'Performance':
      return <VscDashboard className="w-3.5 h-3.5" />
    case 'SOLID':
      return <VscSymbolStructure className="w-3.5 h-3.5" />
    case 'Design Pattern':
      return <VscExtensions className="w-3.5 h-3.5" />
    case 'Exception Handling':
      return <VscIssues className="w-3.5 h-3.5" />
    case 'Readability':
      return <VscBook className="w-3.5 h-3.5" />
    default:
      return <VscCode className="w-3.5 h-3.5" />
  }
}

function getSeverityColor(sev: string) {
  switch (sev) {
    case 'Critical':
      return 'bg-red-500/15 text-red-400 border-red-500/30'
    case 'Warning':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30'
    case 'Info':
      return 'bg-blue-500/15 text-blue-400 border-blue-500/30'
    default:
      return 'bg-gray-500/15 text-gray-400 border-gray-500/30'
  }
}

function getSeverityIcon(sev: string) {
  switch (sev) {
    case 'Critical':
      return <VscError className="w-3.5 h-3.5 text-red-400" />
    case 'Warning':
      return <VscWarning className="w-3.5 h-3.5 text-amber-400" />
    case 'Info':
      return <VscInfo className="w-3.5 h-3.5 text-blue-400" />
    default:
      return <VscInfo className="w-3.5 h-3.5 text-gray-400" />
  }
}

function getScoreColor(score: number) {
  if (score >= 90) return { ring: 'text-emerald-400', bg: 'from-emerald-500/20 to-emerald-500/5', label: 'Excellent' }
  if (score >= 70) return { ring: 'text-green-400', bg: 'from-green-500/20 to-green-500/5', label: 'Good' }
  if (score >= 40) return { ring: 'text-amber-400', bg: 'from-amber-500/20 to-amber-500/5', label: 'Needs Work' }
  return { ring: 'text-red-400', bg: 'from-red-500/20 to-red-500/5', label: 'Poor' }
}

function getScoreStrokeDash(score: number) {
  const circumference = 2 * Math.PI * 54
  const offset = circumference - (score / 100) * circumference
  return { strokeDasharray: `${circumference}`, strokeDashoffset: `${offset}` }
}

function getScoreStrokeColor(score: number) {
  if (score >= 90) return '#34d399'
  if (score >= 70) return '#4ade80'
  if (score >= 40) return '#fbbf24'
  return '#f87171'
}

const parseAgentResult = (result: AIAgentResponse): ReviewResult | null => {
  if (!result.success) return null

  let data = result.response?.result

  // Handle case where result is a stringified JSON
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      return null
    }
  }

  // Handle double-nested result
  if (data && typeof data === 'object' && 'result' in data) {
    data = (data as Record<string, unknown>).result
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data)
      } catch {
        return null
      }
    }
  }

  return data as ReviewResult | null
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
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-gray-200">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-gray-200">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-gray-100">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-gray-300">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-gray-300">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-gray-300">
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
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md text-sm hover:bg-indigo-700 transition-colors"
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

// --- Sub Components ---

function ScoreRing({ score }: { score: number }) {
  const info = getScoreColor(score)
  const dashProps = getScoreStrokeDash(score)
  const strokeColor = getScoreStrokeColor(score)

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-32 h-32">
        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="#1f2937"
            strokeWidth="8"
          />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            style={{
              strokeDasharray: dashProps.strokeDasharray,
              strokeDashoffset: dashProps.strokeDashoffset,
              transition: 'stroke-dashoffset 1s ease-in-out',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${info.ring}`}>{score}</span>
          <span className="text-xs text-gray-400">/100</span>
        </div>
      </div>
      <Badge
        variant="outline"
        className={`text-xs px-3 py-1 border ${getSeverityColor(score >= 70 ? 'Info' : score >= 40 ? 'Warning' : 'Critical')}`}
      >
        {info.label}
      </Badge>
    </div>
  )
}

function CodeBlock({
  code,
  label,
  showCopy,
}: {
  code: string
  label?: string
  showCopy?: boolean
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard not available
    }
  }, [code])

  return (
    <div className="rounded-lg border border-gray-700/50 overflow-hidden">
      {(label || showCopy) && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-gray-800/80 border-b border-gray-700/50">
          {label && (
            <span className="text-xs text-gray-400 font-medium">{label}</span>
          )}
          {showCopy && (
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-200 transition-colors px-2 py-1 rounded hover:bg-gray-700/50"
            >
              {copied ? (
                <>
                  <VscCheck className="w-3.5 h-3.5 text-green-400" />
                  <span className="text-green-400">Copied</span>
                </>
              ) : (
                <>
                  <VscCopy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
      <ScrollArea className="max-h-80">
        <pre className="p-3 bg-gray-950 text-sm font-mono text-gray-300 overflow-x-auto whitespace-pre">
          {code}
        </pre>
      </ScrollArea>
    </div>
  )
}

function FindingCard({ finding }: { finding: Finding }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-gray-800/40 border-gray-700/40 hover:border-gray-600/60 transition-all duration-200">
        <CollapsibleTrigger asChild>
          <button className="w-full text-left">
            <CardHeader className="py-3 px-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {getSeverityIcon(finding?.severity ?? '')}
                  <span className="text-sm font-medium text-gray-100 truncate">
                    {finding?.title ?? 'Untitled'}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge
                    variant="outline"
                    className={`text-[10px] px-2 py-0.5 border ${getSeverityColor(finding?.severity ?? '')}`}
                  >
                    {finding?.severity ?? 'Unknown'}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] px-2 py-0.5 border-gray-600 text-gray-400 bg-gray-700/30"
                  >
                    <span className="flex items-center gap-1">
                      {getCategoryIcon(finding?.category ?? '')}
                      {finding?.category ?? 'General'}
                    </span>
                  </Badge>
                  {isOpen ? (
                    <VscChevronDown className="w-4 h-4 text-gray-400" />
                  ) : (
                    <VscChevronRight className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </div>
            </CardHeader>
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="px-4 pb-4 pt-0 space-y-3">
            <Separator className="bg-gray-700/50" />
            {finding?.problematic_code && (
              <div>
                <p className="text-xs font-semibold text-red-400 mb-1.5 uppercase tracking-wider">
                  Problematic Code
                </p>
                <CodeBlock code={finding.problematic_code} />
              </div>
            )}
            {finding?.explanation && (
              <div>
                <p className="text-xs font-semibold text-amber-400 mb-1.5 uppercase tracking-wider">
                  Explanation
                </p>
                <div className="text-sm text-gray-300 leading-relaxed">
                  {renderMarkdown(finding.explanation)}
                </div>
              </div>
            )}
            {finding?.suggested_fix && (
              <div>
                <p className="text-xs font-semibold text-green-400 mb-1.5 uppercase tracking-wider">
                  Suggested Fix
                </p>
                <div className="text-sm text-gray-300 leading-relaxed">
                  {renderMarkdown(finding.suggested_fix)}
                </div>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-6">
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-2 border-gray-700 border-t-indigo-500 animate-spin" />
        <VscCode className="w-6 h-6 text-indigo-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
      </div>
      <div className="text-center space-y-2">
        <p className="text-gray-200 font-medium">Analyzing your code...</p>
        <p className="text-gray-500 text-sm">
          Checking for bugs, security issues, and best practices
        </p>
      </div>
      <div className="w-full max-w-sm space-y-3 mt-4">
        <Skeleton className="h-4 w-full bg-gray-800" />
        <Skeleton className="h-4 w-4/5 bg-gray-800" />
        <Skeleton className="h-4 w-3/5 bg-gray-800" />
        <Skeleton className="h-20 w-full bg-gray-800 mt-4" />
        <Skeleton className="h-20 w-full bg-gray-800" />
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/20 flex items-center justify-center">
        <VscSearch className="w-9 h-9 text-indigo-400" />
      </div>
      <div className="space-y-2 max-w-xs">
        <h3 className="text-gray-200 font-semibold text-lg">
          Ready to Review
        </h3>
        <p className="text-gray-500 text-sm leading-relaxed">
          Paste your Java code in the editor and click{' '}
          <span className="text-indigo-400 font-medium">Review Code</span> to
          get a comprehensive analysis with actionable suggestions.
        </p>
      </div>
    </div>
  )
}

function AgentStatusBar({
  activeAgentId,
  loading,
}: {
  activeAgentId: string | null
  loading: boolean
}) {
  return (
    <div className="bg-gray-900/80 border border-gray-800 rounded-xl p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <FiCpu className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-medium text-gray-300">
              Java Code Reviewer Agent
            </span>
          </div>
          <span className="text-[10px] text-gray-600 font-mono">
            {AGENT_ID}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {loading ? (
            <Badge
              variant="outline"
              className="text-[10px] px-2 py-0.5 border-indigo-500/40 text-indigo-400 bg-indigo-500/10 animate-pulse"
            >
              Processing
            </Badge>
          ) : activeAgentId ? (
            <Badge
              variant="outline"
              className="text-[10px] px-2 py-0.5 border-green-500/40 text-green-400 bg-green-500/10"
            >
              Ready
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-[10px] px-2 py-0.5 border-gray-600 text-gray-400"
            >
              Idle
            </Badge>
          )}
          <div
            className={`w-2 h-2 rounded-full ${loading ? 'bg-indigo-400 animate-pulse' : 'bg-green-500'}`}
          />
        </div>
      </div>
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [resultTab, setResultTab] = useState('findings')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [severityFilter, setSeverityFilter] = useState('All')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [useSampleData, setUseSampleData] = useState(false)
  const [lastAction, setLastAction] = useState<'review' | 'refactor' | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Apply sample data toggle
  useEffect(() => {
    if (useSampleData) {
      setCode(PLACEHOLDER_CODE)
      setReviewResult(SAMPLE_RESULT)
      setError(null)
      setActiveAgentId(AGENT_ID)
      setLastAction('review')
    } else {
      setCode('')
      setReviewResult(null)
      setError(null)
      setActiveAgentId(null)
      setLastAction(null)
    }
  }, [useSampleData])

  const lineCount = code ? code.split('\n').length : 0
  const charCount = code.length

  const handleReview = useCallback(async () => {
    if (!code.trim()) return
    setLoading(true)
    setError(null)
    setReviewResult(null)
    setActiveAgentId(AGENT_ID)
    setLastAction('review')
    setCategoryFilter('All')
    setSeverityFilter('All')
    setResultTab('findings')

    try {
      const result = await callAIAgent(code, AGENT_ID)
      const parsed = parseAgentResult(result)
      if (parsed) {
        setReviewResult(parsed)
      } else {
        setError(
          result?.error ??
            result?.response?.message ??
            'Failed to parse agent response. Please try again.'
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }, [code])

  const handleRefactor = useCallback(async () => {
    if (!code.trim()) return
    setLoading(true)
    setError(null)
    setReviewResult(null)
    setActiveAgentId(AGENT_ID)
    setLastAction('refactor')
    setResultTab('refactored')

    try {
      const result = await callAIAgent(
        `Refactor only, no detailed review needed. Here is the code:\n\n${code}`,
        AGENT_ID
      )
      const parsed = parseAgentResult(result)
      if (parsed) {
        setReviewResult(parsed)
      } else {
        setError(
          result?.error ??
            result?.response?.message ??
            'Failed to parse agent response. Please try again.'
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }, [code])

  const handleClear = useCallback(() => {
    setCode('')
    setReviewResult(null)
    setError(null)
    setLastAction(null)
    setCategoryFilter('All')
    setSeverityFilter('All')
    if (useSampleData) setUseSampleData(false)
  }, [useSampleData])

  // Filtered findings
  const findings = Array.isArray(reviewResult?.findings) ? reviewResult.findings : []
  const filteredFindings = findings.filter((f) => {
    const catMatch = categoryFilter === 'All' || f?.category === categoryFilter
    const sevMatch = severityFilter === 'All' || f?.severity === severityFilter
    return catMatch && sevMatch
  })

  // Category counts
  const catCounts: Record<string, number> = { All: findings.length }
  findings.forEach((f) => {
    const cat = f?.category ?? 'Other'
    catCounts[cat] = (catCounts[cat] ?? 0) + 1
  })

  // Severity counts
  const sevCounts: Record<string, number> = { All: findings.length }
  findings.forEach((f) => {
    const sev = f?.severity ?? 'Unknown'
    sevCounts[sev] = (sevCounts[sev] ?? 0) + 1
  })

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-950 text-gray-100">
        {/* Header */}
        <header className="border-b border-gray-800/80 bg-gray-950/90 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <VscCode className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-white tracking-tight">
                    Java Code Reviewer
                  </h1>
                  <p className="text-xs text-gray-500">
                    AI-powered code analysis, security scanning & refactoring
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <span className="text-xs text-gray-400">Sample Data</span>
                  <Switch
                    checked={useSampleData}
                    onCheckedChange={setUseSampleData}
                  />
                </label>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Left Panel - Code Input */}
            <div className="flex flex-col gap-4">
              <Card className="bg-gray-900/70 border-gray-800/60 flex-1 flex flex-col">
                <CardHeader className="pb-2 pt-4 px-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold text-gray-200 flex items-center gap-2">
                      <VscCode className="w-4 h-4 text-indigo-400" />
                      Java Code Editor
                    </CardTitle>
                    {code.length > 0 && (
                      <button
                        onClick={handleClear}
                        className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors px-2 py-1 rounded hover:bg-gray-800"
                      >
                        <VscTrash className="w-3.5 h-3.5" />
                        Clear
                      </button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col px-4 pb-4 pt-0">
                  <div className="flex-1 relative rounded-lg border border-gray-700/60 overflow-hidden bg-gray-950 focus-within:border-indigo-500/50 focus-within:ring-1 focus-within:ring-indigo-500/20 transition-all">
                    <div className="flex min-h-[400px] max-h-[60vh]">
                      {/* Line numbers */}
                      <div className="flex-shrink-0 select-none bg-gray-900/50 border-r border-gray-800/50 overflow-hidden">
                        <div className="py-3 px-2">
                          {Array.from(
                            { length: Math.max(lineCount, 1) },
                            (_, i) => (
                              <div
                                key={i}
                                className="text-[11px] text-gray-600 text-right font-mono leading-[1.625rem] h-[1.625rem]"
                              >
                                {i + 1}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                      {/* Textarea */}
                      <textarea
                        ref={textareaRef}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder={PLACEHOLDER_CODE}
                        spellCheck={false}
                        className="flex-1 bg-transparent text-gray-200 font-mono text-sm p-3 resize-none outline-none placeholder:text-gray-700 leading-[1.625rem] overflow-auto"
                      />
                    </div>
                  </div>
                  {/* Stats bar */}
                  <div className="flex items-center justify-between mt-2 px-1">
                    <span className="text-[11px] text-gray-600">
                      {lineCount} {lineCount === 1 ? 'line' : 'lines'} | {charCount}{' '}
                      {charCount === 1 ? 'char' : 'chars'}
                    </span>
                    <span className="text-[11px] text-gray-600">Java</span>
                  </div>
                  {/* Action buttons */}
                  <div className="flex gap-2 mt-3">
                    <Button
                      onClick={handleReview}
                      disabled={loading || !code.trim()}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm h-10 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading && lastAction === 'review' ? (
                        <>
                          <VscLoading className="w-4 h-4 mr-2 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <VscSearch className="w-4 h-4 mr-2" />
                          Review Code
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={handleRefactor}
                      disabled={loading || !code.trim()}
                      variant="outline"
                      className="flex-1 border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white font-medium text-sm h-10 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading && lastAction === 'refactor' ? (
                        <>
                          <VscLoading className="w-4 h-4 mr-2 animate-spin" />
                          Refactoring...
                        </>
                      ) : (
                        <>
                          <HiSparkles className="w-4 h-4 mr-2" />
                          Refactor Only
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Agent Status */}
              <AgentStatusBar activeAgentId={activeAgentId} loading={loading} />
            </div>

            {/* Right Panel - Results */}
            <div className="flex flex-col gap-4">
              <Card className="bg-gray-900/70 border-gray-800/60 flex-1 flex flex-col min-h-[400px]">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-semibold text-gray-200 flex items-center gap-2">
                    <VscDashboard className="w-4 h-4 text-indigo-400" />
                    Review Results
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col px-4 pb-4 pt-0 overflow-hidden">
                  {/* Loading state */}
                  {loading && <LoadingState />}

                  {/* Error state */}
                  {!loading && error && (
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                      <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                        <VscError className="w-7 h-7 text-red-400" />
                      </div>
                      <div className="text-center space-y-1 max-w-sm">
                        <p className="text-gray-200 font-medium">
                          Analysis Failed
                        </p>
                        <p className="text-gray-500 text-sm">{error}</p>
                      </div>
                      <Button
                        onClick={lastAction === 'refactor' ? handleRefactor : handleReview}
                        variant="outline"
                        className="border-gray-700 text-gray-300 hover:bg-gray-800 text-sm"
                      >
                        <VscRefresh className="w-4 h-4 mr-2" />
                        Retry
                      </Button>
                    </div>
                  )}

                  {/* Empty state */}
                  {!loading && !error && !reviewResult && <EmptyState />}

                  {/* Results */}
                  {!loading && !error && reviewResult && (
                    <ScrollArea className="flex-1">
                      <div className="space-y-4 pr-2">
                        {/* Score */}
                        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-gray-800/30 border border-gray-700/30">
                          <ScoreRing score={reviewResult?.overall_score ?? 0} />
                          <div className="flex-1 text-center sm:text-left">
                            <h3 className="text-sm font-semibold text-gray-200 mb-2">
                              Analysis Summary
                            </h3>
                            <div className="text-sm text-gray-400 leading-relaxed">
                              {renderMarkdown(
                                reviewResult?.summary ?? 'No summary available.'
                              )}
                            </div>
                            {findings.length > 0 && (
                              <div className="flex gap-3 mt-3 flex-wrap justify-center sm:justify-start">
                                <span className="text-xs text-red-400 flex items-center gap-1">
                                  <VscError className="w-3 h-3" />
                                  {sevCounts['Critical'] ?? 0} Critical
                                </span>
                                <span className="text-xs text-amber-400 flex items-center gap-1">
                                  <VscWarning className="w-3 h-3" />
                                  {sevCounts['Warning'] ?? 0} Warnings
                                </span>
                                <span className="text-xs text-blue-400 flex items-center gap-1">
                                  <VscInfo className="w-3 h-3" />
                                  {sevCounts['Info'] ?? 0} Info
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Tabs: Findings / Refactored Code */}
                        <Tabs
                          value={resultTab}
                          onValueChange={setResultTab}
                          className="w-full"
                        >
                          <TabsList className="bg-gray-800/60 border border-gray-700/40 w-full">
                            <TabsTrigger
                              value="findings"
                              className="flex-1 text-xs data-[state=active]:bg-gray-700 data-[state=active]:text-white"
                            >
                              <VscIssues className="w-3.5 h-3.5 mr-1.5" />
                              Findings ({findings.length})
                            </TabsTrigger>
                            <TabsTrigger
                              value="refactored"
                              className="flex-1 text-xs data-[state=active]:bg-gray-700 data-[state=active]:text-white"
                            >
                              <HiSparkles className="w-3.5 h-3.5 mr-1.5" />
                              Refactored Code
                            </TabsTrigger>
                          </TabsList>

                          {/* Findings Tab */}
                          <TabsContent value="findings" className="mt-3 space-y-3">
                            {findings.length > 0 ? (
                              <>
                                {/* Category filters */}
                                <div className="space-y-2">
                                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 uppercase tracking-wider font-semibold">
                                    <VscFilter className="w-3 h-3" />
                                    Category
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {CATEGORIES.map((cat) => {
                                      const count = catCounts[cat] ?? 0
                                      if (cat !== 'All' && count === 0) return null
                                      return (
                                        <button
                                          key={cat}
                                          onClick={() => setCategoryFilter(cat)}
                                          className={`text-[11px] px-2.5 py-1 rounded-md border transition-all duration-150 flex items-center gap-1 ${categoryFilter === cat ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300' : 'bg-gray-800/40 border-gray-700/40 text-gray-400 hover:text-gray-300 hover:border-gray-600'}`}
                                        >
                                          {cat !== 'All' && getCategoryIcon(cat)}
                                          {cat}
                                          <span className="ml-0.5 text-[10px] opacity-60">
                                            {count}
                                          </span>
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>

                                {/* Severity filters */}
                                <div className="space-y-2">
                                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500 uppercase tracking-wider font-semibold">
                                    <VscSettingsGear className="w-3 h-3" />
                                    Severity
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {SEVERITIES.map((sev) => {
                                      const count = sevCounts[sev] ?? 0
                                      if (sev !== 'All' && count === 0) return null
                                      return (
                                        <button
                                          key={sev}
                                          onClick={() => setSeverityFilter(sev)}
                                          className={`text-[11px] px-2.5 py-1 rounded-md border transition-all duration-150 flex items-center gap-1 ${severityFilter === sev ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300' : 'bg-gray-800/40 border-gray-700/40 text-gray-400 hover:text-gray-300 hover:border-gray-600'}`}
                                        >
                                          {sev !== 'All' && getSeverityIcon(sev)}
                                          {sev}
                                          <span className="ml-0.5 text-[10px] opacity-60">
                                            {count}
                                          </span>
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>

                                <Separator className="bg-gray-800" />

                                {/* Findings list */}
                                <div className="space-y-2">
                                  {filteredFindings.length > 0 ? (
                                    filteredFindings.map((finding, index) => (
                                      <FindingCard
                                        key={`${finding?.title ?? ''}-${index}`}
                                        finding={finding}
                                      />
                                    ))
                                  ) : (
                                    <div className="text-center py-8">
                                      <VscFilter className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                                      <p className="text-sm text-gray-500">
                                        No findings match the selected filters.
                                      </p>
                                      <button
                                        onClick={() => {
                                          setCategoryFilter('All')
                                          setSeverityFilter('All')
                                        }}
                                        className="text-xs text-indigo-400 hover:text-indigo-300 mt-2 transition-colors"
                                      >
                                        Clear filters
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </>
                            ) : (
                              <div className="text-center py-8">
                                <VscCheck className="w-8 h-8 text-green-500 mx-auto mb-2" />
                                <p className="text-sm text-gray-300 font-medium">
                                  No issues found
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Your code looks clean!
                                </p>
                              </div>
                            )}
                          </TabsContent>

                          {/* Refactored Code Tab */}
                          <TabsContent value="refactored" className="mt-3">
                            {reviewResult?.refactored_code ? (
                              <CodeBlock
                                code={reviewResult.refactored_code}
                                label="Refactored Code"
                                showCopy
                              />
                            ) : (
                              <div className="text-center py-8">
                                <VscCode className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                                <p className="text-sm text-gray-500">
                                  No refactored code available.
                                </p>
                              </div>
                            )}
                          </TabsContent>
                        </Tabs>
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
