import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import BooksPage from './pages/BooksPage'
import MembersPage from './pages/MembersPage'
import LoansPage from './pages/LoansPage'
import ReturnPage from './pages/ReturnPage'
import FinesPage from './pages/FinesPage'
import PayPage from './pages/PayPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/books" />} />
          <Route path="/books" element={<BooksPage />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/loans" element={<LoansPage />} />
          <Route path="/return" element={<ReturnPage />} />
          <Route path="/fines" element={<FinesPage />} />
          <Route path="/pay" element={<PayPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App