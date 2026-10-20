import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import EmpleadosPage from './pages/EmpleadosPage.jsx';
import EmpleadoNuevo from './pages/EmpleadoNuevo.jsx';
import EmpleadoFicha from './pages/EmpleadoFicha.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/empleados" replace />} />
        <Route path="/empleados" element={<EmpleadosPage />} />
        <Route path="/empleados/nuevo" element={<EmpleadoNuevo />} />
        <Route path="/empleados/:id" element={<EmpleadoFicha />} />
      </Route>
    </Routes>
  );
}
