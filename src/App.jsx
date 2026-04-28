import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import UploadData from './pages/UploadData.jsx';
import Stocks from './pages/Stocks.jsx';
import StockAnalysis from './pages/StockAnalysis.jsx';
import RealEstate from './pages/RealEstate.jsx';
import PrivateBusiness from './pages/PrivateBusiness.jsx';
import FamilyEquity from './pages/FamilyEquity.jsx';
import SummaryReport from './pages/SummaryReport.jsx';
import SettingsPage from './pages/Settings.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="upload" element={<UploadData />} />
        <Route path="stocks" element={<Stocks />} />
        <Route path="analysis" element={<StockAnalysis />} />
        <Route path="real-estate" element={<RealEstate />} />
        <Route path="private-business" element={<PrivateBusiness />} />
        <Route path="family" element={<FamilyEquity />} />
        <Route path="summary" element={<SummaryReport />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
