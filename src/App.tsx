import { useMemo, useState } from 'react'
import Map from './components/Map'
import Toolbar from './components/Toolbar'
import AddBookModal from './components/AddBookModal'
import { useBooks } from './hooks/useBooks'
import { MOCK_BOOKS, generateDensityTestBooks } from './data/mockBooks'
import type { Book } from './types/book'
import './App.css'

/** 读取 URL 的 ?density=N（仅用于阶段 4 排布高密度可视化验证） */
function readDensityParam(): number | null {
  const raw = new URLSearchParams(window.location.search).get('density')
  if (!raw) return null
  const n = parseInt(raw, 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

function App() {
  // 真实数据源：首次运行把 hardcode 书籍播种进 localStorage，之后可编辑并持久化
  const { books, updateBook, addBook } = useBooks(MOCK_BOOKS)

  // 开发期高密度测试：?density=N 时用生成的书籍替换真实数据（仅内存，不持久化）
  const densityN = useMemo(readDensityParam, [])
  const [testBooks, setTestBooks] = useState<Book[] | null>(
    densityN ? generateDensityTestBooks(densityN) : null,
  )

  // 添加书籍弹窗开关
  const [showAdd, setShowAdd] = useState(false)

  const isDensityMode = testBooks !== null
  const effectiveBooks = testBooks ?? books
  const effectiveUpdate = isDensityMode
    ? (id: string, patch: Partial<Book>) =>
        setTestBooks((prev) =>
          prev ? prev.map((b) => (b.id === id ? { ...b, ...patch } : b)) : prev,
        )
    : updateBook

  return (
    <div className="app">
      <Toolbar onAddBook={() => setShowAdd(true)} />
      <Map books={effectiveBooks} onUpdateBook={effectiveUpdate} />
      {showAdd && (
        <AddBookModal onClose={() => setShowAdd(false)} onAdd={addBook} />
      )}
    </div>
  )
}

export default App
