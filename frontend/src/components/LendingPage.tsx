import { useState, useEffect } from 'react';
import { BookOpen, BookCheck, Search, AlertTriangle, RefreshCw } from 'lucide-react';
import * as api from '../api-client';
import type { LendingTransaction, Member, Book, LendingStatus } from '../types';

type TabType = 'issue' | 'return' | 'transactions' | 'overdue';

export default function LendingPage() {
  const [activeTab, setActiveTab] = useState<TabType>('issue');
  const [transactions, setTransactions] = useState<LendingTransaction[]>([]);
  const [overdueTransactions, setOverdueTransactions] = useState<LendingTransaction[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Issue form state
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [bookSearch, setBookSearch] = useState('');
  const [dueDays, setDueDays] = useState(14);

  // Return form state
  const [transactionSearch, setTransactionSearch] = useState('');
  const [selectedTransaction, setSelectedTransaction] = useState<LendingTransaction | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [membersData, booksData, transactionsData, overdueData] = await Promise.all([
        api.getMembers('ACTIVE'),
        api.getBooks(undefined, true),
        api.getTransactions(),
        api.getOverdueTransactions(),
      ]);
      setMembers(membersData);
      setBooks(booksData);
      setTransactions(transactionsData);
      setOverdueTransactions(overdueData);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredMembers = members.filter((m) => {
    if (!memberSearch) return true;
    const query = memberSearch.toLowerCase();
    const name = m.user ? `${m.user.first_name} ${m.user.last_name}`.toLowerCase() : '';
    return m.member_code.toLowerCase().includes(query) || name.includes(query);
  });

  const filteredBooks = books.filter((b) => {
    if (!bookSearch) return true;
    const query = bookSearch.toLowerCase();
    return (
      b.title.toLowerCase().includes(query) ||
      b.isbn.toLowerCase().includes(query) ||
      b.author.toLowerCase().includes(query)
    );
  });

  const issuedTransactions = transactions.filter((t) => t.status === 'ISSUED' || t.status === 'OVERDUE');
  
  const filteredTransactions = issuedTransactions.filter((t) => {
    if (!transactionSearch) return true;
    const query = transactionSearch.toLowerCase();
    return (
      (t.book_isbn && t.book_isbn.toLowerCase().includes(query)) ||
      (t.book_title && t.book_title.toLowerCase().includes(query)) ||
      (t.member_code && t.member_code.toLowerCase().includes(query)) ||
      (t.member_name && t.member_name.toLowerCase().includes(query))
    );
  });

  const handleIssueBook = async () => {
    if (!selectedMember || !selectedBook) {
      setError('Please select both a member and a book');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await api.issueBook({
        member_id: selectedMember.id,
        book_id: selectedBook.id,
        due_days: dueDays,
      });
      setSuccess(`Book "${selectedBook.title}" issued to ${selectedMember.user?.first_name} ${selectedMember.user?.last_name}`);
      setSelectedMember(null);
      setSelectedBook(null);
      setMemberSearch('');
      setBookSearch('');
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue book');
    } finally {
      setLoading(false);
    }
  };

  const handleReturnBook = async () => {
    if (!selectedTransaction) {
      setError('Please select a transaction');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const result = await api.returnBook({
        transaction_id: selectedTransaction.id,
      });
      
      let message = `Book "${selectedTransaction.book_title}" returned successfully`;
      if (result.fine_amount > 0) {
        message += `. Fine: $${Number(result.fine_amount).toFixed(2)}`;
      }
      setSuccess(message);
      setSelectedTransaction(null);
      setTransactionSearch('');
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to return book');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status: LendingStatus) => {
    switch (status) {
      case 'ISSUED':
        return 'badge-info';
      case 'RETURNED':
        return 'badge-success';
      case 'OVERDUE':
        return 'badge-danger';
      case 'LOST':
        return 'badge-warning';
      default:
        return 'badge-gray';
    }
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Lending Operations</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spinner' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="page-content">
        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab ${activeTab === 'issue' ? 'active' : ''}`}
            onClick={() => { setActiveTab('issue'); setError(''); setSuccess(''); }}
          >
            <BookOpen size={16} style={{ marginRight: '8px' }} />
            Issue Book
          </button>
          <button
            className={`tab ${activeTab === 'return' ? 'active' : ''}`}
            onClick={() => { setActiveTab('return'); setError(''); setSuccess(''); }}
          >
            <BookCheck size={16} style={{ marginRight: '8px' }} />
            Return Book
          </button>
          <button
            className={`tab ${activeTab === 'transactions' ? 'active' : ''}`}
            onClick={() => { setActiveTab('transactions'); setError(''); setSuccess(''); }}
          >
            Active Loans ({issuedTransactions.length})
          </button>
          <button
            className={`tab ${activeTab === 'overdue' ? 'active' : ''}`}
            onClick={() => { setActiveTab('overdue'); setError(''); setSuccess(''); }}
          >
            <AlertTriangle size={16} style={{ marginRight: '8px' }} />
            Overdue ({overdueTransactions.length})
          </button>
        </div>

        {/* Issue Book Tab */}
        {activeTab === 'issue' && (
          <div className="grid-2">
            {/* Select Member */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">1. Select Member</h3>
              </div>
              <div className="card-body">
                <div className="search-input-wrapper mb-4">
                  <Search />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Search by name or member code..."
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                  />
                </div>
                
                {selectedMember ? (
                  <div className="alert alert-success">
                    <div>
                      <strong>{selectedMember.user?.first_name} {selectedMember.user?.last_name}</strong>
                      <div className="text-sm">{selectedMember.member_code}</div>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSelectedMember(null)}
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {filteredMembers.slice(0, 10).map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between p-3 border-b cursor-pointer hover:bg-gray-50"
                        onClick={() => setSelectedMember(member)}
                      >
                        <div>
                          <div className="font-medium">
                            {member.user?.first_name} {member.user?.last_name}
                          </div>
                          <div className="text-sm text-gray-500">{member.member_code}</div>
                        </div>
                        <span className="text-sm text-gray-500">
                          Limit: {member.borrowing_limit}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Select Book */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">2. Select Book</h3>
              </div>
              <div className="card-body">
                <div className="search-input-wrapper mb-4">
                  <Search />
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Search by title, author, or ISBN..."
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                  />
                </div>
                
                {selectedBook ? (
                  <div className="alert alert-success">
                    <div>
                      <strong>{selectedBook.title}</strong>
                      <div className="text-sm">{selectedBook.author} • {selectedBook.isbn}</div>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSelectedBook(null)}
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {filteredBooks.filter(b => b.available_copies > 0).slice(0, 10).map((book) => (
                      <div
                        key={book.id}
                        className="flex items-center justify-between p-3 border-b cursor-pointer hover:bg-gray-50"
                        onClick={() => setSelectedBook(book)}
                      >
                        <div>
                          <div className="font-medium">{book.title}</div>
                          <div className="text-sm text-gray-500">{book.author}</div>
                        </div>
                        <span className={`badge ${book.available_copies > 0 ? 'badge-success' : 'badge-danger'}`}>
                          {book.available_copies} available
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Issue Button */}
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div className="card-body flex items-center justify-between">
                <div className="form-group mb-0" style={{ width: '200px' }}>
                  <label className="form-label">Due in (days)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={dueDays}
                    onChange={(e) => setDueDays(parseInt(e.target.value) || 14)}
                    min={1}
                    max={90}
                  />
                </div>
                <button
                  className="btn btn-primary btn-lg"
                  onClick={handleIssueBook}
                  disabled={!selectedMember || !selectedBook || loading}
                >
                  <BookOpen size={20} />
                  Issue Book
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Return Book Tab */}
        {activeTab === 'return' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Find Book to Return</h3>
            </div>
            <div className="card-body">
              <div className="search-input-wrapper mb-4">
                <Search />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search by book title, ISBN, or member..."
                  value={transactionSearch}
                  onChange={(e) => setTransactionSearch(e.target.value)}
                />
              </div>

              {selectedTransaction ? (
                <div className="mb-4">
                  <div className="alert alert-info">
                    <div className="flex-1">
                      <strong>{selectedTransaction.book_title}</strong>
                      <div className="text-sm">
                        ISBN: {selectedTransaction.book_isbn} • 
                        Borrowed by: {selectedTransaction.member_name} ({selectedTransaction.member_code})
                      </div>
                      <div className="text-sm">
                        Issued: {new Date(selectedTransaction.issue_date).toLocaleDateString()} • 
                        Due: {new Date(selectedTransaction.due_date).toLocaleDateString()}
                      </div>
                      {selectedTransaction.status === 'OVERDUE' && (
                        <div className="text-sm text-danger-600 mt-1">
                          ⚠️ This book is overdue. Fine will be calculated.
                        </div>
                      )}
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSelectedTransaction(null)}
                    >
                      Change
                    </button>
                  </div>
                  <button
                    className="btn btn-primary btn-lg"
                    onClick={handleReturnBook}
                    disabled={loading}
                    style={{ width: '100%', marginTop: '16px' }}
                  >
                    <BookCheck size={20} />
                    Process Return
                  </button>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>Member</th>
                        <th>Issue Date</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center text-gray-500">
                            No active loans found
                          </td>
                        </tr>
                      ) : (
                        filteredTransactions.map((t) => (
                          <tr key={t.id}>
                            <td>
                              <div className="font-medium">{t.book_title}</div>
                              <div className="text-xs text-gray-500">{t.book_isbn}</div>
                            </td>
                            <td>
                              <div>{t.member_name}</div>
                              <div className="text-xs text-gray-500">{t.member_code}</div>
                            </td>
                            <td className="text-sm">
                              {new Date(t.issue_date).toLocaleDateString()}
                            </td>
                            <td className="text-sm">
                              {new Date(t.due_date).toLocaleDateString()}
                            </td>
                            <td>
                              <span className={`badge ${getStatusBadgeClass(t.status)}`}>
                                {t.status}
                              </span>
                            </td>
                            <td>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setSelectedTransaction(t)}
                              >
                                Select
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active Transactions Tab */}
        {activeTab === 'transactions' && (
          <div className="card">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Member</th>
                    <th>Issued By</th>
                    <th>Issue Date</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {issuedTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-gray-500">
                        No active loans
                      </td>
                    </tr>
                  ) : (
                    issuedTransactions.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <div className="font-medium">{t.book_title}</div>
                          <div className="text-xs text-gray-500">{t.book_isbn}</div>
                        </td>
                        <td>
                          <div>{t.member_name}</div>
                          <div className="text-xs text-gray-500">{t.member_code}</div>
                        </td>
                        <td className="text-sm">{t.issued_by_name}</td>
                        <td className="text-sm">
                          {new Date(t.issue_date).toLocaleDateString()}
                        </td>
                        <td className="text-sm">
                          {new Date(t.due_date).toLocaleDateString()}
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(t.status)}`}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Overdue Tab */}
        {activeTab === 'overdue' && (
          <div className="card">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Member</th>
                    <th>Due Date</th>
                    <th>Days Overdue</th>
                    <th>Estimated Fine</th>
                  </tr>
                </thead>
                <tbody>
                  {overdueTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-gray-500">
                        No overdue books
                      </td>
                    </tr>
                  ) : (
                    overdueTransactions.map((t) => {
                      const dueDate = new Date(t.due_date);
                      const today = new Date();
                      const daysOverdue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
                      const estimatedFine = daysOverdue * 0.5;
                      
                      return (
                        <tr key={t.id}>
                          <td>
                            <div className="font-medium">{t.book_title}</div>
                            <div className="text-xs text-gray-500">{t.book_isbn}</div>
                          </td>
                          <td>
                            <div>{t.member_name}</div>
                            <div className="text-xs text-gray-500">{t.member_code}</div>
                          </td>
                          <td className="text-sm text-danger-600">
                            {dueDate.toLocaleDateString()}
                          </td>
                          <td>
                            <span className="badge badge-danger">
                              {daysOverdue} days
                            </span>
                          </td>
                          <td className="font-medium text-danger-600">
                            ${estimatedFine.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
