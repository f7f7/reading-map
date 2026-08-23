import './Toolbar.css'

interface ToolbarProps {
  onAddBook: () => void
}

function Toolbar({ onAddBook }: ToolbarProps) {
  return (
    <div className="toolbar">
      <button className="toolbar__add" onClick={onAddBook}>
        <span className="toolbar__add-icon" aria-hidden>
          +
        </span>
        添加书籍
      </button>
    </div>
  )
}

export default Toolbar
