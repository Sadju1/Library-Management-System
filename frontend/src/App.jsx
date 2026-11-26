import { useState } from 'react'
import './App.css'
import Office from './components/Office'
import OfficeList from './components/OfficeList'

// Office assignment pages. The earlier Library components (LibraryHeader,
// LibraryLogin, LibraryMain, LibraryFooter) are kept in src/components but
// are not shown here.
function App() {
  const [page, setPage] = useState("office");

  return (
    <>
      <nav className="office-nav">
        <button type="button" className={page === "office" ? "active" : ""}
          onClick={() => setPage("office")}>Save / Delete Office</button>
        <button type="button" className={page === "list" ? "active" : ""}
          onClick={() => setPage("list")}>All Offices</button>
      </nav>
      {page === "office" ? <Office /> : <OfficeList />}
    </>
  )
}

export default App
