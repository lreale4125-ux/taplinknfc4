import { useState, useEffect, useRef } from 'react';
import DashboardLayout from './DashboardLayout';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Chart } from 'react-chartjs-2';
import { MatrixController, MatrixElement } from 'chartjs-chart-matrix';
import { MapContainer, TileLayer, Circle, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { format, subDays, parseISO } from 'date-fns';
import { it } from 'date-fns/locale/it';

// Registra componenti Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  MatrixController,
  MatrixElement
);

// Fix per icone Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [links, setLinks] = useState([]);
  const [selectedLink, setSelectedLink] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Stats
  const [stats, setStats] = useState({
    activeLinks: 0,
    totalClicks: 0,
    qrClicks: 0,
    nfcClicks: 0,
    uniqueVisitors: 0
  });
  
  // Analytics
  const [analyticsData, setAnalyticsData] = useState(null);
  const [heatmapData, setHeatmapData] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [topCities, setTopCities] = useState([]);
  
  // Filters
  const [dateRange, setDateRange] = useState(7); // 7 o 30 giorni
  const [timeGroupBy, setTimeGroupBy] = useState('day'); // day, week, month
  
  // Chart refs
  const clicksChartRef = useRef(null);
  const heatmapChartRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    loadDashboard();
  }, [user]);

  useEffect(() => {
    if (selectedLink) {
      loadLinkAnalytics(selectedLink.id);
    }
  }, [selectedLink, dateRange, timeGroupBy]);

  const loadDashboard = async () => {
    try {
      if (user?.can_access_analytics || user?.role === 'admin') {
        const linksData = await api.get('/api/user/links');
        const linksList = linksData.links || [];
        setLinks(linksList);

        // Calcola statistiche totali
        const totalClicks = linksList.reduce((sum, link) => sum + (link.total_clicks || 0), 0);
        const uniqueVisitors = linksList.reduce((sum, link) => sum + (link.unique_visitors || 0), 0);
        const qrClicks = linksList.reduce((sum, link) => sum + (link.qr_clicks || 0), 0);
        const nfcClicks = linksList.reduce((sum, link) => sum + (link.nfc_clicks || 0), 0);

        setStats({
          activeLinks: linksList.length,
          totalClicks,
          qrClicks,
          nfcClicks,
          uniqueVisitors: 0 // Non più usato ma mantenuto per compatibilità
        });

        // Seleziona il primo link automaticamente
        if (linksList.length > 0) {
          setSelectedLink(linksList[0]);
        }
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadLinkAnalytics = async (linkId) => {
    if (!linkId) return;
    
    try {
      const { startDate, endDate } = getDateRange(dateRange);
      const query = `?startDate=${startDate}&endDate=${endDate}&groupBy=${timeGroupBy}`;
      
      // Carica analytics
      const analytics = await api.get(`/api/user/analytics/${linkId}${query}`);
      setAnalyticsData(analytics);
      setRecentActivity(analytics.recent_activity || []);

      // NON aggiornare le statistiche quando si seleziona un link
      // Le statistiche rimangono aggregate per tutta l'azienda

      // Carica heatmap
      try {
        const heatmap = await api.get(`/api/user/heatmap/${linkId}?startDate=${startDate}&endDate=${endDate}`);
        setHeatmapData(heatmap || []);
      } catch (e) {
        console.warn('Heatmap not available:', e);
        setHeatmapData([]);
      }

      // Processa dati geografici
      if (analytics.recent_activity) {
        processGeographicData(analytics.recent_activity);
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const processGeographicData = (activities) => {
    const cityClicks = activities.reduce((acc, item) => {
      const city = item.city;
      if (!city || city === 'Sconosciuta') return acc;
      const country = item.country || 'N/A';
      const key = `${city}, ${country}`;
      if (!acc[key]) acc[key] = { clicks: 0, country };
      acc[key].clicks += 1;
      return acc;
    }, {});

    const sortedCities = Object.entries(cityClicks)
      .map(([location, data]) => ({ location, ...data }))
      .sort((a, b) => b.clicks - a.clicks);

    setTopCities(sortedCities.slice(0, 10));
  };

  const getDateRange = (days) => {
    const endDate = new Date();
    const startDate = subDays(endDate, days - 1);
    return {
      startDate: format(startDate, 'yyyy-MM-dd'),
      endDate: format(endDate, 'yyyy-MM-dd')
    };
  };

  const getWeekNumber = (date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  };


  const handleLinkClick = (link) => {
    setSelectedLink(link);
    // NON aggiornare le statistiche - rimangono aggregate per tutta l'azienda
  };

  const filteredLinks = links.filter(link =>
    link.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Prepara dati per grafico click nel tempo - sempre genera dati anche se vuoti
  const prepareClicksOverTimeData = () => {
    const { startDate, endDate } = getDateRange(dateRange);
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    
    // Se non ci sono dati, genera array di zeri
    if (!analyticsData?.clicks_over_time || analyticsData.clicks_over_time.length === 0) {
      const labels = [];
      const clicksData = [];
      let current = new Date(start);
      
      if (timeGroupBy === 'month') {
        current = new Date(start.getFullYear(), start.getMonth(), 1);
        while (current <= end) {
          labels.push(format(current, 'MMMM yyyy', { locale: it }));
          clicksData.push(0);
          current.setMonth(current.getMonth() + 1);
        }
      } else if (timeGroupBy === 'week') {
        // Per settimane, genera tutte le settimane nel range
        let current = new Date(start);
        while (current <= end) {
          const weekNum = getWeekNumber(current);
          const year = current.getFullYear();
          labels.push(`Set. ${weekNum}, ${year}`);
          clicksData.push(0);
          current.setDate(current.getDate() + 7);
        }
      } else {
        while (current <= end) {
          labels.push(format(current, 'd MMM', { locale: it }));
          clicksData.push(0);
          current.setDate(current.getDate() + 1);
        }
      }
      
      return { labels, data: clicksData };
    }

    const data = analyticsData.clicks_over_time;
    const labels = [];
    const clicksData = [];

    if (timeGroupBy === 'month') {
      const { startDate, endDate } = getDateRange(dateRange);
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      let current = new Date(start.getFullYear(), start.getMonth(), 1);
      
      const dataMap = new Map(data.map(item => [item.time_group, item.clicks]));
      
      while (current <= end) {
        const monthStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`;
        labels.push(format(current, 'MMMM yyyy', { locale: it }));
        clicksData.push(dataMap.get(monthStr) || 0);
        current.setMonth(current.getMonth() + 1);
      }
    } else if (timeGroupBy === 'week') {
      // Per settimane, genera tutte le settimane nel range anche se vuote
      const { startDate, endDate } = getDateRange(dateRange);
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      const dataMap = new Map(data.map(item => [item.time_group, item.clicks]));
      
      let current = new Date(start);
      while (current <= end) {
        const weekNum = getWeekNumber(current);
        const year = current.getFullYear();
        const weekKey = `${year}-${weekNum}`;
        labels.push(`Set. ${weekNum}, ${year}`);
        clicksData.push(dataMap.get(weekKey) || 0);
        current.setDate(current.getDate() + 7);
      }
    } else {
      const { startDate, endDate } = getDateRange(dateRange);
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      let current = new Date(start);
      
      const dataMap = new Map(data.map(item => [item.time_group, item.clicks]));
      
      while (current <= end) {
        labels.push(format(current, 'd MMM', { locale: it }));
        const dayStr = format(current, 'yyyy-MM-dd');
        clicksData.push(dataMap.get(dayStr) || 0);
        current.setDate(current.getDate() + 1);
      }
    }

    return { labels, data: clicksData };
  };

  // Prepara dati per heatmap
  const prepareHeatmapData = () => {
    if (!heatmapData || heatmapData.length === 0) {
      return [];
    }
    return heatmapData.map(item => ({
      x: parseInt(item.hour_of_day),
      y: (parseInt(item.day_of_week) + 6) % 7,
      v: item.clicks
    }));
  };

  const clicksChartData = prepareClicksOverTimeData();
  const heatmapChartData = prepareHeatmapData();

  const deviceIcons = {
    mobile: '📱',
    desktop: '💻',
    tablet: '📲',
    sconosciuto: '❓'
  };

  const getDeviceIcon = (device) => {
    return deviceIcons[String(device).toLowerCase()] || deviceIcons.sconosciuto;
  };

  const getSourceBadge = (source) => {
    const badges = {
      qr: 'bg-green-600 text-white',
      nfc: 'bg-blue-600 text-white',
      direct: 'bg-gray-500 text-white'
    };
    return badges[source] || badges.nfc;
  };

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
      <div className="min-h-screen bg-gray-50">
        <main className="px-2 sm:px-4 lg:px-6 py-4">
          {/* Statistiche - Aggregate per azienda */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-500">Link Attivi</p>
              <p className="text-3xl font-bold mt-1">{stats.activeLinks}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-500">Click Totali</p>
              <p className="text-3xl font-bold mt-1">{stats.totalClicks.toLocaleString('it-IT')}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-500">Da QR Code</p>
              <p className="text-3xl font-bold mt-1">{stats.qrClicks.toLocaleString('it-IT')}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm font-medium text-gray-500">Da NFC</p>
              <p className="text-3xl font-bold mt-1">{stats.nfcClicks.toLocaleString('it-IT')}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Colonna Sinistra */}
            <div className="lg:col-span-1 space-y-8">
              {/* Lista Link */}
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold">I Tuoi Link</h2>
                  <div className="relative">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Cerca A1, A2..."
                      className="pl-8 pr-4 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                    <svg
                      className="w-4 h-4 absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
                <div className="space-y-3 max-h-[calc(100vh-250px)] overflow-y-auto">
                  {filteredLinks.length === 0 ? (
                    <p className="text-sm text-gray-500">Nessun link trovato.</p>
                  ) : (
                    filteredLinks.map(link => (
                      <div
                        key={link.id}
                        onClick={() => handleLinkClick(link)}
                        className={`p-4 border-l-4 rounded-r-md cursor-pointer hover:bg-gray-100 transition ${
                          selectedLink?.id === link.id
                            ? 'bg-indigo-50 border-indigo-500'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <p className="font-semibold text-gray-800">{link.name}</p>
                          <span className="text-xs font-bold px-2 py-1 rounded-full bg-indigo-100 text-indigo-700">
                            Attivo
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1 truncate">{link.url || 'Selettore'}</p>
                        <div className="flex justify-between items-center mt-2">
                          <div className="text-center">
                            <p className="text-xl font-bold text-gray-900">
                              {(link.total_clicks || 0).toLocaleString('it-IT')}
                            </p>
                            <p className="text-xs text-gray-500">totali</p>
                          </div>
                          <div className="text-center">
                            <p className="text-lg font-bold text-green-600">
                              {(link.qr_clicks || 0).toLocaleString('it-IT')}
                            </p>
                            <p className="text-xs text-gray-500">QR</p>
                          </div>
                          <div className="text-center">
                            <p className="text-lg font-bold text-blue-600">
                              {(link.nfc_clicks || 0).toLocaleString('it-IT')}
                            </p>
                            <p className="text-xs text-gray-500">NFC</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Attività Recenti */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold mb-4">Ultime Attività</h2>
                <div className="space-y-4 max-h-72 overflow-y-auto">
                  {recentActivity.length === 0 ? (
                    <p className="text-sm text-gray-500">Nessuna attività recente.</p>
                  ) : (
                    recentActivity.slice(0, 5).map((activity, idx) => {
                      const { os = 'N/A', browser = 'N/A', device = 'Sconosciuto', city = 'Sconosciuto', country = 'N/A', last_seen, source = 'nfc' } = activity;
                      const icon = getDeviceIcon(device);
                      const deviceInfo = os === 'N/A' && browser === 'N/A' ? 'Dettagli non disponibili' : `${browser} su ${os}`;
                      
                      return (
                        <div key={idx} className="flex items-center justify-between border-b border-gray-100 py-3">
                          <div>
                            <div className="flex items-center">
                              <p className="font-medium text-sm">{city}, {country}</p>
                              <span className={`text-xs px-2 py-1 rounded-full ml-2 ${getSourceBadge(source)}`}>
                                {source.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              {icon} {deviceInfo}
                            </p>
                          </div>
                          <p className="text-xs text-gray-400">
                            {new Date(last_seen).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Colonna Destra */}
            <div className="lg:col-span-2 space-y-8">
              {/* Grafico Click nel Tempo */}
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                  <h2 className="text-lg font-semibold">
                    Click nel Tempo
                    {selectedLink && (
                      <span className="text-sm text-gray-500 font-normal"> - {selectedLink.name}</span>
                    )}
                  </h2>
                  <div className="flex items-center flex-wrap gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDateRange(7)}
                        className={`px-3 py-1 rounded-md transition ${
                          dateRange === 7
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        7 Giorni
                      </button>
                      <button
                        onClick={() => setDateRange(30)}
                        className={`px-3 py-1 rounded-md transition ${
                          dateRange === 30
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        30 Giorni
                      </button>
                    </div>
                    <div className="flex items-center gap-2 border-l ml-2 pl-4">
                      <button
                        onClick={() => setTimeGroupBy('day')}
                        className={`px-3 py-1 rounded-md transition ${
                          timeGroupBy === 'day'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Giorno
                      </button>
                      <button
                        onClick={() => setTimeGroupBy('week')}
                        className={`px-3 py-1 rounded-md transition ${
                          timeGroupBy === 'week'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Settimana
                      </button>
                      <button
                        onClick={() => setTimeGroupBy('month')}
                        className={`px-3 py-1 rounded-md transition ${
                          timeGroupBy === 'month'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Mese
                      </button>
                    </div>
                  </div>
                </div>
                <div className="relative h-72">
                  <Line
                    ref={clicksChartRef}
                    data={{
                      labels: clicksChartData.labels.length > 0 ? clicksChartData.labels : ['Nessun dato'],
                      datasets: [{
                        label: 'Click',
                        data: clicksChartData.data.length > 0 ? clicksChartData.data : [0],
                        borderColor: '#4f46e5',
                        backgroundColor: 'rgba(79, 70, 229, 0.1)',
                        tension: 0.4,
                        fill: true,
                        pointBackgroundColor: '#4f46e5',
                        pointBorderColor: '#fff',
                        pointHoverRadius: 6
                      }]
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: { precision: 0 }
                        }
                      },
                      plugins: {
                        legend: { display: false }
                      }
                    }}
                  />
                </div>
              </div>

              {/* Heatmap Oraria */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold mb-4">
                  Attività Oraria
                  {selectedLink && (
                    <span className="text-sm text-gray-500 font-normal"> - {selectedLink.name}</span>
                  )}
                </h2>
                <div className="relative h-72">
                  {heatmapChartData.length > 0 ? (
                    <Chart
                      ref={heatmapChartRef}
                      type="matrix"
                      data={{
                        datasets: [{
                          label: 'Click',
                          data: heatmapChartData,
                          backgroundColor: (context) => {
                            const value = context.dataset.data[context.dataIndex]?.v;
                            if (!value) return 'rgba(230, 230, 240, 0.5)';
                            const alpha = Math.min(0.1 + value / 10, 1.0);
                            return `rgba(79, 70, 229, ${alpha})`;
                          },
                          borderColor: 'rgba(255, 255, 255, 0.5)',
                          borderWidth: 1,
                          width: ({chart}) => (chart.chartArea || {}).width / 24 - 1,
                          height: ({chart}) => (chart.chartArea || {}).height / 7 - 1,
                        }]
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                          x: {
                            type: 'category',
                            labels: Array.from({length: 24}, (_, i) => i.toString().padStart(2, '0')),
                            grid: { display: false }
                          },
                          y: {
                            type: 'category',
                            labels: ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'],
                            offset: true,
                            grid: { display: false }
                          }
                        },
                        plugins: {
                          legend: { display: false },
                          tooltip: {
                            callbacks: {
                              title: () => '',
                              label: (context) => {
                                const daysOfWeek = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
                                const hoursOfDay = Array.from({length: 24}, (_, i) => i.toString().padStart(2, '0'));
                                return `Click: ${context.raw.v || 0} (${daysOfWeek[context.parsed.y]} - ${hoursOfDay[context.parsed.x]}:00)`;
                              }
                            }
                          }
                        }
                      }}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                      Nessun dato disponibile
                    </div>
                  )}
                </div>
              </div>

              {/* Mappa Geografica */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold mb-4">Distribuzione Geografica</h2>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 h-72">
                  <div className="md:col-span-3">
                    {topCities.length > 0 ? (
                      <MapContainer
                        center={[45.0, 9.5]}
                        zoom={4}
                        style={{ height: '100%', width: '100%', borderRadius: '0.5rem' }}
                        ref={mapRef}
                      >
                        <TileLayer
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          attribution='&copy; OpenStreetMap'
                        />
                        {topCities.slice(0, 10).map((city, idx) => (
                          <GeocodeMarker key={idx} city={city} />
                        ))}
                      </MapContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-gray-500 bg-gray-100 rounded-lg">
                        Nessun dato geografico
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-2 overflow-y-auto">
                    <h3 className="text-sm font-semibold text-gray-600 mb-2">Top Città</h3>
                    <div className="space-y-2">
                      {topCities.length === 0 ? (
                        <p className="text-sm text-gray-500">Nessuna città da mostrare.</p>
                      ) : (
                        topCities.slice(0, 5).map((city, idx) => (
                          <div key={idx} className="flex justify-between items-center text-sm">
                            <p className="text-gray-700 truncate">{city.location}</p>
                            <p className="font-bold text-gray-800">{city.clicks}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </DashboardLayout>
  );
}

// Componente per marker sulla mappa (senza geocoding - usa coordinate approssimative)
function GeocodeMarker({ city }) {
  // Coordinate approssimative per città italiane comuni (senza chiamate API)
  const cityCoords = {
    'Milan': [45.4642, 9.1900],
    'Milano': [45.4642, 9.1900],
    'Rome': [41.9028, 12.4964],
    'Roma': [41.9028, 12.4964],
    'Turin': [45.0703, 7.6869],
    'Torino': [45.0703, 7.6869],
    'Naples': [40.8518, 14.2681],
    'Napoli': [40.8518, 14.2681],
    'Cuneo': [44.3847, 7.5427],
    'Limbiate': [45.5967, 9.1300],
    'Torre Pellice': [44.8200, 7.2200]
  };

  const getCityCoords = (location) => {
    const cityName = location.split(',')[0].trim();
    return cityCoords[cityName] || [45.0, 9.5]; // Default: centro Italia
  };

  const position = getCityCoords(city.location);
  const radius = 15000 * Math.sqrt(city.clicks);

  return (
    <Circle
      center={position}
      radius={radius}
      pathOptions={{
        color: '#4f46e5',
        fillColor: '#4f46e5',
        fillOpacity: 0.5
      }}
    >
      <Popup>
        <b>{city.location}</b>
        <br />
        {city.clicks} clicks
      </Popup>
    </Circle>
  );
}
