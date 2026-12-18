import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import { AdminAuthProvider } from './context/AdminAuthContext'
import { ToastProvider }     from './context/ToastContext'
import AdminRoute            from './components/guards/AdminRoute'
import AdminLayout           from './components/layout/AdminLayout'

// Auth pages
import AdminLogin   from './pages/Login'
import Unauthorized from './pages/Unauthorized'
import NotFound     from './pages/NotFound'

// Phase 1
import Overview    from './pages/Overview'
import OrdersList  from './pages/Orders/OrdersList'
import OrderDetail from './pages/Orders/OrderDetail'

// Phase 2
import ProductsList from './pages/Products/ProductsList'
import ProductForm  from './pages/Products/ProductForm'
import Categories   from './pages/Categories'
import Inventory    from './pages/Inventory'

// Phase 3
import CustomersList   from './pages/Customers/CustomersList'
import CustomerDetail  from './pages/Customers/CustomerDetail'
import Analytics       from './pages/Analytics'

// Phase 4
import Promotions from './pages/Promotions'
import Brands     from './pages/Brands'
import Users      from './pages/Users'
import Settings   from './pages/Settings'

import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AdminAuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/overview" replace />} />

            {/* Auth */}
            <Route path="/login"        element={<AdminLogin />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*"             element={<NotFound />} />

            {/* Dashboard */}
            <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>

              {/* Phase 1 */}
              <Route path="/overview"      element={<Overview />} />
              <Route path="/orders"        element={<OrdersList />} />
              <Route path="/orders/:id"    element={<OrderDetail />} />

              {/* Phase 2 */}
              <Route path="/products"      element={<ProductsList />} />
              <Route path="/products/new"  element={<ProductForm />} />
              <Route path="/products/:id"  element={<ProductForm />} />
              <Route path="/categories"    element={<Categories />} />
              <Route path="/inventory"     element={<Inventory />} />

              {/* Phase 3 */}
              <Route path="/customers"     element={<CustomersList />} />
              <Route path="/customers/:id" element={<CustomerDetail />} />
              <Route path="/analytics"     element={<Analytics />} />

              {/* Phase 4 */}
              <Route path="/promotions"    element={<Promotions />} />
              <Route path="/brands"        element={<Brands />} />
              <Route path="/users"         element={<Users />} />
              <Route path="/settings"      element={<Settings />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AdminAuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
