import { useState, useEffect } from 'react';
import DashboardLayout from './DashboardLayout';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function AdminPanel() {
  const { logout } = useAuth();
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [users, setUsers] = useState([]);
  const [links, setLinks] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [selectors, setSelectors] = useState([]);
  
  // Form states - Users
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    username: '',
    email: '',
    password: '',
    company_id: '',
    can_access_wallet: true,
    can_access_analytics: false,
    can_access_pos: false
  });
  
  // Form states - Links
  const [editingLink, setEditingLink] = useState(null);
  const [linkForm, setLinkForm] = useState({
    name: '',
    url: '',
    selector_id: '',
    company_id: ''
  });
  
  // Form states - Selectors
  const [editingSelector, setEditingSelector] = useState(null);
  const [selectorForm, setSelectorForm] = useState({
    name: '',
    redirect_url: ''
  });
  
  // Form states - Companies
  const [companyForm, setCompanyForm] = useState({
    name: '',
    description: ''
  });
  
  // Form states - QR Code
  const [qrForm, setQrForm] = useState({
    link_id: '',
    keychain_id: ''
  });
  
  // Form states - Balance
  const [balanceForm, setBalanceForm] = useState({
    user_id: '',
    operation: 'add',
    amount: '',
    description: ''
  });
  
  // Analytics
  const [analyticsLinkId, setAnalyticsLinkId] = useState('');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsType, setAnalyticsType] = useState(null);
  
  // Messages
  const [messages, setMessages] = useState({});
  
  // Filters
  const [linkFilterSelector, setLinkFilterSelector] = useState('');
  
  // QR Code display
  const [qrImageUrl, setQrImageUrl] = useState(null);
  const [qrDownloadLinks, setQrDownloadLinks] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [companiesData, usersData, selectorsData, linksData] = await Promise.all([
        api.get('/api/admin/companies'),
        api.get('/api/admin/users'),
        api.get('/api/admin/selectors'),
        api.get('/api/admin/links-with-qr')
      ]);
      setCompanies(companiesData);
      setUsers(usersData);
      setSelectors(selectorsData);
      setLinks(linksData);
    } catch (error) {
      console.error('Error loading admin data:', error);
      showMessage('load', `Errore: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (key, text, type = 'success') => {
    setMessages(prev => ({ ...prev, [key]: { text, type } }));
    setTimeout(() => {
      setMessages(prev => {
        const newMsgs = { ...prev };
        delete newMsgs[key];
        return newMsgs;
      });
    }, 5000);
  };

  // ========== USER MANAGEMENT ==========
  const handleUserSubmit = async (e) => {
    e.preventDefault();
    try {
      const userData = {
        username: userForm.username,
        email: userForm.email,
        role: 'user',
        company_id: userForm.can_access_analytics && userForm.company_id ? parseInt(userForm.company_id) : null,
        can_access_wallet: userForm.can_access_wallet,
        can_access_analytics: userForm.can_access_analytics,
        can_access_pos: userForm.can_access_pos
      };

      if (editingUser) {
        if (userForm.password) {
          userData.password = userForm.password;
        }
        await api.put(`/api/admin/users/${editingUser.id}`, userData);
        showMessage('user', `Utente "${userData.username}" aggiornato!`);
      } else {
        userData.password = userForm.password;
        await api.post('/api/admin/users', userData);
        showMessage('user', `Utente "${userData.username}" creato!`);
      }
      
      resetUserForm();
      loadDashboardData();
    } catch (error) {
      showMessage('user', `Errore: ${error.message}`, 'error');
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setUserForm({
      username: user.username,
      email: user.email,
      password: '',
      company_id: user.company_id || '',
      can_access_wallet: user.can_access_wallet,
      can_access_analytics: user.can_access_analytics,
      can_access_pos: user.can_access_pos
    });
  };

  const resetUserForm = () => {
    setEditingUser(null);
    setUserForm({
      username: '',
      email: '',
      password: '',
      company_id: '',
      can_access_wallet: true,
      can_access_analytics: false,
      can_access_pos: false
    });
  };

  const handleDeleteUser = async (userId, username) => {
    if (!window.confirm(`Sei sicuro di voler eliminare l'utente "${username}"?`)) return;
    try {
      await api.delete(`/api/admin/users/${userId}`);
      showMessage('user', 'Utente eliminato!');
      loadDashboardData();
    } catch (error) {
      showMessage('user', `Errore: ${error.message}`, 'error');
    }
  };

  // ========== LINK MANAGEMENT ==========
  const handleLinkSubmit = async (e) => {
    e.preventDefault();
    if (!linkForm.url && !linkForm.selector_id) {
      showMessage('link', 'Errore: Devi specificare un URL o un Selettore.', 'error');
      return;
    }

    try {
      const linkData = {
        name: linkForm.name,
        url: linkForm.url || null,
        selector_id: linkForm.selector_id || null,
        company_id: parseInt(linkForm.company_id, 10)
      };

      if (editingLink) {
        await api.put(`/api/admin/links/${editingLink.id}`, linkData);
        showMessage('link', 'Link aggiornato!');
      } else {
        const data = await api.post('/api/admin/links', linkData);
        const redirectUrl = `${window.location.protocol}//${window.location.host}/r/${data.id}`;
        showMessage('link', `Link creato! URL: ${redirectUrl}`);
      }
      
      resetLinkForm();
      loadDashboardData();
    } catch (error) {
      showMessage('link', `Errore: ${error.message}`, 'error');
    }
  };

  const handleEditLink = (link) => {
    setEditingLink(link);
    setLinkForm({
      name: link.name,
      url: link.url || '',
      selector_id: link.selector_id || '',
      company_id: link.company_id || ''
    });
  };

  const resetLinkForm = () => {
    setEditingLink(null);
    setLinkForm({
      name: '',
      url: '',
      selector_id: '',
      company_id: ''
    });
  };

  // ========== SELECTOR MANAGEMENT ==========
  const handleSelectorSubmit = async (e) => {
    e.preventDefault();
    try {
      const selectorData = {
        name: selectorForm.name,
        redirect_url: selectorForm.redirect_url,
        description: ''
      };

      if (editingSelector) {
        await api.put(`/api/admin/selectors/${editingSelector.id}`, selectorData);
        showMessage('selector', 'Selettore aggiornato!');
      } else {
        await api.post('/api/admin/selectors', selectorData);
        showMessage('selector', 'Selettore creato!');
      }
      
      resetSelectorForm();
      loadDashboardData();
    } catch (error) {
      showMessage('selector', `Errore: ${error.message}`, 'error');
    }
  };

  const handleEditSelector = (selector) => {
    setEditingSelector(selector);
    setSelectorForm({
      name: selector.name,
      redirect_url: selector.redirect_url
    });
  };

  const resetSelectorForm = () => {
    setEditingSelector(null);
    setSelectorForm({
      name: '',
      redirect_url: ''
    });
  };

  const handleDeleteSelector = async (selectorId, name) => {
    if (!window.confirm(`Sei sicuro di voler eliminare il selettore "${name}"? I link associati perderanno il reindirizzamento.`)) return;
    try {
      await api.delete(`/api/admin/selectors/${selectorId}`);
      showMessage('selector', 'Selettore eliminato!');
      loadDashboardData();
    } catch (error) {
      showMessage('selector', `Errore: ${error.message}`, 'error');
    }
  };

  // ========== COMPANY MANAGEMENT ==========
  const handleCompanySubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/companies', companyForm);
      showMessage('company', `Azienda "${companyForm.name}" creata!`);
      setCompanyForm({ name: '', description: '' });
      loadDashboardData();
    } catch (error) {
      showMessage('company', `Errore: ${error.message}`, 'error');
    }
  };

  // ========== QR CODE GENERATION ==========
  const handleQrSubmit = async (e) => {
    e.preventDefault();
    if (!qrForm.link_id || !qrForm.keychain_id) {
      showMessage('qr', 'Link e ID Univoco sono obbligatori.', 'error');
      return;
    }

    try {
      const userData = JSON.parse(localStorage.getItem('userData'));
      const qrData = {
        link_id: parseInt(qrForm.link_id, 10),
        keychain_id: qrForm.keychain_id.trim(),
        user_id: userData.id
      };

      await api.post('/api/admin/create-keychain-qr', qrData);
      
      const encodedId = encodeURIComponent(qrForm.keychain_id.trim());
      setQrImageUrl(`/qrcodes/qr_png/${encodedId}.png?${new Date().getTime()}`);
      setQrDownloadLinks({
        png: `/qrcodes/qr_png/${encodedId}.png`,
        svg: `/qrcodes/qr_svg/${encodedId}.svg`,
        '3mf': `/qrcodes/qr_3mf/${encodedId}.3mf`,
        keychainId: qrForm.keychain_id.trim()
      });
      
      showMessage('qr', `QR Code generato e associato al Link ID ${qrForm.link_id}.`);
      setQrForm({ link_id: '', keychain_id: '' });
      loadDashboardData();
    } catch (error) {
      showMessage('qr', `Errore: ${error.message}`, 'error');
    }
  };

  // ========== BALANCE MANAGEMENT ==========
  const handleBalanceSubmit = async (e) => {
    e.preventDefault();
    if (!balanceForm.user_id || !balanceForm.amount || !balanceForm.description) {
      showMessage('balance', 'Tutti i campi sono obbligatori.', 'error');
      return;
    }

    try {
      const adjustmentData = {
        user_id: balanceForm.user_id,
        operation: balanceForm.operation,
        amount: parseFloat(balanceForm.amount),
        description: balanceForm.description
      };
      await api.post('/api/admin/adjust-balance', adjustmentData);
      showMessage('balance', `Operazione (${balanceForm.operation}) di ${balanceForm.amount} TAP avvenuta con successo!`);
      setBalanceForm({ user_id: '', operation: 'add', amount: '', description: '' });
      loadDashboardData();
    } catch (error) {
      showMessage('balance', `Errore: ${error.message}`, 'error');
    }
  };

  const handleZeroBalance = async () => {
    if (!balanceForm.user_id) {
      showMessage('balance', 'Per favore, seleziona un utente prima di azzerare il saldo.', 'error');
      return;
    }
    const selectedUser = users.find(u => u.id === parseInt(balanceForm.user_id));
    if (!window.confirm(`Sei sicuro di voler AZZERARE il saldo di "${selectedUser?.username}"? L'azione è irreversibile.`)) return;
    
    try {
      const adjustmentData = {
        user_id: balanceForm.user_id,
        operation: 'set_zero',
        description: 'Saldo azzerato da admin'
      };
      await api.post('/api/admin/adjust-balance', adjustmentData);
      showMessage('balance', `Saldo di "${selectedUser?.username}" azzerato con successo!`);
      loadDashboardData();
    } catch (error) {
      showMessage('balance', `Errore: ${error.message}`, 'error');
    }
  };

  // ========== ANALYTICS ==========
  const handleViewSummary = async () => {
    if (!analyticsLinkId) {
      alert('Seleziona un link');
      return;
    }
    try {
      const summary = await api.get(`/api/admin/analytics/summary/${analyticsLinkId}`);
      setAnalyticsData(summary);
      setAnalyticsType('summary');
    } catch (error) {
      alert(`Errore: ${error.message}`);
    }
  };

  const handleViewDetail = async () => {
    if (!analyticsLinkId) {
      alert('Seleziona un link');
      return;
    }
    try {
      const detail = await api.get(`/api/admin/analytics/detail/${analyticsLinkId}`);
      setAnalyticsData(detail);
      setAnalyticsType('detail');
    } catch (error) {
      alert(`Errore: ${error.message}`);
    }
  };

  // ========== RESET TEST DATA ==========
  const handleResetTestData = async () => {
    if (!window.confirm('⚠️ ATTENZIONE: Questa operazione eliminerà TUTTI gli utenti (tranne admin), transazioni, analytics e keychains. L\'operazione è IRREVERSIBILE!\n\nSei SICURO di voler procedere?')) return;
    if (!window.confirm('Conferma finale: Sei ASSOLUTAMENTE SICURO?')) return;
    
    try {
      await api.post('/api/admin/reset-test-data');
      showMessage('reset', '✅ Reset completato con successo!');
      setTimeout(() => loadDashboardData(), 1000);
    } catch (error) {
      showMessage('reset', `Errore: ${error.message}`, 'error');
    }
  };

  // Filter links
  const filteredLinks = linkFilterSelector 
    ? links.filter(link => link.selector_id == linkFilterSelector)
    : links;

  // Links without QR for QR form
  const linksWithoutQr = links.filter(link => !link.has_qr_code);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="text-gray-500">Caricamento...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-4 md:p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900">Dashboard Admin</h1>
          <button 
            onClick={logout}
            className="px-4 py-2 bg-red-500 text-white font-semibold rounded-md hover:bg-red-600"
          >
            Logout
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN */}
          <div className="space-y-8 lg:col-span-1">
            
            {/* CREATE LINK */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-semibold mb-4">
                {editingLink ? 'Modifica Link' : 'Crea Nuovo Link'}
              </h2>
              <form onSubmit={handleLinkSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">Nome Link</label>
                  <input
                    type="text"
                    required
                    value={linkForm.name}
                    onChange={(e) => setLinkForm({ ...linkForm, name: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  />
                </div>
                <hr className="border-slate-200" />
                <p className="text-sm font-semibold text-slate-700">Scegli una destinazione:</p>
                <div>
                  <label className="text-sm font-medium text-slate-600">URL di Destinazione (Opzione 1)</label>
                  <input
                    type="url"
                    value={linkForm.url}
                    onChange={(e) => {
                      setLinkForm({ ...linkForm, url: e.target.value, selector_id: '' });
                    }}
                    disabled={!!linkForm.selector_id}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                    placeholder="https://..."
                  />
                </div>
                <div className="flex items-center">
                  <div className="flex-grow border-t border-slate-300"></div>
                  <span className="flex-shrink mx-4 text-slate-400 text-xs">OPPURE</span>
                  <div className="flex-grow border-t border-slate-300"></div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Usa un Selettore (Opzione 2)</label>
                  <select
                    value={linkForm.selector_id}
                    onChange={(e) => {
                      setLinkForm({ ...linkForm, selector_id: e.target.value, url: '' });
                    }}
                    disabled={!!linkForm.url}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  >
                    <option value="">Nessun selettore</option>
                    {selectors.map(s => (
                      <option key={s.id} value={s.id}>{s.name} (→ {s.redirect_url})</option>
                    ))}
                  </select>
                </div>
                <hr className="border-slate-200" />
                <div>
                  <label className="text-sm font-medium text-slate-600">Assegna a Azienda</label>
                  <select
                    required
                    value={linkForm.company_id}
                    onChange={(e) => setLinkForm({ ...linkForm, company_id: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  >
                    <option value="">Seleziona azienda</option>
                    {companies.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex space-x-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 px-4 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700"
                  >
                    {editingLink ? 'Salva Modifiche' : 'Crea Link'}
                  </button>
                  {editingLink && (
                    <button
                      type="button"
                      onClick={resetLinkForm}
                      className="px-4 py-2 bg-slate-400 text-white font-semibold rounded-md hover:bg-slate-500"
                    >
                      Annulla
                    </button>
                  )}
                </div>
              </form>
              {messages.link && (
                <div className={`mt-4 text-center text-sm ${messages.link.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                  {messages.link.text}
                </div>
              )}
            </div>

            {/* GENERATE QR CODE */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-semibold mb-4">Genera QR Code per Link</h2>
              <form onSubmit={handleQrSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">1. Seleziona Link Redirect</label>
                  <select
                    required
                    value={qrForm.link_id}
                    onChange={(e) => setQrForm({ ...qrForm, link_id: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  >
                    <option value="">Seleziona un link...</option>
                    {linksWithoutQr.map(link => (
                      <option key={link.id} value={link.id}>{link.id}: {link.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">2. ID Univoco per QR (es. 001, Ospite)</label>
                  <input
                    type="text"
                    required
                    value={qrForm.keychain_id}
                    onChange={(e) => setQrForm({ ...qrForm, keychain_id: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                    placeholder="Inserisci l'ID (univoco)"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 px-4 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700"
                >
                  Genera QR e Associa al Link
                </button>
              </form>
              <div className="mt-4 text-center">
                {qrImageUrl && (
                  <>
                    <img src={qrImageUrl} alt="QR Code Generato" className="mx-auto my-4 border border-slate-300 max-w-[150px]" />
                    {qrDownloadLinks && (
                      <div className="flex justify-center space-x-2 my-4">
                        <a
                          href={qrDownloadLinks['3mf']}
                          download={`${qrDownloadLinks.keychainId}.3mf`}
                          className="px-4 py-2 text-white text-sm font-semibold rounded-md bg-indigo-600 hover:bg-indigo-700"
                        >
                          Scarica 3MF
                        </a>
                      </div>
                    )}
                  </>
                )}
                {messages.qr && (
                  <p className={`text-sm ${messages.qr.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                    {messages.qr.text}
                  </p>
                )}
              </div>
            </div>

            {/* MANAGE SELECTORS */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-semibold mb-4">Gestisci Selettori</h2>
              <form onSubmit={handleSelectorSubmit} className="space-y-4 mb-4 border border-blue-200 p-4 rounded-md bg-blue-50">
                <h3 className="text-lg font-semibold">
                  {editingSelector ? 'Modifica Selettore' : 'Crea Nuovo Selettore'}
                </h3>
                <div>
                  <label className="text-sm font-medium text-slate-600">Nome Selettore</label>
                  <input
                    type="text"
                    required
                    value={selectorForm.name}
                    onChange={(e) => setSelectorForm({ ...selectorForm, name: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">URL Reindirizzamento</label>
                  <input
                    type="url"
                    required
                    value={selectorForm.redirect_url}
                    onChange={(e) => setSelectorForm({ ...selectorForm, redirect_url: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                    placeholder="https://..."
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    type="submit"
                    className="w-full py-2 px-4 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700"
                  >
                    {editingSelector ? 'Salva Modifiche' : 'Crea Selettore'}
                  </button>
                  {editingSelector && (
                    <button
                      type="button"
                      onClick={resetSelectorForm}
                      className="w-1/3 py-2 px-4 bg-slate-400 text-white font-semibold rounded-md hover:bg-slate-500"
                    >
                      Annulla
                    </button>
                  )}
                </div>
              </form>
              {messages.selector && (
                <div className={`mt-4 text-center text-sm ${messages.selector.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                  {messages.selector.text}
                </div>
              )}
              <h3 className="text-lg font-semibold mb-3 mt-4">Lista Selettori</h3>
              <div className="border rounded-md max-h-[400px] overflow-y-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Nome</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-200">
                    {selectors.length === 0 ? (
                      <tr>
                        <td colSpan="2" className="text-center text-slate-500 py-4">Nessun selettore creato.</td>
                      </tr>
                    ) : (
                      selectors.map(s => (
                        <tr key={s.id}>
                          <td className="px-4 py-3 text-sm">
                            <div className="font-medium text-slate-700">{s.name}</div>
                            <div className="text-slate-500 text-xs break-all">{s.redirect_url}</div>
                          </td>
                          <td className="px-4 py-3 text-sm space-x-2">
                            <button
                              onClick={() => handleEditSelector(s)}
                              className="text-blue-600 hover:text-blue-800 font-semibold"
                            >
                              Modifica
                            </button>
                            <button
                              onClick={() => handleDeleteSelector(s.id, s.name)}
                              className="text-red-600 hover:text-red-800 font-semibold"
                            >
                              Elimina
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MANAGE BALANCE */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-semibold mb-4">Gestisci Saldo TAP</h2>
              <form onSubmit={handleBalanceSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">Seleziona Utente</label>
                  <select
                    required
                    value={balanceForm.user_id}
                    onChange={(e) => setBalanceForm({ ...balanceForm, user_id: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  >
                    <option value="">Seleziona utente</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.username} ({u.email})</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="balance_operation"
                      value="add"
                      checked={balanceForm.operation === 'add'}
                      onChange={(e) => setBalanceForm({ ...balanceForm, operation: e.target.value })}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="ml-2 text-sm">Ricarica</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="balance_operation"
                      value="subtract"
                      checked={balanceForm.operation === 'subtract'}
                      onChange={(e) => setBalanceForm({ ...balanceForm, operation: e.target.value })}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="ml-2 text-sm">Sottrai</span>
                  </label>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Importo TAP</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={balanceForm.amount}
                    onChange={(e) => setBalanceForm({ ...balanceForm, amount: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600">Descrizione</label>
                  <input
                    type="text"
                    required
                    value={balanceForm.description}
                    onChange={(e) => setBalanceForm({ ...balanceForm, description: e.target.value })}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                    placeholder="Es: Storno, Ricarica manuale..."
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 px-4 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700"
                >
                  Esegui Operazione
                </button>
              </form>
              <div className="border-t border-slate-200 mt-6 pt-4">
                <button
                  onClick={handleZeroBalance}
                  className="w-full py-2 px-4 bg-red-600 text-white font-semibold rounded-md hover:bg-red-700"
                >
                  Azzera Saldo Utente Selezionato
                </button>
              </div>
              {messages.balance && (
                <p className={`mt-4 text-center text-sm ${messages.balance.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                  {messages.balance.text}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-8 lg:col-span-2">
            
            {/* MANAGE LINKS AND QR */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold">Gestione Link e QR Code</h2>
                <div>
                  <label className="text-sm font-medium text-slate-600">Filtra per Selettore:</label>
                  <select
                    value={linkFilterSelector}
                    onChange={(e) => setLinkFilterSelector(e.target.value)}
                    className="px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  >
                    <option value="">Mostra tutti</option>
                    {selectors.map(s => (
                      <option key={s.id} value={s.id}>{s.name} (→ {s.redirect_url})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="border rounded-md max-h-[400px] overflow-y-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Nome</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Destinazione (URL/Selettore)</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Azienda</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">QR Code</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-200">
                    {filteredLinks.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center text-slate-500 py-4">Nessun link trovato.</td>
                      </tr>
                    ) : (
                      filteredLinks.map(link => {
                        const destinationHtml = link.selector_name ? (
                          <span className="font-semibold text-blue-600">Selettore: {link.selector_name}</span>
                        ) : (
                          <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-indigo-600 break-all">
                            {link.url}
                          </a>
                        );
                        const qrHtml = link.has_qr_code && link.keychain_id ? (
                          <a
                            href={`/qrcodes/qr_3mf/${link.keychain_id}.3mf`}
                            download={`${link.keychain_id}.3mf`}
                            className="px-3 py-1 text-sm bg-green-600 text-white font-semibold rounded-md hover:bg-green-700"
                          >
                            Scarica
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Non associato</span>
                        );
                        return (
                          <tr key={link.id}>
                            <td className="px-4 py-3 text-sm font-bold text-slate-700">{link.id}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{link.name}</td>
                            <td className="px-4 py-3 text-sm break-all">{destinationHtml}</td>
                            <td className="px-4 py-3 text-sm text-slate-500">{link.company_name || 'N/D'}</td>
                            <td className="px-4 py-3 text-sm">{qrHtml}</td>
                            <td className="px-4 py-3 text-sm">
                              <button
                                onClick={() => handleEditLink(link)}
                                className="text-blue-600 hover:text-blue-800 font-semibold"
                              >
                                Modifica
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MANAGE USERS */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-semibold mb-4">Gestisci Utenti</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-lg font-semibold mb-3">
                    {editingUser ? 'Modifica Utente' : 'Crea Nuovo Utente'}
                  </h3>
                  <form onSubmit={handleUserSubmit} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600">Username</label>
                      <input
                        type="text"
                        required
                        value={userForm.username}
                        onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                        className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Email</label>
                      <input
                        type="email"
                        required
                        value={userForm.email}
                        onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                        className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Password</label>
                      <input
                        type="password"
                        required={!editingUser}
                        value={userForm.password}
                        onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                        className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                        placeholder={editingUser ? "Lascia vuoto per non modificare" : ""}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Azienda (Opzionale per utenti Wallet)</label>
                      <select
                        value={userForm.company_id}
                        onChange={(e) => setUserForm({ ...userForm, company_id: e.target.value })}
                        className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                      >
                        <option value="">Seleziona azienda</option>
                        {companies.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Permessi Utente</label>
                      <div className="mt-2 space-y-2">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={userForm.can_access_wallet}
                            onChange={(e) => setUserForm({ ...userForm, can_access_wallet: e.target.checked })}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="ml-2 text-sm">Accesso Wallet (Cliente)</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={userForm.can_access_analytics}
                            onChange={(e) => setUserForm({ ...userForm, can_access_analytics: e.target.checked })}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="ml-2 text-sm">Accesso Analytics (Business)</span>
                        </label>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={userForm.can_access_pos}
                            onChange={(e) => setUserForm({ ...userForm, can_access_pos: e.target.checked })}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="ml-2 text-sm">Accesso POS (Venditore)</span>
                        </label>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        type="submit"
                        className="flex-1 py-2 px-4 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700"
                      >
                        {editingUser ? 'Salva Modifiche' : 'Crea Utente'}
                      </button>
                      {editingUser && (
                        <button
                          type="button"
                          onClick={resetUserForm}
                          className="px-4 py-2 bg-slate-400 text-white font-semibold rounded-md hover:bg-slate-500"
                        >
                          Annulla
                        </button>
                      )}
                    </div>
                  </form>
                  {messages.user && (
                    <p className={`mt-4 text-center text-sm ${messages.user.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                      {messages.user.text}
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-3">Lista Utenti Esistenti</h3>
                  <div className="border rounded-md max-h-[400px] overflow-y-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-50 sticky top-0">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Utente</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Permessi</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Azienda</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Saldo TAP</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Azioni</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-200">
                        {users.filter(u => u.role !== 'admin').map(user => {
                          const permissionsBadges = [];
                          if (user.can_access_wallet) permissionsBadges.push(<span key="wallet" className="text-xs font-semibold mr-1 px-2 py-1 rounded-full bg-blue-100 text-blue-800">Wallet</span>);
                          if (user.can_access_analytics) permissionsBadges.push(<span key="analytics" className="text-xs font-semibold mr-1 px-2 py-1 rounded-full bg-purple-100 text-purple-800">Analytics</span>);
                          if (user.can_access_pos) permissionsBadges.push(<span key="pos" className="text-xs font-semibold mr-1 px-2 py-1 rounded-full bg-green-100 text-green-800">POS</span>);
                          return (
                            <tr key={user.id}>
                              <td className="px-4 py-3 text-sm">
                                <div className="font-medium text-slate-700">{user.username}</div>
                                <div className="text-slate-500">{user.email}</div>
                              </td>
                              <td className="px-4 py-3 text-sm">{permissionsBadges}</td>
                              <td className="px-4 py-3 text-sm">{user.company_name || 'N/D'}</td>
                              <td className="px-4 py-3 text-sm font-semibold text-emerald-600">
                                {parseFloat(user.balance_tap || 0).toFixed(2)} TAP
                              </td>
                              <td className="px-4 py-3 text-sm space-x-2">
                                <button
                                  onClick={() => handleEditUser(user)}
                                  className="text-blue-600 hover:text-blue-800 font-semibold"
                                >
                                  Modifica
                                </button>
                                <button
                                  onClick={() => handleDeleteUser(user.id, user.username)}
                                  className="text-red-600 hover:text-red-800 font-semibold"
                                >
                                  Elimina
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* MANAGE COMPANIES */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-semibold mb-4">Gestisci Aziende</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-lg font-semibold">Crea Nuova Azienda</h3>
                  <form onSubmit={handleCompanySubmit} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600">Nome Azienda</label>
                      <input
                        type="text"
                        required
                        value={companyForm.name}
                        onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                        className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Descrizione</label>
                      <input
                        type="text"
                        value={companyForm.description}
                        onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                        className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 px-4 bg-teal-600 text-white font-semibold rounded-md hover:bg-teal-700"
                    >
                      Crea Azienda
                    </button>
                  </form>
                  {messages.company && (
                    <p className={`mt-4 text-center text-sm ${messages.company.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                      {messages.company.text}
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-3">Aziende Esistenti</h3>
                  <div className="border rounded-md max-h-[400px] overflow-y-auto bg-slate-50 p-4 space-y-2">
                    {companies.length === 0 ? (
                      <p className="text-sm text-slate-500">Nessuna azienda.</p>
                    ) : (
                      companies.map(c => (
                        <div key={c.id} className="text-sm text-slate-700">• {c.name}</div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ANALYTICS */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-2xl font-semibold mb-4">Analytics Link</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-600">Seleziona Link</label>
                  <select
                    value={analyticsLinkId}
                    onChange={(e) => setAnalyticsLinkId(e.target.value)}
                    className="w-full px-4 py-2 mt-1 border border-slate-300 rounded-md"
                  >
                    <option value="">Seleziona un link...</option>
                    {links.map(link => (
                      <option key={link.id} value={link.id}>{link.id}: {link.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={handleViewSummary}
                    className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700"
                  >
                    Visualizza Riepilogo
                  </button>
                  <button
                    onClick={handleViewDetail}
                    className="px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700"
                  >
                    Visualizza Dettagli
                  </button>
                </div>
                {analyticsData && (
                  <div className="mt-4 border rounded-md max-h-96 overflow-y-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-50 sticky top-0">
                        <tr>
                          {analyticsType === 'summary' ? (
                            <>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Paese</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Città</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Click Totali</th>
                            </>
                          ) : (
                            <>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">IP</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Paese</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Città</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Click</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Sorgente</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Ultimo Accesso</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-200">
                        {analyticsData.length === 0 ? (
                          <tr>
                            <td colSpan={analyticsType === 'summary' ? 3 : 6} className="text-center text-slate-500 py-4">
                              Nessun dato disponibile
                            </td>
                          </tr>
                        ) : (
                          analyticsData.map((item, idx) => (
                            <tr key={idx}>
                              {analyticsType === 'summary' ? (
                                <>
                                  <td className="px-4 py-3 text-sm">{item.country || 'N/D'}</td>
                                  <td className="px-4 py-3 text-sm">{item.city || 'N/D'}</td>
                                  <td className="px-4 py-3 text-sm font-semibold">{item.total_clicks || 0}</td>
                                </>
                              ) : (
                                <>
                                  <td className="px-4 py-3 text-sm">{item.ip_address || 'N/D'}</td>
                                  <td className="px-4 py-3 text-sm">{item.country || 'N/D'}</td>
                                  <td className="px-4 py-3 text-sm">{item.city || 'N/D'}</td>
                                  <td className="px-4 py-3 text-sm font-semibold">{item.click_count || 0}</td>
                                  <td className="px-4 py-3 text-sm">
                                    <span className={`px-2 py-1 rounded text-xs ${
                                      item.source === 'qr' ? 'bg-green-100 text-green-800' :
                                      item.source === 'nfc' ? 'bg-blue-100 text-blue-800' :
                                      'bg-gray-100 text-gray-800'
                                    }`}>
                                      {item.source || 'nfc'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-sm text-slate-500">
                                    {item.last_seen ? new Date(item.last_seen).toLocaleString('it-IT') : 'N/D'}
                                  </td>
                                </>
                              )}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* RESET TEST DATA */}
            <div className="bg-white rounded-lg shadow p-6 border-2 border-red-300 bg-red-50">
              <h2 className="text-2xl font-semibold mb-4 text-red-800">⚠️ Reset Dati di Test</h2>
              <p className="text-sm text-red-700 mb-4">
                Questa operazione eliminerà tutti gli utenti (tranne admin), transazioni, analytics e keychains. L'operazione è IRREVERSIBILE!
              </p>
              <button
                onClick={handleResetTestData}
                className="w-full py-2 px-4 bg-red-600 text-white font-semibold rounded-md hover:bg-red-700"
              >
                Reset Dati di Test
              </button>
              {messages.reset && (
                <p className={`mt-4 text-center text-sm ${messages.reset.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
                  {messages.reset.text}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
